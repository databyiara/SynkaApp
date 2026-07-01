import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Card, type CardStatus } from '../db/db';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Plus, Trash2, Edit2, ArrowLeft } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { RichTextEditor } from '../components/ui/RichTextEditor';
import { AudioGenerator } from '../components/ui/AudioGenerator';
import { COMMON_VOICES } from '../utils/edge-tts';
import { trackEvent } from '../utils/analytics';
import { format } from 'date-fns';
import { formatNextReview, getCardDueStatus, getStatusColor, getDueStatusColor } from '../utils/dateFormatter';

export function CardManager() {
  const { deckId } = useParams();
  const navigate = useNavigate();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [tags, setTags] = useState('');
  const [language, setLanguage] = useState(COMMON_VOICES[0].locale);
  const [voice, setVoice] = useState(COMMON_VOICES[0].name);
  const [rate, setRate] = useState('1.0');
  const [frontAudioBlob, setFrontAudioBlob] = useState<Blob | null>(null);
  const [frontAudioUrl, setFrontAudioUrl] = useState<string | null>(null);
  const [backAudioBlob, setBackAudioBlob] = useState<Blob | null>(null);
  const [backAudioUrl, setBackAudioUrl] = useState<string | null>(null);

  const getVoicesForLanguage = (loc: string) => COMMON_VOICES.filter(v => v.locale === loc);
  const uniqueLanguages = Array.from(new Set(COMMON_VOICES.map(v => v.locale)));

  const deck = useLiveQuery(() => deckId ? db.decks.get(deckId) : undefined, [deckId]);
  const cards = useLiveQuery(async () => {
    if (!deckId) return [];
    const deckCards = await db.cards.where('deckId').equals(deckId).toArray();
    return deckCards.sort((a, b) => b.createdAt - a.createdAt);
  }, [deckId]);

  if (!deckId) return null;

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;

    const tagsArray = tags.split(',').map(t => t.trim()).filter(Boolean);
    const cardId = editingCardId || uuidv4();

    const updates: Partial<Card> = { 
      front, 
      back, 
      tags: tagsArray,
      language,
      voice,
      speechRate: rate
    };

    if (frontAudioBlob) {
      const frontAudioId = uuidv4();
      await db.attachments.add({ id: frontAudioId, cardId, filename: 'front_audio.mp3', mimeType: 'audio/mpeg', data: frontAudioBlob, createdAt: Date.now() });
      updates.frontAudio = frontAudioId;
    }
    if (frontAudioBlob === null && frontAudioUrl === null) {
       updates.frontAudio = undefined;
    }
    if (backAudioBlob) {
      const backAudioId = uuidv4();
      await db.attachments.add({ id: backAudioId, cardId, filename: 'back_audio.mp3', mimeType: 'audio/mpeg', data: backAudioBlob, createdAt: Date.now() });
      updates.backAudio = backAudioId;
    }
    if (backAudioBlob === null && backAudioUrl === null) {
       updates.backAudio = undefined;
    }

    if (editingCardId) {
      await db.cards.update(editingCardId, updates);
      await trackEvent('flashcards', 'card_edited', undefined, editingCardId, { deckId });
    } else {
      const newCard: Card = {
        id: cardId,
        deckId,
        ...updates,
        front: updates.front || '',
        back: updates.back || '',
        tags: updates.tags || [],
        status: 'Novo',
        easeFactor: 2.5,
        interval: 0,
        nextReviewDate: Date.now(),
        dueDate: Date.now(),
        reviewCount: 0,
        lapses: 0,
        lapseCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        reviewHistory: []
      };
      await db.cards.add(newCard);
      await trackEvent('flashcards', 'card_created', undefined, cardId, { deckId });
    }

    setFront('');
    setBack('');
    setTags('');
    setFrontAudioBlob(null);
    setFrontAudioUrl(null);
    setBackAudioBlob(null);
    setBackAudioUrl(null);
    setEditingCardId(null);
    setIsModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this flashcard?')) {
      await db.cards.delete(id);
      await trackEvent('flashcards', 'card_deleted', undefined, id);
    }
  };

  const openEdit = async (card: Card) => {
    setEditingCardId(card.id);
    setEditingCard(card);
    setFront(card.front);
    setBack(card.back);
    setTags(card.tags.join(', '));
    setLanguage(card.language || COMMON_VOICES[0].locale);
    setVoice(card.voice || COMMON_VOICES[0].name);
    setRate(card.speechRate || '1.0');
    setFrontAudioBlob(null);
    setBackAudioBlob(null);
    
    let frontUrl = null;
    let backUrl = null;

    if (card.frontAudio) {
      const fAtt = await db.attachments.get(card.frontAudio);
      if (fAtt) frontUrl = URL.createObjectURL(fAtt.data);
    }
    if (card.backAudio) {
      const bAtt = await db.attachments.get(card.backAudio);
      if (bAtt) backUrl = URL.createObjectURL(bAtt.data);
    }
    
    setFrontAudioUrl(frontUrl);
    setBackAudioUrl(backUrl);
    setIsModalOpen(true);
  };

  const openCreate = () => {
    setEditingCardId(null);
    setEditingCard(null);
    setFront('');
    setBack('');
    setTags('');
    setLanguage(COMMON_VOICES[0].locale);
    setVoice(COMMON_VOICES[0].name);
    setRate('1.0');
    setFrontAudioBlob(null);
    setFrontAudioUrl(null);
    setBackAudioBlob(null);
    setBackAudioUrl(null);
    setIsModalOpen(true);
  };

  const getStatusColor = (status: CardStatus) => {
    switch(status) {
      case 'new': return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
      case 'learning': return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
      case 'review': return 'text-purple-400 bg-purple-400/10 border-purple-400/20';
      case 'graduated': return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
      default: return 'text-white bg-white/10 border-white/20';
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <header className="flex items-center justify-between mb-12">
        <div>
          <button onClick={() => navigate('/decks')} className="text-quantum-subtext hover:text-white flex items-center gap-2 mb-4 text-sm transition-colors">
            <ArrowLeft size={16} /> Back to Decks
          </button>
          <h2 className="text-white mb-2">{deck?.name || 'Loading...'}</h2>
          <p className="text-quantum-subtext font-light text-lg">Manage flashcards for this deck.</p>
        </div>
        <Button onClick={openCreate} className="flex items-center gap-2">
          <Plus size={18} /> New Card
        </Button>
      </header>

      <div className="flex flex-col gap-4">
        {cards?.length === 0 ? (
          <div className="text-center py-20 text-quantum-subtext border border-white/5 rounded-2xl bg-white/[0.02]">
            No flashcards yet. Create your first card!
          </div>
        ) : cards?.map(card => (
          <GlassCard key={card.id} className="p-4 sm:p-6 flex flex-col md:flex-row gap-6 items-start group transition-all hover:bg-white/[0.03]">
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
              <div>
                <h4 className="text-xs uppercase text-quantum-subtext tracking-wider mb-2">Front</h4>
                <div className="text-white prose prose-invert prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: card.front }} />
              </div>
              <div className="md:border-l md:border-white/10 md:pl-6">
                <h4 className="text-xs uppercase text-quantum-subtext tracking-wider mb-2">Back</h4>
                <div className="text-white/80 prose prose-invert prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: card.back }} />
              </div>
            </div>
            
            <div className="flex flex-row md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-4 md:border-l md:border-white/10 md:pl-6 shrink-0 min-w-[150px]">
              <div className="flex flex-wrap md:flex-col gap-1.5 items-start md:items-end">
                <div className={`px-2 py-0.5 rounded-full border text-[9px] uppercase tracking-wider font-semibold ${getStatusColor(card.status)}`}>
                  {card.status === 'new' ? 'Novo' : 
                   card.status === 'learning' ? 'Aprendendo' : 
                   card.status === 'review' ? 'Em revisão' : 
                   card.status === 'graduated' ? 'Dominado' : 
                   card.status}
                </div>
                <div className={`px-2 py-0.5 rounded-full border text-[9px] uppercase tracking-wider font-semibold ${getDueStatusColor(getCardDueStatus(card.dueDate || card.nextReviewDate, card.reviewCount))}`}>
                  {getCardDueStatus(card.dueDate || card.nextReviewDate, card.reviewCount)}
                </div>
              </div>
              
              <div className="text-left md:text-right text-xs text-quantum-subtext font-mono flex flex-col md:items-end">
                <span className="text-[9px] text-zinc-500 uppercase tracking-wider">Próxima Revisão</span>
                <span className="text-white font-medium">{formatNextReview(card.dueDate || card.nextReviewDate)}</span>
                {card.interval > 0 && <span className="text-[9px] text-zinc-500">Intervalo: {card.interval}d</span>}
              </div>

              <div className="flex gap-2">
                <button onClick={() => openEdit(card)} className="p-2 text-quantum-subtext hover:text-white hover:bg-white/10 rounded-lg transition-colors"><Edit2 size={16} /></button>
                <button onClick={() => handleDelete(card.id)} className="p-2 text-quantum-subtext hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"><Trash2 size={16} /></button>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title={editingCardId ? "Edit Flashcard" : "Create Flashcard"}
      >
        <form onSubmit={handleSaveCard} className="flex flex-col gap-5 max-h-[85vh] overflow-y-auto pr-1">
          {editingCard && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col gap-3 text-xs text-quantum-subtext">
              <h4 className="text-[10px] uppercase font-bold tracking-wider text-quantum-accent mb-1">Métricas de Repetição Espaçada</h4>
              <div className="grid grid-cols-2 gap-3 border-b border-white/5 pb-3">
                <div>
                  <span className="block text-zinc-500 mb-0.5">Última Revisão</span>
                  <span className="text-white font-medium">
                    {editingCard.lastReviewedAt ? format(new Date(editingCard.lastReviewedAt), 'dd/MM/yyyy HH:mm') : 'Nunca revisado'}
                  </span>
                </div>
                <div>
                  <span className="block text-zinc-500 mb-0.5">Próxima Revisão</span>
                  <span className="text-quantum-accent font-medium">
                    {formatNextReview(editingCard.dueDate || editingCard.nextReviewDate)}
                  </span>
                </div>
                <div>
                  <span className="block text-zinc-500 mb-0.5">Intervalo Atual</span>
                  <span className="text-white font-medium">{editingCard.interval} {editingCard.interval === 1 ? 'dia' : 'dias'}</span>
                </div>
                <div>
                  <span className="block text-zinc-500 mb-0.5">Fator de Facilidade</span>
                  <span className="text-white font-medium">{editingCard.easeFactor || '2.5'}x</span>
                </div>
                <div>
                  <span className="block text-zinc-500 mb-0.5">Número de Revisões</span>
                  <span className="text-white font-medium">{editingCard.reviewCount || 0}</span>
                </div>
                <div>
                  <span className="block text-zinc-500 mb-0.5">Número de Erros</span>
                  <span className="text-red-400 font-medium">{editingCard.lapseCount || editingCard.lapses || 0}</span>
                </div>
              </div>

              {editingCard.reviewHistory && editingCard.reviewHistory.length > 0 && (
                <div className="flex flex-col gap-1.5 mt-1">
                  <span className="block text-zinc-500 font-bold mb-1 uppercase text-[9px] tracking-wider">Histórico Recente</span>
                  <div className="flex flex-col max-h-[120px] overflow-y-auto divide-y divide-white/5 border border-white/5 rounded bg-black/20 p-2">
                    {editingCard.reviewHistory.slice(-4).reverse().map((entry, idx) => {
                      const qualities = ['Errei', 'Difícil', 'Bom', 'Fácil'];
                      return (
                        <div key={idx} className="flex justify-between items-center py-1.5 text-[10px]">
                          <span>{format(new Date(entry.timestamp), 'dd/MM HH:mm')}</span>
                          <span className="text-white font-medium">{qualities[entry.quality - 1]}</span>
                          <span className="text-zinc-500">{entry.prevInterval}d ➔ {entry.newInterval}d</span>
                          <span className="text-zinc-400">{entry.timeSpent}s</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 mb-2">
            <div>
              <label className="block text-sm font-medium text-quantum-subtext mb-2">Card Language</label>
              <select 
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  setVoice(getVoicesForLanguage(e.target.value)[0].name);
                }}
                className="w-full bg-[#18181b] border border-white/10 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:border-quantum-accent"
              >
                {uniqueLanguages.map(loc => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-quantum-subtext mb-2">Voice</label>
              <select 
                value={voice}
                onChange={(e) => setVoice(e.target.value)}
                className="w-full bg-[#18181b] border border-white/10 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:border-quantum-accent"
              >
                {getVoicesForLanguage(language).map(v => (
                  <option key={v.name} value={v.name}>{v.name.split('-').pop()} ({v.gender})</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-quantum-subtext mb-2">Front (Question)</label>
            <RichTextEditor 
              content={front}
              onChange={setFront}
              placeholder="What is the powerhouse of the cell?"
              cardId={editingCardId || 'new'}
            />
            <AudioGenerator 
              htmlContent={front} 
              onAudioGenerated={(blob) => { setFrontAudioBlob(blob); if(!blob) setFrontAudioUrl(null); }} 
              existingAudioUrl={frontAudioUrl} 
              voice={voice} 
              rate={rate}
              onRateChange={setRate}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-quantum-subtext mb-2">Back (Answer)</label>
            <RichTextEditor 
              content={back}
              onChange={setBack}
              placeholder="Mitochondria"
              cardId={editingCardId || 'new'}
            />
            <AudioGenerator 
              htmlContent={back} 
              onAudioGenerated={(blob) => { setBackAudioBlob(blob); if(!blob) setBackAudioUrl(null); }} 
              existingAudioUrl={backAudioUrl} 
              voice={voice} 
              rate={rate}
              onRateChange={setRate}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-quantum-subtext mb-2">Tags (comma separated)</label>
            <input 
              type="text" 
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-quantum-accent focus:ring-1 focus:ring-quantum-accent transition-all"
              placeholder="biology, science"
            />
          </div>
          <div className="flex justify-end gap-3 mt-2">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingCardId ? "Save Changes" : "Create Card"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

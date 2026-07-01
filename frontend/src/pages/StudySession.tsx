import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { db, type Card, type ReviewHistoryEntry } from '../db/db';
import { calculateSpacedRepetition, type Quality } from '../utils/sm2';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { startOfDay } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { AudioPlayer } from '../components/ui/AudioPlayer';
import { trackEvent } from '../utils/analytics';
import { formatNextReview } from '../utils/dateFormatter';

export function StudySession() {
  const [searchParams] = useSearchParams();
  const deckId = searchParams.get('deckId');
  const navigate = useNavigate();

  const [queue, setQueue] = useState<Card[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Estatísticas da Sessão
  const [sessionStartTime] = useState(Date.now());
  const [cardStartTime, setCardStartTime] = useState(Date.now());
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    if (feedbackMsg) {
      const timer = setTimeout(() => setFeedbackMsg(null), 2200);
      return () => clearTimeout(timer);
    }
  }, [feedbackMsg]);

  useEffect(() => {
    loadCards();
  }, [deckId]);

  const loadCards = async () => {
    setLoading(true);
    const endOfTodayMs = startOfDay(new Date()).getTime() + 24 * 60 * 60 * 1000 - 1;
    
    let dueCards: Card[] = [];
    if (deckId) {
      dueCards = await db.cards
        .where('deckId').equals(deckId)
        .and(card => {
          const isNew = card.status === 'Novo' || card.status === 'new' || card.reviewCount === 0;
          const isDue = (card.dueDate || card.nextReviewDate || 0) <= endOfTodayMs;
          return isNew || isDue;
        })
        .toArray();
    } else {
      dueCards = await db.cards
        .filter(card => {
          const isNew = card.status === 'Novo' || card.status === 'new' || card.reviewCount === 0;
          const isDue = (card.dueDate || card.nextReviewDate || 0) <= endOfTodayMs;
          return isNew || isDue;
        })
        .toArray();
    }

    // Ordenação obrigatória: novos cartões primeiro, depois ordenados por data de vencimento
    dueCards.sort((a, b) => {
      const isANew = a.status === 'Novo' || a.status === 'new' || a.reviewCount === 0;
      const isBNew = b.status === 'Novo' || b.status === 'new' || b.reviewCount === 0;
      if (isANew && !isBNew) return -1;
      if (!isANew && isBNew) return 1;
      return (a.dueDate || a.nextReviewDate || 0) - (b.dueDate || b.nextReviewDate || 0);
    });

    setQueue(dueCards);
    setLoading(false);
    setCardStartTime(Date.now());

    if (dueCards.length > 0) {
      await trackEvent('flashcards', 'study_session_started', dueCards.length, deckId || undefined);
    }
  };

  const handleFinishSession = async () => {
    const timeSpent = Math.floor((Date.now() - sessionStartTime) / 1000);
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Cálculo do XP ganho na sessão
    const xp = (correctCount * 10) + (incorrectCount * 2);

    await db.studySessions.add({
      id: uuidv4(),
      dateStr: todayStr,
      timeSpent,
      correct: correctCount,
      incorrect: incorrectCount,
      xp
    });

    await trackEvent('flashcards', 'study_session_completed', timeSpent, deckId || undefined, {
      correct: correctCount,
      incorrect: incorrectCount,
      xp
    });

    // Atualiza a XP global no estado do app (streak é gerenciada na abertura)
    const appState = await db.appState.get('global');
    if (appState) {
      appState.xp = (appState.xp || 0) + xp;
      await db.appState.put(appState);
    }

    setIsFinished(true);
  };

  const handleAnswer = async (quality: Quality) => {
    const currentCard = queue[currentIndex];
    
    // Cálculo do tempo gasto neste cartão específico
    const timeSpent = Math.max(1, Math.round((Date.now() - cardStartTime) / 1000));

    // Calcula os novos parâmetros de repetição espaçada usando o algoritmo atualizado
    const srResult = calculateSpacedRepetition(
      quality,
      currentCard.easeFactor,
      currentCard.interval,
      currentCard.reviewCount
    );

    // Cria o registro obrigatório de histórico de revisão
    const historyEntry: ReviewHistoryEntry = {
      cardId: currentCard.id,
      timestamp: Date.now(),
      quality,
      prevInterval: currentCard.interval || 0,
      newInterval: srResult.interval,
      nextReviewDate: srResult.dueDate,
      timeSpent
    };

    const updatedLapses = currentCard.lapses + (quality === 1 ? 1 : 0);
    const updatedHistory = [...(currentCard.reviewHistory || []), historyEntry];

    // Atualiza o objeto no banco de dados com todos os campos exigidos
    const updatedCard: Card = {
      ...currentCard,
      easeFactor: srResult.easeFactor,
      interval: srResult.interval,
      dueDate: srResult.dueDate,
      nextReviewDate: srResult.dueDate, // compatibilidade com consultas legadas
      reviewCount: currentCard.reviewCount + 1,
      lapses: updatedLapses, // compatibilidade
      lapseCount: updatedLapses, // campo obrigatório
      status: srResult.status,
      lastReviewedAt: Date.now(),
      updatedAt: Date.now(),
      reviewHistory: updatedHistory
    };

    await db.cards.put(updatedCard);

    // Configura a confirmação visual da próxima revisão
    setFeedbackMsg(`Próxima revisão: ${formatNextReview(srResult.dueDate)}`);

    // Registra evento analítico de cartão revisado
    await trackEvent('flashcards', 'card_reviewed', timeSpent, currentCard.deckId, {
      cardId: currentCard.id,
      quality,
      correct: quality > 1
    });

    // Atualiza estatísticas da sessão local
    if (quality === 1) {
      setIncorrectCount(c => c + 1);
      // Estilo Anki: readiciona no fim da fila para revisar novamente na mesma sessão
      setQueue(prev => [...prev, updatedCard]);
    } else {
      setCorrectCount(c => c + 1);
    }

    // Reseta temporizador para o próximo cartão
    setCardStartTime(Date.now());

    // Move para o próximo ou finaliza sessão
    if (currentIndex + 1 >= queue.length && quality !== 1) {
      handleFinishSession();
    } else {
      setCurrentIndex(c => c + 1);
      setShowAnswer(false);
    }
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (isFinished || loading || queue.length === 0) return;
    
    if (!showAnswer && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      setShowAnswer(true);
    } else if (showAnswer) {
      if (e.key === '1') handleAnswer(1);
      if (e.key === '2') handleAnswer(2);
      if (e.key === '3') handleAnswer(3);
      if (e.key === '4') handleAnswer(4);
    }
  }, [showAnswer, isFinished, loading, queue, currentIndex, cardStartTime]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (loading) return <div className="flex items-center justify-center h-full text-quantum-subtext">Carregando fila de cartões...</div>;

  if (isFinished) {
    const totalTime = Math.floor((Date.now() - sessionStartTime) / 1000);
    const mins = Math.floor(totalTime / 60);
    const secs = totalTime % 60;
    const precision = Math.round((correctCount / (correctCount + incorrectCount)) * 100) || 0;

    return (
      <div className="flex items-center justify-center h-full animate-in fade-in slide-in-from-bottom-8 duration-700">
        <GlassCard className="max-w-md w-full text-center py-12 border-quantum-accent/30 shadow-[0_0_50px_rgba(0,229,255,0.1)]">
          <div className="w-20 h-20 mx-auto bg-quantum-accent/10 border border-quantum-accent/30 rounded-full flex items-center justify-center mb-6 text-quantum-accent shadow-[0_0_30px_rgba(0,229,255,0.2)]">
            <CheckCircle2 size={40} />
          </div>
          <h2 className="text-white mb-2">Sessão Concluída</h2>
          <p className="text-quantum-subtext mb-8">Excelente foco. Suas conexões neurais foram fortalecidas.</p>
          
          <div className="grid grid-cols-2 gap-4 mb-8 text-left">
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <div className="text-xs uppercase text-quantum-subtext mb-1 tracking-wider">Precisão</div>
              <div className="text-2xl text-white font-light">{precision}%</div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <div className="text-xs uppercase text-quantum-subtext mb-1 tracking-wider">Tempo</div>
              <div className="text-2xl text-white font-light">{mins}m {secs}s</div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <div className="text-xs uppercase text-quantum-subtext mb-1 tracking-wider">Acertos</div>
              <div className="text-2xl text-emerald-400 font-light">{correctCount}</div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <div className="text-xs uppercase text-quantum-subtext mb-1 tracking-wider">Lapsos (Erros)</div>
              <div className="text-2xl text-red-400 font-light">{incorrectCount}</div>
            </div>
          </div>
          
          <Button onClick={() => navigate('/decks')} className="w-full">Voltar para Baralhos</Button>
        </GlassCard>
      </div>
    );
  }

  if (queue.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center text-quantum-subtext mb-4 border border-white/10">
          <CheckCircle2 size={32} />
        </div>
        <h3 className="text-white mb-2">Tudo revisado!</h3>
        <p className="text-quantum-subtext mb-6">Nenhum cartão pendente para revisão no momento.</p>
        <Button onClick={() => navigate('/decks')}>Voltar</Button>
      </div>
    );
  }

  const card = queue[currentIndex];
  const progress = Math.round((currentIndex / queue.length) * 100);

  // Variáveis do HUD de revisão
  const totalPending = queue.length - currentIndex;
  const remainingNew = queue.slice(currentIndex).filter(c => c.status === 'Novo' || c.status === 'new' || c.reviewCount === 0).length;
  const remainingDue = queue.slice(currentIndex).filter(c => !(c.status === 'Novo' || c.status === 'new' || c.reviewCount === 0)).length;

  return (
    <div className="max-w-3xl mx-auto h-full flex flex-col pt-10 pb-20 relative">
      <header className="flex items-center justify-between mb-8">
        <button onClick={() => navigate('/decks')} className="text-quantum-subtext hover:text-white flex items-center gap-2 text-sm transition-colors">
          <ArrowLeft size={16} /> Sair da Sessão
        </button>

        {/* HUD com informações obrigatórias da fila de revisão */}
        <div className="flex gap-4 items-center bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-mono text-quantum-subtext">
          <div>Pendentes: <span className="text-white font-medium">{totalPending}</span></div>
          <div className="w-px h-3 bg-white/10" />
          <div>Novos: <span className="text-blue-400 font-medium">{remainingNew}</span></div>
          <div className="w-px h-3 bg-white/10" />
          <div>Revisar: <span className="text-purple-400 font-medium">{remainingDue}</span></div>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm text-quantum-subtext font-mono">{currentIndex + 1} / {queue.length}</span>
          <div className="w-32 h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-quantum-accent transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="w-full perspective-1000 relative">
          <GlassCard className="min-h-[300px] flex flex-col items-center justify-center p-8 sm:p-12 text-center text-2xl font-light leading-relaxed relative">
            {card.frontAudio && (
              <div className="absolute top-4 right-4">
                <AudioPlayer attachmentId={card.frontAudio} speechRate={card.speechRate} />
              </div>
            )}
            <div className="prose prose-invert prose-xl max-w-none prose-p:my-2 prose-headings:my-4" dangerouslySetInnerHTML={{ __html: card.front }} />
          </GlassCard>

          {showAnswer && (
            <GlassCard className="min-h-[200px] flex flex-col items-center justify-center p-8 sm:p-12 text-center text-xl text-quantum-subtext mt-6 animate-in fade-in slide-in-from-top-4 duration-300 border-quantum-accent/20 relative">
              <div className="w-full border-b border-white/5 pb-4 mb-4 text-xs uppercase tracking-widest text-quantum-accent/50 flex justify-between items-center">
                <span>Resposta</span>
                {card.backAudio && <div className="scale-75 origin-right"><AudioPlayer attachmentId={card.backAudio} speechRate={card.speechRate} /></div>}
              </div>
              <div className="prose prose-invert prose-lg max-w-none prose-p:my-2 prose-headings:my-4" dangerouslySetInnerHTML={{ __html: card.back }} />
            </GlassCard>
          )}
        </div>
      </div>

      <div className="mt-8 flex flex-col items-center gap-4">
        {!showAnswer ? (
          <Button onClick={() => setShowAnswer(true)} className="w-full max-w-sm h-14 text-lg">
            Mostrar Resposta <span className="text-xs text-white/50 ml-2 font-mono">(Espaço)</span>
          </Button>
        ) : (
          <div className="grid grid-cols-4 gap-3 w-full max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
            <button onClick={() => handleAnswer(1)} className="group flex flex-col items-center justify-center py-4 px-2 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 hover:border-red-500/40 transition-all">
              <span className="text-red-400 font-medium mb-1 text-sm sm:text-base">Errei</span>
              <span className="text-xs text-red-400/50 font-mono">(1)</span>
            </button>
            <button onClick={() => handleAnswer(2)} className="group flex flex-col items-center justify-center py-4 px-2 rounded-xl bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 hover:border-amber-500/40 transition-all">
              <span className="text-amber-400 font-medium mb-1 text-sm sm:text-base">Difícil</span>
              <span className="text-xs text-amber-400/50 font-mono">(2)</span>
            </button>
            <button onClick={() => handleAnswer(3)} className="group flex flex-col items-center justify-center py-4 px-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 hover:border-emerald-500/40 transition-all">
              <span className="text-emerald-400 font-medium mb-1 text-sm sm:text-base">Bom</span>
              <span className="text-xs text-emerald-400/50 font-mono">(3)</span>
            </button>
            <button onClick={() => handleAnswer(4)} className="group flex flex-col items-center justify-center py-4 px-2 rounded-xl bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/20 hover:border-blue-500/40 transition-all">
              <span className="text-blue-400 font-medium mb-1 text-sm sm:text-base">Fácil</span>
              <span className="text-xs text-blue-400/50 font-mono">(4)</span>
            </button>
          </div>
        )}
      </div>

      {feedbackMsg && (
        <div className="fixed bottom-6 right-6 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 px-5 py-3 rounded-xl shadow-[0_0_25px_rgba(16,185,129,0.3)] backdrop-blur-md animate-in fade-in slide-in-from-bottom-4 duration-300 z-50 flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span className="font-mono text-sm font-medium">{feedbackMsg}</span>
        </div>
      )}
    </div>
  );
}

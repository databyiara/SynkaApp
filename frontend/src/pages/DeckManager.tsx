import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Plus, Trash2, Edit2, PlayCircle, Layers } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { trackEvent } from '../utils/analytics';

export function DeckManager() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDeckId, setEditingDeckId] = useState<string | null>(null);
  const [deckName, setDeckName] = useState('');

  const decks = useLiveQuery(() => db.decks.orderBy('createdAt').reverse().toArray());

  const handleSaveDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckName.trim()) return;

    if (editingDeckId) {
      await db.decks.update(editingDeckId, { name: deckName });
      await trackEvent('flashcards', 'deck_edited', undefined, editingDeckId, { name: deckName });
    } else {
      const newDeckId = uuidv4();
      await db.decks.add({
        id: newDeckId,
        name: deckName,
        createdAt: Date.now()
      });
      await trackEvent('flashcards', 'deck_created', undefined, newDeckId, { name: deckName });
    }

    setDeckName('');
    setEditingDeckId(null);
    setIsModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this deck and all its cards?')) {
      const deck = await db.decks.get(id);
      await db.decks.delete(id);
      // Delete associated cards
      const cards = await db.cards.where('deckId').equals(id).toArray();
      const cardIds = cards.map(c => c.id);
      await db.cards.bulkDelete(cardIds);
      
      await trackEvent('flashcards', 'deck_deleted', undefined, id, { name: deck?.name });
    }
  };

  const openEdit = (id: string, name: string) => {
    setEditingDeckId(id);
    setDeckName(name);
    setIsModalOpen(true);
  };

  const openCreate = () => {
    setEditingDeckId(null);
    setDeckName('');
    setIsModalOpen(true);
  };

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <header className="flex items-center justify-between mb-12">
        <div>
          <h2 className="text-white mb-2">Your Library</h2>
          <p className="text-quantum-subtext font-light text-lg">Manage your decks and flashcards.</p>
        </div>
        <Button onClick={openCreate} className="flex items-center gap-2">
          <Plus size={18} /> New Deck
        </Button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {decks?.map(deck => (
          <GlassCard key={deck.id} className="flex flex-col group relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            
            <div className="flex justify-between items-start mb-6">
              <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-quantum-accent group-hover:scale-105 transition-transform">
                <Layers size={24} />
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => openEdit(deck.id, deck.name)} className="text-quantum-subtext hover:text-white transition-colors"><Edit2 size={16} /></button>
                <button onClick={() => handleDelete(deck.id)} className="text-quantum-subtext hover:text-red-400 transition-colors"><Trash2 size={16} /></button>
              </div>
            </div>

            <h3 className="text-xl font-medium text-white mb-2">{deck.name}</h3>
            
            {/* We could fetch card counts here, but for performance, we might pre-compute or use a separate component */}
            
            <div className="mt-auto pt-6 flex gap-3">
              <Button onClick={() => window.location.href = `/study?deckId=${deck.id}`} variant="small" className="w-full flex justify-center items-center gap-2 border-quantum-accent/50 text-quantum-accent hover:bg-quantum-accent/10">
                <PlayCircle size={16} /> Study
              </Button>
              <Button onClick={() => window.location.href = `/decks/${deck.id}/cards`} variant="small" className="w-full flex justify-center border-white/10 text-white hover:bg-white/5">
                Cards
              </Button>
            </div>
          </GlassCard>
        ))}
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title={editingDeckId ? "Edit Deck" : "Create New Deck"}
      >
        <form onSubmit={handleSaveDeck} className="flex flex-col gap-6">
          <div>
            <label className="block text-sm font-medium text-quantum-subtext mb-2">Deck Name</label>
            <input 
              type="text" 
              value={deckName}
              onChange={(e) => setDeckName(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-quantum-accent focus:ring-1 focus:ring-quantum-accent transition-all"
              placeholder="e.g. Neuroscience 101"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingDeckId ? "Save Changes" : "Create Deck"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

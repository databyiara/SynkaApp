import React, { useRef } from 'react';
import { db } from '../db/db';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Download, Upload, AlertTriangle, Database } from 'lucide-react';

export function Settings() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportBackup = async () => {
    try {
      const decks = await db.decks.toArray();
      const cards = await db.cards.toArray();
      const sessions = await db.studySessions.toArray();
      const appState = await db.appState.toArray();

      const backup = {
        version: 1,
        timestamp: Date.now(),
        data: { decks, cards, sessions, appState }
      };

      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `synka-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Failed to export backup.');
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const backup = JSON.parse(text);

        if (!backup.data || !backup.data.decks) throw new Error('Invalid backup file');

        if (confirm('This will OVERWRITE all your current data. Are you absolutely sure?')) {
          await db.transaction('rw', db.decks, db.cards, db.studySessions, db.appState, async () => {
            await db.decks.clear();
            await db.cards.clear();
            await db.studySessions.clear();
            await db.appState.clear();

            if (backup.data.decks.length) await db.decks.bulkAdd(backup.data.decks);
            if (backup.data.cards.length) await db.cards.bulkAdd(backup.data.cards);
            if (backup.data.sessions.length) await db.studySessions.bulkAdd(backup.data.sessions);
            if (backup.data.appState.length) await db.appState.bulkAdd(backup.data.appState);
          });
          alert('Backup restored successfully!');
          window.location.reload();
        }
      } catch (err) {
        alert('Failed to import backup. Ensure it is a valid Synka JSON backup.');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleReset = async () => {
    if (confirm('WARNING: This will permanently delete ALL decks, cards, and statistics. Type "RESET" to confirm.')) {
      const input = prompt('Type "RESET" to confirm deletion:');
      if (input === 'RESET') {
        await db.delete();
        window.location.reload();
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <header className="mb-10">
        <h2 className="text-white mb-2">Settings</h2>
        <p className="text-quantum-subtext font-light text-lg">System configurations and data management.</p>
      </header>

      <div className="flex flex-col gap-6">
        <GlassCard>
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-quantum-accent">
              <Database size={24} />
            </div>
            <div>
              <h3 className="text-lg font-medium text-white mb-1">Data Management</h3>
              <p className="text-quantum-subtext text-sm">Backup your neural pathways or restore from a previous save.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-black/20 border border-white/5 rounded-xl p-5 flex flex-col items-start gap-4">
              <div>
                <h4 className="text-white mb-1">Export Backup</h4>
                <p className="text-xs text-quantum-subtext">Download all your decks, cards, and statistics into a single JSON file.</p>
              </div>
              <Button onClick={handleExportBackup} variant="small" className="mt-auto flex gap-2 w-full justify-center">
                <Download size={16} /> Export JSON
              </Button>
            </div>

            <div className="bg-black/20 border border-white/5 rounded-xl p-5 flex flex-col items-start gap-4">
              <div>
                <h4 className="text-white mb-1">Import Backup</h4>
                <p className="text-xs text-quantum-subtext">Restore from a previous backup file. Overwrites current data.</p>
              </div>
              <input type="file" accept=".json" className="hidden" ref={fileInputRef} onChange={handleImportBackup} />
              <Button onClick={() => fileInputRef.current?.click()} variant="small" className="mt-auto flex gap-2 w-full justify-center">
                <Upload size={16} /> Import JSON
              </Button>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="border-red-500/20 bg-red-500/5">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="text-lg font-medium text-red-400 mb-1">Danger Zone</h3>
              <p className="text-red-400/70 text-sm">Irreversible destructive actions.</p>
            </div>
          </div>

          <div className="bg-black/40 border border-red-500/10 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="text-white mb-1">Reset All Progress</h4>
              <p className="text-xs text-red-400/70">Deletes everything and resets the application to its initial state.</p>
            </div>
            <button 
              onClick={handleReset}
              className="px-4 py-2 rounded-full border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors whitespace-nowrap text-sm"
            >
              Factory Reset
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

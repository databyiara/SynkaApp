import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { DeckManager } from './pages/DeckManager';
import { CardManager } from './pages/CardManager';
import { StudySession } from './pages/StudySession';
import { Statistics } from './pages/Statistics';
import { Settings } from './pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="decks" element={<DeckManager />} />
          <Route path="decks/:deckId/cards" element={<CardManager />} />
          <Route path="study" element={<StudySession />} />
          <Route path="stats" element={<Statistics />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

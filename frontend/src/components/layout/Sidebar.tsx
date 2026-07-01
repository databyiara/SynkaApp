import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Library, PlayCircle, BarChart3, Settings } from 'lucide-react';
import { cn } from '../../utils/cn';

export function Sidebar() {
  const links = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/decks', icon: Library, label: 'Decks' },
    { to: '/study', icon: PlayCircle, label: 'Study' },
    { to: '/stats', icon: BarChart3, label: 'Statistics' },
    { to: '/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <aside className="w-64 h-screen fixed left-0 top-0 border-r border-white/5 bg-quantum-dark/50 backdrop-blur-xl flex flex-col py-8 px-4 z-50">
      <div className="mb-10 px-4">
        <h1 className="text-2xl font-bold text-white tracking-widest text-gradient">SYNKA</h1>
      </div>

      <nav className="flex-1 flex flex-col gap-2">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-4 py-3 rounded-full transition-all duration-200 font-medium text-base',
                isActive
                  ? 'bg-quantum-accent/15 text-white border border-quantum-accent/45 shadow-[0_4px_16px_rgba(0,229,255,0.15)]'
                  : 'text-quantum-subtext hover:bg-white/5 hover:text-white border border-transparent hover:translate-x-1 hover:text-white'
              )
            }
          >
            <link.icon className="w-5 h-5" />
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

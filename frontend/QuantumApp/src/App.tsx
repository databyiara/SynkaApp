import React from 'react';
import { GlassCard, Button } from './components/ui';
import { LayoutDashboard, Users, Activity, Settings, Bell, Search, Plus } from 'lucide-react';

function App() {
  return (
    <div className="min-h-screen flex text-white relative z-10 font-sans">
      
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/5 bg-black/20 backdrop-blur-xl hidden md:flex flex-col p-6 sticky top-0 h-screen">
        <div className="mb-12">
          <h1 className="text-xl font-bold tracking-widest bg-gradient-to-r from-white to-quantum-subtext text-transparent bg-clip-text m-0 p-0" style={{ fontSize: '1.5rem', lineHeight: '1' }}>QUANTUM</h1>
        </div>

        <nav className="flex flex-col gap-2 flex-1">
          <Button variant="ghost" className="justify-start text-white bg-white/5 rounded-xl px-4 py-3"><LayoutDashboard size={20}/> Dashboard</Button>
          <Button variant="ghost" className="justify-start px-4 py-3"><Users size={20}/> Audience</Button>
          <Button variant="ghost" className="justify-start px-4 py-3"><Activity size={20}/> Analytics</Button>
          <Button variant="ghost" className="justify-start px-4 py-3"><Settings size={20}/> Settings</Button>
        </nav>

        <div className="mt-auto">
          <GlassCard className="p-4 rounded-2xl flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-full bg-quantum-accent/20 flex items-center justify-center mb-3">
              <div className="w-3 h-3 rounded-full bg-quantum-accent animate-pulse" />
            </div>
            <h4 className="text-sm text-white mb-1">System Online</h4>
            <p className="text-xs text-quantum-subtext">All shards operational</p>
          </GlassCard>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto">
        {/* Header */}
        <header className="h-20 border-b border-white/5 bg-black/10 backdrop-blur-md flex items-center justify-between px-8 sticky top-0 z-50">
          <div className="flex items-center gap-4 bg-black/40 border border-white/5 rounded-full px-4 py-2 w-full max-w-md">
            <Search size={18} className="text-quantum-subtext" />
            <input 
              type="text" 
              placeholder="Search across all metrics..." 
              className="bg-transparent border-none outline-none text-sm text-white w-full placeholder:text-quantum-subtext"
            />
          </div>
          
          <div className="flex items-center gap-6">
            <button className="text-quantum-subtext hover:text-white transition-colors relative">
              <Bell size={20} />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-quantum-accent rounded-full"></span>
            </button>
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-quantum-accent to-purple-500 cursor-pointer border border-white/20" />
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="p-8 pb-32 max-w-7xl mx-auto w-full">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2 className="mb-2" style={{ fontSize: 'clamp(2rem, 3vw, 2.5rem)', margin: 0 }}>Overview</h2>
              <p className="text-quantum-subtext text-lg font-light">Monitor your ecosystem performance.</p>
            </div>
            <Button className="py-2 px-6"><Plus size={18} /> New Metric</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <GlassCard>
              <h3 className="text-quantum-subtext text-xs tracking-wider uppercase mb-2">Total Revenue</h3>
              <p className="text-5xl font-light text-white m-0">$124,500</p>
              <div className="mt-4 text-sm text-emerald-400 flex items-center gap-1">+14.5% from last month</div>
            </GlassCard>
            <GlassCard>
              <h3 className="text-quantum-subtext text-xs tracking-wider uppercase mb-2">Active Users</h3>
              <p className="text-5xl font-light text-white m-0">45.2K</p>
              <div className="mt-4 text-sm text-emerald-400 flex items-center gap-1">+5.2% from last month</div>
            </GlassCard>
            <GlassCard className="border-quantum-accent/30">
              <h3 className="text-quantum-accent text-xs tracking-wider uppercase mb-2">System Load</h3>
              <p className="text-5xl font-light text-quantum-accent m-0">12%</p>
              <div className="mt-4 text-sm text-quantum-accent/60 flex items-center gap-1">Optimal performance</div>
            </GlassCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <GlassCard className="lg:col-span-2 min-h-[400px] flex flex-col justify-center items-center text-quantum-subtext">
              {/* Placeholder for Recharts */}
              <Activity size={48} className="opacity-20 mb-4" />
              <p>Activity Graph Area</p>
            </GlassCard>
            
            <div className="flex flex-col gap-6">
              <GlassCard>
                <h3 className="text-white text-lg mb-4">Recent Events</h3>
                <div className="flex flex-col gap-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-center gap-4 pb-4 border-b border-white/5 last:border-0 last:pb-0">
                      <div className="w-2 h-2 rounded-full bg-quantum-accent" />
                      <div>
                        <div className="text-sm text-white">New user registered</div>
                        <div className="text-xs text-quantum-subtext">2 minutes ago</div>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>
          </div>
        </div>
      </main>

    </div>
  );
}

export default App;

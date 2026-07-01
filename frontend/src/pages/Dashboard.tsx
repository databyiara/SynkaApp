import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { startOfDay, subDays, eachDayOfInterval, format, addDays } from 'date-fns';
import { GlassCard } from '../components/ui/GlassCard';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from 'recharts';
import { CustomTooltip } from '../components/ui/ChartTooltip';
 
export function Dashboard() {
  const stats = useLiveQuery(async () => {
    const todayMs = startOfDay(new Date()).getTime();
    const endOfTodayMs = todayMs + 24 * 60 * 60 * 1000 - 1;
    const todayStr = new Date().toISOString().split('T')[0];
 
    const allCards = await db.cards.toArray();
    const cardsToReview = allCards.filter(c => {
      const isNew = c.status === 'Novo' || c.status === 'new' || c.reviewCount === 0;
      const isDue = (c.dueDate || c.nextReviewDate || 0) <= endOfTodayMs;
      return isNew || isDue;
    }).length;

    const newCards = allCards.filter(c => {
      return c.status === 'Novo' || c.status === 'new' || c.reviewCount === 0;
    }).length;

    const totalDecks = await db.decks.count();
    const totalCards = allCards.length;
    const cardsCreatedToday = allCards.filter(c => c.createdAt >= todayMs).length;
     
    const state = await db.appState.get('global');
    const currentStreak = state?.currentStreak || 0;
    const maxStreak = state?.maxStreak || 0;
 
    const todaySessions = await db.studySessions.where('dateStr').equals(todayStr).toArray();
    const timeStudied = Math.floor(todaySessions.reduce((acc, curr) => acc + curr.timeSpent, 0) / 60);
    const reviewsMade = todaySessions.reduce((acc, curr) => acc + curr.correct + curr.incorrect, 0);
    const correct = todaySessions.reduce((acc, curr) => acc + curr.correct, 0);
    const precision = reviewsMade > 0 ? Math.round((correct / reviewsMade) * 100) : 0;
 
    // Últimos 14 dias de atividade
    const sessions = await db.studySessions.toArray();
    const today = startOfDay(new Date());
    const past14Days = eachDayOfInterval({ start: subDays(today, 13), end: today });
     
    const activityData = past14Days.map(date => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const startOfDayMs = startOfDay(date).getTime();
      const endOfDayMs = startOfDayMs + 24 * 60 * 60 * 1000 - 1;

      const daySessions = sessions.filter(s => s.dateStr === dateStr);
      const reviews = daySessions.reduce((acc, curr) => acc + curr.correct + curr.incorrect, 0);

      const cardsCreated = allCards.filter(c => c.createdAt >= startOfDayMs && c.createdAt <= endOfDayMs).length;

      return {
        name: format(date, 'dd/MM'),
        reviews,
        created: cardsCreated
      };
    });

    const tomorrowStartMs = todayMs + 24 * 60 * 60 * 1000;
    const tomorrowEndMs = tomorrowStartMs + 24 * 60 * 60 * 1000 - 1;

    const cardsDueTomorrow = allCards.filter(c => {
      const isNew = c.status === 'Novo' || c.status === 'new' || c.reviewCount === 0;
      const dDate = c.dueDate || c.nextReviewDate || 0;
      return !isNew && dDate >= tomorrowStartMs && dDate <= tomorrowEndMs;
    }).length;

    const cardsOverdue = allCards.filter(c => {
      const isNew = c.status === 'Novo' || c.status === 'new' || c.reviewCount === 0;
      const dDate = c.dueDate || c.nextReviewDate || 0;
      return !isNew && dDate < todayMs;
    }).length;

    const learningCardsCount = allCards.filter(c => {
      return c.status === 'Aprendendo' || c.status === 'learning';
    }).length;

    const schedule7Days = Array.from({ length: 7 }).map((_, i) => {
      const day = addDays(new Date(todayMs), i);
      const dayStart = startOfDay(day).getTime();
      const dayEnd = dayStart + 24 * 60 * 60 * 1000 - 1;
      
      const count = allCards.filter(c => {
        if (i === 0) {
          const isNew = c.status === 'Novo' || c.status === 'new' || c.reviewCount === 0;
          const isDue = (c.dueDate || c.nextReviewDate || 0) <= dayEnd;
          return isNew || isDue;
        } else {
          const dDate = c.dueDate || c.nextReviewDate || 0;
          const isNew = c.status === 'Novo' || c.status === 'new' || c.reviewCount === 0;
          return !isNew && dDate >= dayStart && dDate <= dayEnd;
        }
      }).length;

      const weekdayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      return {
        dayName: i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : weekdayNames[day.getDay()],
        fullDate: format(day, 'dd/MM/yyyy'),
        count
      };
    });
 
    return {
      cardsToReview,
      newCards,
      totalDecks,
      totalCards,
      cardsCreatedToday,
      currentStreak,
      maxStreak,
      timeStudied,
      reviewsMade,
      precision,
      activityData,
      cardsDueTomorrow,
      cardsOverdue,
      learningCardsCount,
      schedule7Days
    };
  });
 
  if (!stats) return <div className="text-quantum-subtext">Carregando métricas...</div>;
 
  return (
    <div className="max-w-7xl mx-auto pb-20">
      <header className="mb-10">
        <h2 className="text-white mb-2">Painel de Controle</h2>
        <p className="text-quantum-subtext font-light text-lg">Seu progresso mapeado com precisão cristalina.</p>
      </header>
 
      {/* Grid Principal de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <GlassCard className="flex flex-col">
          <span className="text-quantum-subtext text-xs uppercase tracking-wider mb-2 font-medium">Para Revisar Hoje</span>
          <span className="text-5xl font-light text-white mb-1">{stats.cardsToReview}</span>
          <span className="text-sm text-quantum-subtext mt-auto">{stats.newCards} novos cartões</span>
        </GlassCard>
 
        <GlassCard className="flex flex-col border-quantum-accent/30 relative overflow-hidden group">
          <div className="absolute inset-0 bg-quantum-accent/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <span className="text-quantum-accent text-xs uppercase tracking-wider mb-2 font-medium">Ofensiva Atual</span>
          <span className="text-5xl font-light text-quantum-accent mb-1">{stats.currentStreak} <span className="text-2xl text-quantum-accent/60">dias</span></span>
          <span className="text-sm text-quantum-subtext mt-auto">Melhor: {stats.maxStreak} dias</span>
        </GlassCard>
 
        <GlassCard className="flex flex-col">
          <span className="text-quantum-subtext text-xs uppercase tracking-wider mb-2 font-medium">Tempo de Estudo (Hoje)</span>
          <span className="text-5xl font-light text-white mb-1">{stats.timeStudied} <span className="text-2xl text-quantum-subtext">min</span></span>
          <span className="text-sm text-quantum-subtext mt-auto">{stats.reviewsMade} revisões concluídas</span>
        </GlassCard>
 
        <GlassCard className="flex flex-col">
          <span className="text-quantum-subtext text-xs uppercase tracking-wider mb-2 font-medium">Precisão</span>
          <span className="text-5xl font-light text-white mb-1">{stats.precision}<span className="text-2xl text-quantum-subtext">%</span></span>
          <span className="text-sm text-quantum-subtext mt-auto">Total de Cartões: {stats.totalCards}</span>
        </GlassCard>
      </div>
 
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <GlassCard className="lg:col-span-2">
          <h3 className="text-[11px] font-medium uppercase tracking-[0.2em] text-quantum-subtext mb-6">Atividade de Revisão & Cartões Criados (Últimos 14 Dias)</h3>
          <div className="h-64 w-full">
            {stats.activityData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.activityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorReviewsDashboard" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00e5ff" stopOpacity={0.3}/>
                      <stop offset="100%" stopColor="#00e5ff" stopOpacity={0.01}/>
                    </linearGradient>
                    <linearGradient id="colorCreatedDashboard" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c084fc" stopOpacity={0.3}/>
                      <stop offset="100%" stopColor="#c084fc" stopOpacity={0.01}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis dataKey="name" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} dy={10} tick={{ fill: '#a1a1aa' }} />
                  <YAxis stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} dx={-10} tick={{ fill: '#52525b' }} />
                  <Tooltip 
                    cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1, strokeDasharray: '4 4' }} 
                    content={<CustomTooltip />}
                  />
                  <Area 
                    type="monotone" 
                    name="Revisões"
                    dataKey="reviews" 
                    stroke="#00e5ff" 
                    strokeWidth={2.5}
                    fillOpacity={1} 
                    fill="url(#colorReviewsDashboard)"
                    animationDuration={1200}
                    animationEasing="ease-out"
                    activeDot={{ r: 5, fill: '#09090b', stroke: '#00e5ff', strokeWidth: 3, className: 'drop-shadow-[0_0_12px_rgba(0,229,255,1)]' }}
                  />
                  <Area 
                    type="monotone" 
                    name="Criados"
                    dataKey="created" 
                    stroke="#c084fc" 
                    strokeWidth={2.5}
                    fillOpacity={1} 
                    fill="url(#colorCreatedDashboard)"
                    animationDuration={1200}
                    animationEasing="ease-out"
                    activeDot={{ r: 5, fill: '#09090b', stroke: '#c084fc', strokeWidth: 3, className: 'drop-shadow-[0_0_12px_rgba(192,132,252,1)]' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center opacity-50">
                <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center mb-3">
                  <span className="text-quantum-subtext font-light text-xl">+</span>
                </div>
                <p className="text-sm font-light text-quantum-subtext">Nenhuma atividade registrada recentemente.</p>
              </div>
            )}
          </div>
        </GlassCard>
 
        <GlassCard>
          <h3 className="text-sm uppercase tracking-wider text-quantum-subtext mb-6">Estrutura da Biblioteca</h3>
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-white/5 pb-3">
              <span className="text-quantum-subtext">Total de Baralhos</span>
              <span className="text-white font-medium">{stats.totalDecks}</span>
            </div>
            <div className="flex justify-between items-center border-b border-white/5 pb-3">
              <span className="text-quantum-subtext">Total de Flashcards</span>
              <span className="text-white font-medium">{stats.totalCards}</span>
            </div>
            <div className="flex justify-between items-center pb-1">
              <span className="text-quantum-subtext">Cartões Criados Hoje</span>
              <span className="text-quantum-accent font-medium">{stats.cardsCreatedToday}</span>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Seção de Repetição Espaçada e Agenda */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        
        {/* Métricas de SRS */}
        <GlassCard className="flex flex-col gap-4">
          <h3 className="text-sm uppercase tracking-wider text-quantum-subtext mb-2">Previsão de Revisões</h3>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
              <span className="block text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Hoje</span>
              <span className="text-2xl font-light text-white">{stats.cardsToReview}</span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
              <span className="block text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Amanhã</span>
              <span className="text-2xl font-light text-white">{stats.cardsDueTomorrow}</span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center bg-red-500/5 border-red-500/10">
              <span className="block text-[10px] text-red-400 uppercase tracking-wider mb-1">Atrasados</span>
              <span className="text-2xl font-light text-red-400">{stats.cardsOverdue}</span>
            </div>
          </div>
          
          <div className="flex flex-col gap-2 mt-2 text-xs">
            <div className="flex justify-between items-center text-quantum-subtext border-b border-white/5 pb-2">
              <span>Novos disponíveis:</span>
              <span className="text-blue-400 font-medium font-mono">{stats.newCards}</span>
            </div>
            <div className="flex justify-between items-center text-quantum-subtext">
              <span>Em aprendizado rápido:</span>
              <span className="text-amber-400 font-medium font-mono">{stats.learningCardsCount}</span>
            </div>
          </div>
        </GlassCard>

        {/* Próximas revisões (próximos 7 dias) */}
        <GlassCard className="lg:col-span-2">
          <h3 className="text-sm uppercase tracking-wider text-quantum-subtext mb-6">Agenda de Revisões (Próximos 7 Dias)</h3>
          <div className="h-44 w-full">
            {stats.schedule7Days.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.schedule7Days} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorScheduleBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00e5ff" stopOpacity={0.85}/>
                      <stop offset="100%" stopColor="#0066cc" stopOpacity={0.15}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis dataKey="dayName" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} tick={{ fill: '#a1a1aa' }} />
                  <YAxis stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} dx={-10} tick={{ fill: '#52525b' }} allowDecimals={false} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-[#09090b]/90 border border-white/10 p-3 rounded-xl backdrop-blur-md shadow-xl text-xs font-mono">
                            <p className="text-quantum-accent font-medium mb-1">{payload[0].payload.fullDate}</p>
                            <p className="text-white">Cartões: {payload[0].value}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar 
                    dataKey="count" 
                    fill="url(#colorScheduleBar)" 
                    stroke="#00e5ff"
                    strokeWidth={1}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center opacity-50 text-sm font-light text-quantum-subtext">
                Sem revisões agendadas para os próximos 7 dias.
              </div>
            )}
          </div>
        </GlassCard>

      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { GlassCard } from '../components/ui/GlassCard';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';
import { startOfDay, format, subDays, eachDayOfInterval } from 'date-fns';
import { CustomTooltip } from '../components/ui/ChartTooltip';
import {
  Clock, Zap, Brain, Navigation, Activity, Layers, Target, Eye
} from 'lucide-react';

export function Statistics() {
  const [activeTab, setActiveTab] = useState<'geral' | 'flashcards' | 'uso' | 'historico'>('geral');
  const [logFilter, setLogFilter] = useState<string>('all');

  const stats = useLiveQuery(async () => {
    const logs = await db.activityLogs.toArray();
    const studySessions = await db.studySessions.toArray();
    const cards = await db.cards.toArray();
    const decks = await db.decks.toArray();
    const state = await db.appState.get('global');

    // 1. Métricas Gerais de Estudo
    const totalStudyTime = studySessions.reduce((acc, curr) => acc + curr.timeSpent, 0); // em segundos
    const totalSessionsCount = studySessions.length;
    
    // Tempos de sessão
    const sessionTimes = studySessions.map(s => s.timeSpent).filter(Boolean);
    const maxSessionTime = sessionTimes.length > 0 ? Math.max(...sessionTimes) : 0;
    const minSessionTime = sessionTimes.length > 0 ? Math.min(...sessionTimes) : 0;
    const avgSessionTime = sessionTimes.length > 0 ? Math.round(sessionTimes.reduce((a, b) => a + b, 0) / sessionTimes.length) : 0;

    // 2. Ofensiva (Streak)
    const currentStreak = state?.currentStreak || 0;
    const maxStreak = state?.maxStreak || 0;
    const streakDaysCount = new Set(logs.filter(l => l.category === 'streak' && l.eventType === 'streak_day_registered').map(l => l.dateStr)).size;
    const consistencyRate = Math.min(100, Math.round((streakDaysCount / 14) * 100)); // consistência nos últimos 14 dias

    // 3. Métricas de Flashcards
    const totalDecks = decks.length;
    const totalCards = cards.length;
    const newCards = cards.filter(c => c.status === 'Novo' || c.status === 'new' || c.reviewCount === 0).length;
    const learningCards = cards.filter(c => c.status === 'Aprendendo' || c.status === 'learning').length;
    const reviewCards = cards.filter(c => c.status === 'Em revisão' || c.status === 'review').length;
    const graduatedCards = cards.filter(c => c.status === 'Dominado' || c.status === 'graduated').length;
    const hardCards = cards.filter(c => c.status === 'Difícil').length;

    // Taxa de Acertos (Retenção)
    const totalReviews = studySessions.reduce((acc, curr) => acc + curr.correct + curr.incorrect, 0);
    const totalCorrectReviews = studySessions.reduce((acc, curr) => acc + curr.correct, 0);
    const accuracyRate = totalReviews > 0 ? Math.round((totalCorrectReviews / totalReviews) * 100) : 0;

    // Tempo médio de resposta
    const reviewLogs = logs.filter(l => l.eventType === 'card_reviewed' && l.value);
    const avgReviewTime = reviewLogs.length > 0 ? (reviewLogs.reduce((a, b) => a + (b.value || 0), 0) / reviewLogs.length).toFixed(1) : '0';

    // Distribuição de revisões por baralho
    const reviewsByDeckMap: Record<string, number> = {};
    logs.filter(l => l.eventType === 'card_reviewed' && l.relatedId).forEach(l => {
      reviewsByDeckMap[l.relatedId!] = (reviewsByDeckMap[l.relatedId!] || 0) + 1;
    });
    const reviewsByDeckData = await Promise.all(
      Object.entries(reviewsByDeckMap).map(async ([deckId, count]) => {
        const deck = await db.decks.get(deckId);
        return {
          name: deck?.name || 'Baralho Excluído',
          reviews: count
        };
      })
    );

    // 4. Métricas de Uso do App
    const appOpenings = logs.filter(l => l.eventType === 'session_start').length;
    const sessionEnds = logs.filter(l => l.eventType === 'session_end' && l.value);
    const totalAppTime = sessionEnds.reduce((acc, curr) => acc + (curr.value || 0), 0);
    
    // Cliques em botões/recursos
    const clickLogs = logs.filter(l => l.eventType === 'feature_click' && l.metadata?.text);
    const featureClicksMap: Record<string, number> = {};
    clickLogs.forEach(l => {
      const feature = l.metadata.text;
      featureClicksMap[feature] = (featureClicksMap[feature] || 0) + 1;
    });
    const featureClicksData = Object.entries(featureClicksMap)
      .map(([name, clicks]) => ({ name, clicks }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 8);

    // Visualizações de telas
    const screenLogs = logs.filter(l => l.eventType === 'screen_view' && l.metadata?.screen);
    const screenViewsMap: Record<string, number> = {};
    screenLogs.forEach(l => {
      const scr = l.metadata.screen;
      const cleanName = scr === '/' ? 'Painel Geral' 
                      : scr === '/decks' ? 'Baralhos' 
                      : scr === '/study' ? 'Estudos' 
                      : scr === '/stats' ? 'Estatísticas' 
                      : scr === '/settings' ? 'Configurações' 
                      : scr.includes('/cards') ? 'Gerenciador de Cards' 
                      : scr;
      screenViewsMap[cleanName] = (screenViewsMap[cleanName] || 0) + 1;
    });
    const screenViewsData = Object.entries(screenViewsMap).map(([name, views]) => ({ name, views }));

    // 5. Histórico Recente de Ações
    const recentLogs = [...logs]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 50);

    // 6. Dados de série temporal (últimos 14 dias)
    const today = startOfDay(new Date());
    const past14Days = eachDayOfInterval({ start: subDays(today, 13), end: today });
    const timelineData = past14Days.map(date => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const daySessions = studySessions.filter(s => s.dateStr === dateStr);
      const dayReviews = daySessions.reduce((acc, curr) => acc + curr.correct + curr.incorrect, 0);
      const dayStudyTime = daySessions.reduce((acc, curr) => acc + curr.timeSpent, 0);

      return {
        date: format(date, 'dd/MM'),
        revisoes: dayReviews,
        minutosEstudo: Math.round(dayStudyTime / 60)
      };
    });

    const statusData = [
      { name: 'Novos', value: newCards, color: '#60a5fa' },
      { name: 'Aprendendo', value: learningCards, color: '#fbbf24' },
      { name: 'Revisão', value: reviewCards, color: '#c084fc' },
      { name: 'Difíceis', value: hardCards, color: '#f87171' },
      { name: 'Dominados', value: graduatedCards, color: '#34d399' },
    ];

    return {
      totalStudyTime, totalSessionsCount, maxSessionTime, minSessionTime, avgSessionTime,
      totalDecks, totalCards, newCards, learningCards, reviewCards, graduatedCards, accuracyRate, avgReviewTime, reviewsByDeckData,
      currentStreak, maxStreak, consistencyRate,
      appOpenings, totalAppTime, featureClicksData, screenViewsData,
      recentLogs, timelineData, statusData
    };
  }, []);

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m`;
  };

  const getLogCategoryLabel = (category: string) => {
    switch (category) {
      case 'flashcards': return 'Estudos';
      case 'streak': return 'Ofensiva';
      case 'usage': return 'Uso do App';
      default: return category;
    }
  };

  const getLogCategoryColor = (category: string) => {
    switch (category) {
      case 'flashcards': return 'bg-purple-500/10 border-purple-500/20 text-purple-400';
      case 'streak': return 'bg-amber-500/10 border-amber-500/20 text-amber-400';
      case 'usage': return 'bg-blue-500/10 border-blue-500/20 text-blue-400';
      default: return 'bg-zinc-500/10 border-zinc-500/20 text-zinc-400';
    }
  };

  const getLogEventLabel = (eventType: string) => {
    switch (eventType) {
      case 'deck_created': return 'Baralho criado';
      case 'deck_edited': return 'Baralho editado';
      case 'deck_deleted': return 'Baralho deletado';
      case 'card_created': return 'Cartão adicionado';
      case 'card_edited': return 'Cartão editado';
      case 'card_deleted': return 'Cartão removido';
      case 'study_session_started': return 'Sessão de estudos iniciada';
      case 'study_session_completed': return 'Sessão de estudos concluída';
      case 'card_reviewed': return 'Cartão revisado';
      case 'session_start': return 'Abertura do app';
      case 'session_end': return 'Fechamento do app';
      case 'screen_view': return 'Navegação de tela';
      case 'feature_click': return 'Ação clicada';
      case 'streak_updated': return 'Ofensiva atualizada';
      default: return eventType.replace(/_/g, ' ');
    }
  };

  const filteredLogs = stats?.recentLogs.filter(log => {
    if (logFilter === 'all') return true;
    return log.category === logFilter;
  });

  if (!stats) return <div className="text-quantum-subtext p-8">Carregando métricas analíticas...</div>;

  return (
    <div className="max-w-7xl mx-auto pb-20">
      <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-white mb-2">Estatísticas de Estudos</h2>
          <p className="text-quantum-subtext font-light text-lg">Métricas de retenção, tempo de estudos e telemetria de uso.</p>
        </div>
        <div className="flex gap-1.5 p-1 bg-black/40 border border-white/5 rounded-xl">
          {(['geral', 'flashcards', 'uso', 'historico'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-xs uppercase tracking-wider font-medium transition-all ${
                activeTab === tab 
                  ? 'bg-quantum-accent/10 border border-quantum-accent/20 text-quantum-accent shadow-[0_0_12px_rgba(0,229,255,0.15)]' 
                  : 'text-quantum-subtext hover:text-white border border-transparent'
              }`}
            >
              {tab === 'geral' ? 'Visão Geral' 
               : tab === 'flashcards' ? 'Flashcards' 
               : tab === 'uso' ? 'Uso do App' 
               : 'Histórico'}
            </button>
          ))}
        </div>
      </header>

      {/* Aba: VISÃO GERAL */}
      {activeTab === 'geral' && (
        <div className="flex flex-col gap-6">
          {/* KPI Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <GlassCard className="flex flex-col">
              <span className="text-quantum-subtext text-xs uppercase tracking-wider mb-2 font-medium flex items-center gap-1.5"><Clock size={14} /> Tempo de Estudo</span>
              <span className="text-4xl font-light text-white mb-1">{formatDuration(stats.totalStudyTime)}</span>
              <span className="text-xs text-quantum-subtext mt-auto">{stats.totalSessionsCount} sessões de estudos</span>
            </GlassCard>

            <GlassCard className="flex flex-col border-quantum-accent/30 relative overflow-hidden group">
              <div className="absolute inset-0 bg-quantum-accent/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <span className="text-quantum-accent text-xs uppercase tracking-wider mb-2 font-medium flex items-center gap-1.5"><Zap size={14} /> Ofensiva Atual</span>
              <span className="text-4xl font-light text-quantum-accent mb-1">{stats.currentStreak} <span className="text-lg text-quantum-accent/60">dias</span></span>
              <span className="text-xs text-quantum-subtext mt-auto">Recorde: {stats.maxStreak} dias</span>
            </GlassCard>

            <GlassCard className="flex flex-col">
              <span className="text-quantum-subtext text-xs uppercase tracking-wider mb-2 font-medium flex items-center gap-1.5"><Layers size={14} /> Baralhos Ativos</span>
              <span className="text-4xl font-light text-white mb-1">{stats.totalDecks}</span>
              <span className="text-xs text-quantum-subtext mt-auto">{stats.totalCards} cartões no total</span>
            </GlassCard>

            <GlassCard className="flex flex-col">
              <span className="text-quantum-subtext text-xs uppercase tracking-wider mb-2 font-medium flex items-center gap-1.5"><Target size={14} /> Taxa de Retenção</span>
              <span className="text-4xl font-light text-white mb-1">{stats.accuracyRate}%</span>
              <span className="text-xs text-quantum-subtext mt-auto">{stats.timelineData.reduce((a,b)=>a+b.revisoes,0)} revisões (14d)</span>
            </GlassCard>
          </div>

          {/* Gráfico de Evolução */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <GlassCard className="lg:col-span-2">
              <h3 className="text-[11px] font-medium uppercase tracking-[0.2em] text-quantum-subtext mb-6">Evolução dos Estudos (Últimos 14 dias)</h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorTempo" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00e5ff" stopOpacity={0.25}/>
                        <stop offset="100%" stopColor="#00e5ff" stopOpacity={0.01}/>
                      </linearGradient>
                      <linearGradient id="colorRevisoes" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#c084fc" stopOpacity={0.25}/>
                        <stop offset="100%" stopColor="#c084fc" stopOpacity={0.01}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                    <XAxis dataKey="date" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} dy={10} tick={{ fill: '#a1a1aa' }} />
                    <YAxis stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} dx={-10} tick={{ fill: '#52525b' }} />
                    <Tooltip 
                      cursor={{ stroke: 'rgba(255,255,255,0.08)', strokeWidth: 1 }} 
                      content={<CustomTooltip />}
                    />
                    <Area 
                      type="monotone" 
                      name="Tempo de Estudo (Minutos)"
                      dataKey="minutosEstudo" 
                      stroke="#00e5ff" 
                      strokeWidth={2.5}
                      fillOpacity={1} 
                      fill="url(#colorTempo)"
                    />
                    <Area 
                      type="monotone" 
                      name="Revisões Completadas"
                      dataKey="revisoes" 
                      stroke="#c084fc" 
                      strokeWidth={2.5}
                      fillOpacity={1} 
                      fill="url(#colorRevisoes)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="flex flex-col">
              <h3 className="text-[11px] font-medium uppercase tracking-[0.2em] text-quantum-subtext mb-6">Consistência e Médias</h3>
              <div className="flex-1 flex flex-col justify-around gap-4 py-2">
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <div>
                    <div className="text-white text-sm">Consistência Mensal</div>
                    <div className="text-xs text-quantum-subtext">Frequência ativa nos estudos</div>
                  </div>
                  <span className="text-2xl font-light text-white">{stats.consistencyRate}%</span>
                </div>
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <div>
                    <div className="text-white text-sm">Tempo Médio por Sessão</div>
                    <div className="text-xs text-quantum-subtext">Tempo estudado por dia ativo</div>
                  </div>
                  <span className="text-2xl font-light text-white">{formatDuration(stats.avgSessionTime)}</span>
                </div>
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <div>
                    <div className="text-white text-sm">Maior Sessão de Estudo</div>
                    <div className="text-xs text-quantum-subtext">Recorde de estudos ininterruptos</div>
                  </div>
                  <span className="text-2xl font-light text-white">{formatDuration(stats.maxSessionTime)}</span>
                </div>
                <div className="flex justify-between items-center pb-1">
                  <div>
                    <div className="text-white text-sm">Dias Consecutivos</div>
                    <div className="text-xs text-quantum-subtext">Ofensiva de estudos ininterruptos</div>
                  </div>
                  <span className="text-2xl font-light text-quantum-accent">{stats.currentStreak} dias</span>
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      {/* Aba: FLASHCARDS */}
      {activeTab === 'flashcards' && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Status distribution Pie */}
            <GlassCard className="flex flex-col items-center relative">
              <h3 className="text-[11px] font-medium uppercase tracking-[0.2em] text-quantum-subtext mb-6 self-start">Distribuição dos Cartões</h3>
              
              <div className="h-64 w-full relative">
                {stats.totalCards > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <defs>
                          <linearGradient id="pieNovo" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#60a5fa" />
                            <stop offset="100%" stopColor="#2563eb" />
                          </linearGradient>
                          <linearGradient id="pieAprendendo" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#fbbf24" />
                            <stop offset="100%" stopColor="#d97706" />
                          </linearGradient>
                          <linearGradient id="pieRevisao" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#c084fc" />
                            <stop offset="100%" stopColor="#7c3aed" />
                          </linearGradient>
                          <linearGradient id="pieDificeis" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#f87171" />
                            <stop offset="100%" stopColor="#dc2626" />
                          </linearGradient>
                          <linearGradient id="pieDominados" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#34d399" />
                            <stop offset="100%" stopColor="#059669" />
                          </linearGradient>
                        </defs>
                        <Pie
                          data={stats.statusData}
                          innerRadius={65}
                          outerRadius={80}
                          paddingAngle={6}
                          dataKey="value"
                          stroke="none"
                          cornerRadius={4}
                          animationDuration={1000}
                        >
                          {stats.statusData.map((entry, index) => {
                            const fillIds = ['url(#pieNovo)', 'url(#pieAprendendo)', 'url(#pieRevisao)', 'url(#pieDificeis)', 'url(#pieDominados)'];
                            return <Cell key={`cell-${index}`} fill={fillIds[index] || entry.color} />;
                          })}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-[15px]">
                      <span className="text-4xl font-light text-white tracking-tight mb-1">{stats.totalCards}</span>
                      <span className="text-[9px] uppercase tracking-[0.15em] text-quantum-subtext">Total de Cards</span>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center opacity-50">
                    <span className="text-sm font-light text-quantum-subtext">Nenhum cartão cadastrado.</span>
                  </div>
                )}
              </div>
              
              <div className="w-full grid grid-cols-2 gap-4 mt-2">
                {stats.statusData.map(item => (
                  <div key={item.name} className="flex flex-col border-l border-white/10 pl-3">
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-[10px] font-medium uppercase tracking-wider text-quantum-subtext">{item.name}</span>
                    </div>
                    <span className="text-lg text-white font-light">{item.value}</span>
                  </div>
                ))}
              </div>
            </GlassCard>

            {/* Deck study distribution */}
            <GlassCard className="lg:col-span-2">
              <h3 className="text-[11px] font-medium uppercase tracking-[0.2em] text-quantum-subtext mb-6">Revisões por Baralho (Histórico total)</h3>
              <div className="h-80 w-full">
                {stats.reviewsByDeckData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.reviewsByDeckData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="barReviews" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#c084fc" stopOpacity={0.85} />
                          <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.15} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                      <XAxis dataKey="name" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} dy={10} tick={{ fill: '#a1a1aa' }} />
                      <YAxis stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} dx={-10} tick={{ fill: '#52525b' }} />
                      <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                      <Bar dataKey="reviews" fill="url(#barReviews)" stroke="#c084fc" strokeWidth={1} radius={[6, 6, 0, 0]} maxBarSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center opacity-50">
                    <span className="text-sm font-light text-quantum-subtext">Nenhuma revisão efetuada ainda.</span>
                  </div>
                )}
              </div>
            </GlassCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <GlassCard className="flex flex-col items-start gap-1.5">
              <span className="text-quantum-subtext text-xs uppercase tracking-wider font-medium">Cartões Novos</span>
              <span className="text-4xl font-light text-white">{stats.newCards}</span>
              <span className="text-xs text-quantum-subtext mt-auto">Aguardando primeira revisão</span>
            </GlassCard>
            <GlassCard className="flex flex-col items-start gap-1.5">
              <span className="text-quantum-subtext text-xs uppercase tracking-wider font-medium">Tempo Médio de Resposta</span>
              <span className="text-4xl font-light text-white">{stats.avgReviewTime}s</span>
              <span className="text-xs text-quantum-subtext mt-auto">Tempo médio para responder cada cartão</span>
            </GlassCard>
            <GlassCard className="flex flex-col items-start gap-1.5">
              <span className="text-quantum-subtext text-xs uppercase tracking-wider font-medium">Taxa de Acertos</span>
              <span className="text-4xl font-light text-emerald-400">{stats.accuracyRate}%</span>
              <span className="text-xs text-quantum-subtext mt-auto">Porcentagem de lembrança correta</span>
            </GlassCard>
          </div>
        </div>
      )}

      {/* Aba: USO DO APP */}
      {activeTab === 'uso' && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <GlassCard className="flex flex-col">
              <span className="text-quantum-subtext text-xs uppercase tracking-wider mb-2 font-medium flex items-center gap-1.5"><Navigation size={14} /> Acessos Registrados</span>
              <span className="text-4xl font-light text-white mb-1">{stats.appOpenings} vezes</span>
              <span className="text-xs text-quantum-subtext mt-auto">Vezes em que o aplicativo foi iniciado</span>
            </GlassCard>

            <GlassCard className="flex flex-col">
              <span className="text-quantum-subtext text-xs uppercase tracking-wider mb-2 font-medium flex items-center gap-1.5"><Clock size={14} /> Tempo Total Ativo</span>
              <span className="text-4xl font-light text-white mb-1">{formatDuration(stats.totalAppTime)}</span>
              <span className="text-xs text-quantum-subtext mt-auto">Duração acumulada de uso ativo</span>
            </GlassCard>

            <GlassCard className="flex flex-col">
              <span className="text-quantum-subtext text-xs uppercase tracking-wider mb-2 font-medium flex items-center gap-1.5"><Activity size={14} /> Cliques Mapeados</span>
              <span className="text-4xl font-light text-white mb-1">{stats.recentLogs.filter(l=>l.eventType==='feature_click').length} ações</span>
              <span className="text-xs text-quantum-subtext mt-auto">Interações com botões e recursos</span>
            </GlassCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Visualizações de telas */}
            <GlassCard>
              <h3 className="text-[11px] font-medium uppercase tracking-[0.2em] text-quantum-subtext mb-6">Telas Mais Visitadas</h3>
              <div className="h-72 w-full">
                {stats.screenViewsData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.screenViewsData} layout="vertical" margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="barScreenViews" x1="1" y1="0" x2="0" y2="0">
                          <stop offset="0%" stopColor="#3b82f6" stopOpacity={1} />
                          <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.1} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" horizontal={false} />
                      <XAxis type="number" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis dataKey="name" type="category" stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} width={120} />
                      <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                      <Bar dataKey="views" fill="url(#barScreenViews)" radius={[0, 4, 4, 0]} barSize={16} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center opacity-50">
                    <span className="text-sm font-light text-quantum-subtext">Sem dados de navegação.</span>
                  </div>
                )}
              </div>
            </GlassCard>

            {/* Cliques em recursos */}
            <GlassCard>
              <h3 className="text-[11px] font-medium uppercase tracking-[0.2em] text-quantum-subtext mb-6">Recursos e Cliques Populares</h3>
              <div className="h-72 w-full">
                {stats.featureClicksData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.featureClicksData} layout="vertical" margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="barFeatureClicks" x1="1" y1="0" x2="0" y2="0">
                          <stop offset="0%" stopColor="#00e5ff" stopOpacity={1} />
                          <stop offset="100%" stopColor="#00e5ff" stopOpacity={0.1} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" horizontal={false} />
                      <XAxis type="number" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis dataKey="name" type="category" stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} width={120} />
                      <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                      <Bar dataKey="clicks" fill="url(#barFeatureClicks)" radius={[0, 4, 4, 0]} barSize={14} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center opacity-50">
                    <span className="text-sm font-light text-quantum-subtext">Sem logs de cliques registrados.</span>
                  </div>
                )}
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      {/* Aba: HISTÓRICO */}
      {activeTab === 'historico' && (
        <div className="flex flex-col gap-6">
          <GlassCard className="p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
              <div>
                <h3 className="text-[11px] font-medium uppercase tracking-[0.2em] text-quantum-subtext mb-1">Registro Histórico de Auditoria</h3>
                <p className="text-xs text-quantum-subtext">Visualização sequencial das telemetrias registradas no banco local do app.</p>
              </div>

              {/* Filtros */}
              <div className="flex flex-wrap gap-1 p-0.5 bg-black/40 border border-white/5 rounded-xl text-xs">
                {['all', 'flashcards', 'streak', 'usage'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setLogFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg capitalize font-medium transition-all ${
                      logFilter === cat 
                        ? 'bg-white/10 text-white border border-white/5' 
                        : 'text-quantum-subtext hover:text-white border border-transparent'
                    }`}
                  >
                    {cat === 'all' ? 'Tudo' : getLogCategoryLabel(cat)}
                  </button>
                ))}
              </div>
            </div>

            {/* Linha do tempo */}
            <div className="flex flex-col max-h-[500px] overflow-y-auto pr-2 divide-y divide-white/5 border border-white/5 rounded-xl bg-black/20">
              {filteredLogs && filteredLogs.length > 0 ? (
                filteredLogs.map(log => (
                  <div key={log.id} className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 transition-colors hover:bg-white/[0.01]">
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-0.5 rounded-full border text-[9px] uppercase tracking-wider font-semibold ${getLogCategoryColor(log.category)}`}>
                        {getLogCategoryLabel(log.category)}
                      </span>
                      <div>
                        <div className="text-white text-sm font-medium">{getLogEventLabel(log.eventType)}</div>
                        {log.metadata && (
                          <div className="text-xs text-quantum-subtext font-light mt-0.5">
                            {Object.entries(log.metadata).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(' | ')}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-right">
                      {log.value !== undefined && (
                        <span className="text-xs font-mono bg-white/5 border border-white/10 text-white rounded px-2 py-0.5">
                          Valor: {log.value}
                        </span>
                      )}
                      <span className="text-[11px] text-quantum-subtext font-mono">
                        {format(new Date(log.timestamp), 'dd/MM/yyyy HH:mm:ss')}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-20 text-quantum-subtext">
                  Nenhum evento registrado correspondente a esse filtro.
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}

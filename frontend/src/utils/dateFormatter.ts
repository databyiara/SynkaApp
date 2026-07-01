import { differenceInCalendarDays, format, isToday, isTomorrow, startOfDay } from 'date-fns';

export function formatNextReview(dueDateMs?: number): string {
  if (!dueDateMs) return 'Novo';
  const dueDate = new Date(dueDateMs);
  const now = new Date();
  
  if (isToday(dueDate)) {
    return `Hoje às ${format(dueDate, 'HH:mm')}`;
  }
  if (isTomorrow(dueDate)) {
    return `Amanhã às ${format(dueDate, 'HH:mm')}`;
  }
  
  const diffDays = differenceInCalendarDays(dueDate, now);
  if (diffDays > 0) {
    if (diffDays < 7) {
      return `Em ${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`;
    }
    if (diffDays < 30) {
      const weeks = Math.round(diffDays / 7);
      return `Em ${weeks} ${weeks === 1 ? 'semana' : 'semanas'}`;
    }
    const months = Math.round(diffDays / 30);
    return `Em ${months} ${months === 1 ? 'mês' : 'meses'}`;
  }
  
  // Data passada (atrasada)
  return `${format(dueDate, 'dd/MM/yyyy')} às ${format(dueDate, 'HH:mm')}`;
}

export function getCardDueStatus(dueDateMs?: number, reviewCount?: number): 'Novo' | 'Disponível' | 'Agendado' | 'Atrasado' {
  if (!dueDateMs || !reviewCount) return 'Novo';
  
  const todayMs = startOfDay(new Date()).getTime();
  const endOfTodayMs = todayMs + 24 * 60 * 60 * 1000 - 1;
  
  if (dueDateMs < todayMs) {
    return 'Atrasado';
  }
  if (dueDateMs <= endOfTodayMs) {
    return 'Disponível';
  }
  return 'Agendado';
}

export function getStatusColor(status: string) {
  switch (status) {
    case 'Novo': return 'bg-blue-500/10 border-blue-500/20 text-blue-400';
    case 'Aprendendo': return 'bg-amber-500/10 border-amber-500/20 text-amber-400';
    case 'Em revisão': return 'bg-purple-500/10 border-purple-500/20 text-purple-400';
    case 'Difícil': return 'bg-red-500/10 border-red-500/20 text-red-400';
    case 'Dominado': return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400';
    default: return 'bg-zinc-500/10 border-zinc-500/20 text-zinc-400';
  }
}

export function getDueStatusColor(dueStatus: string) {
  switch (dueStatus) {
    case 'Novo': return 'bg-blue-500/10 border-blue-500/20 text-blue-400';
    case 'Disponível': return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400';
    case 'Agendado': return 'bg-zinc-500/10 border-zinc-500/20 text-zinc-400';
    case 'Atrasado': return 'bg-red-500/10 border-red-500/20 text-red-400';
    default: return 'bg-zinc-500/10 border-zinc-500/20 text-zinc-400';
  }
}

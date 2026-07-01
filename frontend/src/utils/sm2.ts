export type Quality = 1 | 2 | 3 | 4; 
// 1 = Errei
// 2 = Difícil
// 3 = Bom
// 4 = Fácil

export interface SpacedRepetitionResult {
  interval: number;
  easeFactor: number;
  dueDate: number;
  status: 'Novo' | 'Aprendendo' | 'Em revisão' | 'Difícil' | 'Dominado';
}

export function calculateSpacedRepetition(
  quality: Quality,
  currentEaseFactor: number,
  currentInterval: number,
  reviewCount: number
): SpacedRepetitionResult {
  let easeFactor = currentEaseFactor || 2.5;
  let interval = currentInterval || 0;
  let nextInterval = 1;
  let status: 'Novo' | 'Aprendendo' | 'Em revisão' | 'Difícil' | 'Dominado' = 'Em revisão';

  // 1. Mapeia qualidades de 1 a 4 para notas SM2 (0 a 5)
  let q = 3;
  if (quality === 1) q = 0; // Errei
  if (quality === 2) q = 2; // Difícil
  if (quality === 3) q = 4; // Bom
  if (quality === 4) q = 5; // Fácil

  // Atualizar Fator de Facilidade
  easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;

  // 2. Determinar novo Intervalo e Status
  if (quality === 1) {
    // Errei
    nextInterval = 1;
    status = 'Aprendendo';
  } else if (quality === 2) {
    // Difícil
    nextInterval = interval <= 1 ? 1 : Math.round(interval * 1.2);
    status = 'Difícil';
  } else if (quality === 3) {
    // Bom
    if (interval === 0) {
      nextInterval = 1;
    } else if (interval === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.round(interval * easeFactor);
    }
    status = 'Em revisão';
  } else {
    // Fácil
    if (interval === 0) {
      nextInterval = 4;
    } else if (interval === 1) {
      nextInterval = 8;
    } else {
      nextInterval = Math.round(interval * easeFactor * 1.3);
    }
    status = nextInterval >= 15 ? 'Dominado' : 'Em revisão';
  }

  // 3. Calcular data local 00:00
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + nextInterval);
  dueDate.setHours(0, 0, 0, 0);

  return {
    interval: nextInterval,
    easeFactor: parseFloat(easeFactor.toFixed(2)),
    dueDate: dueDate.getTime(),
    status
  };
}

// Mantendo compatibilidade com código antigo legado que usa calculateSM2
export function calculateSM2(
  quality: Quality,
  easeFactor: number,
  interval: number,
  lapses: number
) {
  const res = calculateSpacedRepetition(quality, easeFactor, interval, 0);
  return {
    interval: res.interval,
    easeFactor: res.easeFactor,
    nextReviewDate: res.dueDate
  };
}

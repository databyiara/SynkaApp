import { db, type ActivityLog, type Card, type Deck } from '../db/db';
import { v4 as uuidv4 } from 'uuid';
import { subDays, startOfDay, format, parseISO, differenceInCalendarDays } from 'date-fns';

export async function trackEvent(
  category: 'flashcards' | 'streak' | 'usage',
  eventType: string,
  value?: number,
  relatedId?: string,
  metadata?: any
) {
  try {
    const log: ActivityLog = {
      id: uuidv4(),
      timestamp: Date.now(),
      dateStr: new Date().toISOString().split('T')[0],
      category,
      eventType,
      value,
      relatedId,
      userId: 'default_user',
      metadata
    };
    await db.activityLogs.add(log);
  } catch (err) {
    console.error("Erro ao registrar evento de atividade:", err);
  }
}

export async function seedAnalyticsData() {
  try {
    // Limpa registros obsoletos de produtividade/pomodoro ou se não houver telemetria de ofensivas
    // @ts-ignore
    const oldLogsCount = await db.activityLogs.where('category').anyOf('productivity', 'tasks').count();
    const hasStreakLogs = await db.activityLogs.where('eventType').equals('streak_day_registered').count() > 0;
    
    if (oldLogsCount > 0 || (await db.activityLogs.count() > 0 && !hasStreakLogs)) {
      console.log("Limpando base analítica legada para migrar Ofensiva...");
      await db.activityLogs.clear();
      // @ts-ignore
      await db.tasks.clear();
      // @ts-ignore
      await db.pomodoroSessions.clear();
      await db.studySessions.clear();
    }

    const logCount = await db.activityLogs.count();
    if (logCount > 0) return;

    console.log("Populando banco de dados com histórico de telemetria do Synka...");
    const today = startOfDay(new Date());

    // 1. Criar baralhos e cartões de exemplo se não existirem
    let deckIds: string[] = [];
    const deckCount = await db.decks.count();
    if (deckCount === 0) {
      const sampleDecks: Deck[] = [
        { id: uuidv4(), name: 'Vocabulário de Inglês', description: 'Termos e expressões avançadas', createdAt: subDays(today, 15).getTime() },
        { id: uuidv4(), name: 'Anatomia Humana', description: 'Sistemas do corpo humano', createdAt: subDays(today, 12).getTime() },
        { id: uuidv4(), name: 'Arquitetura de Sistemas', description: 'Design patterns e sistemas distribuídos', createdAt: subDays(today, 8).getTime() }
      ];
      for (const d of sampleDecks) {
        await db.decks.add(d);
        deckIds.push(d.id);
        
        // Registrar criação do baralho
        await db.activityLogs.add({
          id: uuidv4(),
          timestamp: d.createdAt,
          dateStr: format(new Date(d.createdAt), 'yyyy-MM-dd'),
          category: 'flashcards',
          eventType: 'deck_created',
          relatedId: d.id,
          userId: 'default_user',
          metadata: { name: d.name }
        });
      }

      // Adicionar cartões ao baralho de Inglês
      const englishDeckId = deckIds[0];
      const englishCards: Partial<Card>[] = [
        { front: '<p>O que significa a expressão "bite the bullet"?</p>', back: '<p>Encarar uma situação difícil com coragem.</p>', tags: ['expressões', 'idioms'], status: 'graduated' },
        { front: '<p>Traduza: "Break a leg"</p>', back: '<p>Boa sorte (usado principalmente no teatro).</p>', tags: ['expressões'], status: 'review' },
        { front: '<p>O que significa "under the weather"?</p>', back: '<p>Sentir-se indisposto ou doente.</p>', tags: ['expressões', 'saúde'], status: 'learning' },
        { front: '<p>Como dizer "de vez em quando" em inglês?</p>', back: '<p>Once in a blue moon.</p>', tags: ['frequência'], status: 'new' }
      ];

      for (const c of englishCards) {
        const cardId = uuidv4();
        await db.cards.add({
          id: cardId,
          deckId: englishDeckId,
          front: c.front!,
          back: c.back!,
          tags: c.tags || [],
          status: (c.status || 'new') as any,
          easeFactor: 2.5,
          interval: 0,
          nextReviewDate: Date.now(),
          dueDate: Date.now(),
          reviewCount: 2,
          lapses: 0,
          lapseCount: 0,
          createdAt: subDays(today, 14).getTime()
        });

        await db.activityLogs.add({
          id: uuidv4(),
          timestamp: subDays(today, 14).getTime(),
          dateStr: format(subDays(today, 14), 'yyyy-MM-dd'),
          category: 'flashcards',
          eventType: 'card_created',
          relatedId: cardId,
          userId: 'default_user'
        });
      }
    } else {
      const existingDecks = await db.decks.toArray();
      deckIds = existingDecks.map(d => d.id);
    }

    // 2. Criar Sessões de Estudos e Revisões dos Flashcards
    for (let i = 14; i >= 0; i--) {
      const date = subDays(today, i);
      const dateStr = format(date, 'yyyy-MM-dd');
      
      // 85% de chance de ter estudado nesse dia
      if (Math.random() > 0.15) {
        const correct = 8 + Math.floor(Math.random() * 20);
        const incorrect = 1 + Math.floor(Math.random() * 5);
        const timeSpent = (correct + incorrect) * (6 + Math.floor(Math.random() * 12)); // média de 6-18s por card
        const xp = correct * 10 + incorrect * 2;
        
        const sessionId = uuidv4();
        await db.studySessions.add({
          id: sessionId,
          dateStr,
          timeSpent,
          correct,
          incorrect,
          xp
        });

        // Registrar presença para a Ofensiva neste dia
        await db.activityLogs.add({
          id: uuidv4(),
          timestamp: date.getTime() + 8 * 3600 * 1000, // 8h da manhã
          dateStr,
          category: 'streak',
          eventType: 'streak_day_registered',
          value: 1,
          userId: 'default_user',
          metadata: {
            time: '08:00:00',
            counted: true,
            break: false
          }
        });

        // Registrar início da sessão
        const sessionStartTime = date.getTime() + (9 + Math.floor(Math.random() * 10)) * 3600 * 1000; // Entre 9:00 e 19:00
        await db.activityLogs.add({
          id: uuidv4(),
          timestamp: sessionStartTime,
          dateStr,
          category: 'flashcards',
          eventType: 'study_session_started',
          relatedId: sessionId,
          userId: 'default_user'
        });

        // Registrar revisões de cartões individuais
        const totalReviews = correct + incorrect;
        let runningTime = sessionStartTime;
        for (let r = 0; r < totalReviews; r++) {
          const isCorrect = r < correct;
          const cardReviewDuration = 4 + Math.floor(Math.random() * 16); // 4-20 segundos
          runningTime += cardReviewDuration * 1000;
          
          await db.activityLogs.add({
            id: uuidv4(),
            timestamp: runningTime,
            dateStr,
            category: 'flashcards',
            eventType: 'card_reviewed',
            value: cardReviewDuration,
            relatedId: deckIds[0] || 'default_deck',
            userId: 'default_user',
            metadata: {
              quality: isCorrect ? (Math.random() > 0.4 ? 4 : 5) : (Math.random() > 0.5 ? 2 : 1), // Qualidade SM2
              correct: isCorrect
            }
          });
        }

        // Registrar conclusão da sessão
        await db.activityLogs.add({
          id: uuidv4(),
          timestamp: runningTime,
          dateStr,
          category: 'flashcards',
          eventType: 'study_session_completed',
          value: timeSpent, // total de segundos estudados
          relatedId: sessionId,
          userId: 'default_user',
          metadata: { correct, incorrect, xp }
        });
      }
    }

    // 3. Criar logs de uso do aplicativo e cliques nas telas
    const screens = ['/', '/decks', '/study', '/stats', '/settings'];
    const features = ['Ver Resposta', 'Tocar Áudio', 'Gerar Áudio', 'Fácil', 'Bom', 'Difícil', 'Criar Deck', 'Novo Cartão'];
    
    for (let i = 14; i >= 0; i--) {
      const date = subDays(today, i);
      const dateStr = format(date, 'yyyy-MM-dd');
      
      const appOpens = 1 + Math.floor(Math.random() * 2);
      for (let ao = 0; ao < appOpens; ao++) {
        const startHour = 8 + Math.floor(Math.random() * 14); // 8:00 às 22:00
        const sessionStart = date.getTime() + startHour * 3600 * 1000;
        const totalDurationSec = 200 + Math.floor(Math.random() * 1000); // 3 a 20 minutos
        
        await db.activityLogs.add({
          id: uuidv4(),
          timestamp: sessionStart,
          dateStr,
          category: 'usage',
          eventType: 'session_start',
          userId: 'default_user'
        });

        // Navegação de telas
        const screenNavCount = 2 + Math.floor(Math.random() * 4);
        let currentScreenTime = sessionStart;
        for (let s = 0; s < screenNavCount; s++) {
          const screen = screens[Math.floor(Math.random() * screens.length)];
          currentScreenTime += Math.floor((totalDurationSec / screenNavCount) * 1000);
          
          await db.activityLogs.add({
            id: uuidv4(),
            timestamp: currentScreenTime,
            dateStr,
            category: 'usage',
            eventType: 'screen_view',
            userId: 'default_user',
            metadata: { screen }
          });

          // Cliques em recursos (20% de chance por tela)
          if (Math.random() > 0.6) {
            const feat = features[Math.floor(Math.random() * features.length)];
            await db.activityLogs.add({
              id: uuidv4(),
              timestamp: currentScreenTime + 2000,
              dateStr,
              category: 'usage',
              eventType: 'feature_click',
              userId: 'default_user',
              metadata: { text: feat, screen }
            });
          }
        }

        await db.activityLogs.add({
          id: uuidv4(),
          timestamp: sessionStart + totalDurationSec * 1000,
          dateStr,
          category: 'usage',
          eventType: 'session_end',
          value: totalDurationSec, // uso em segundos
          userId: 'default_user'
        });
      }
    }

    // 4. Configurar Estado Inicial da Ofensiva no AppState
    const state = await db.appState.get('global');
    if (!state) {
      await db.appState.put({
        id: 'global',
        currentStreak: 12,
        maxStreak: 15,
        lastStudyDateStr: format(new Date(), 'yyyy-MM-dd'),
        xp: 1250
      });
    }

    console.log("População da telemetria de Flashcards concluída com sucesso!");
  } catch (err) {
    console.error("Falha ao popular o banco de dados com histórico de estatísticas:", err);
  }
}

export async function checkAndUpdateStreak() {
  try {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const appState = await db.appState.get('global');
    
    if (!appState) {
      // Primeiro acesso do usuário na história do app
      const newState = {
        id: 'global',
        currentStreak: 1,
        maxStreak: 1,
        lastStudyDateStr: todayStr,
        xp: 0
      };
      await db.appState.put(newState);
      
      // Log de presença para a ofensiva
      await db.activityLogs.add({
        id: uuidv4(),
        timestamp: Date.now(),
        dateStr: todayStr,
        category: 'streak',
        eventType: 'streak_day_registered',
        value: 1,
        userId: 'default_user',
        metadata: {
          time: format(new Date(), 'HH:mm:ss'),
          counted: true,
          break: false,
          currentStreak: 1,
          maxStreak: 1
        }
      });
      console.log("Ofensiva inicializada: 1 dia.");
      return;
    }

    const lastAccessStr = appState.lastStudyDateStr;
    if (!lastAccessStr) {
      // Sem data prévia cadastrada, inicia ofensiva hoje
      appState.lastStudyDateStr = todayStr;
      appState.currentStreak = 1;
      if (appState.maxStreak < 1) appState.maxStreak = 1;
      await db.appState.put(appState);

      await db.activityLogs.add({
        id: uuidv4(),
        timestamp: Date.now(),
        dateStr: todayStr,
        category: 'streak',
        eventType: 'streak_day_registered',
        value: 1,
        userId: 'default_user',
        metadata: {
          time: format(new Date(), 'HH:mm:ss'),
          counted: true,
          break: false,
          currentStreak: 1,
          maxStreak: appState.maxStreak
        }
      });
      return;
    }

    if (lastAccessStr === todayStr) {
      // Já acessou hoje, nada a fazer
      return;
    }

    const lastDate = parseISO(lastAccessStr);
    const today = parseISO(todayStr);
    const diffDays = differenceInCalendarDays(today, lastDate);

    let currentStreak = appState.currentStreak;
    let maxStreak = appState.maxStreak;
    let hadBreak = false;

    if (diffDays === 1) {
      // Acessou no dia seguinte (ontem foi o último acesso), ofensiva continua!
      currentStreak += 1;
      if (currentStreak > maxStreak) {
        maxStreak = currentStreak;
      }
    } else {
      // Perdeu mais de 1 dia, quebrou a sequência!
      hadBreak = true;
      
      // Registra a quebra da sequência no histórico
      await db.activityLogs.add({
        id: uuidv4(),
        timestamp: Date.now(),
        dateStr: todayStr,
        category: 'streak',
        eventType: 'streak_break_detected',
        value: diffDays,
        userId: 'default_user',
        metadata: {
          time: format(new Date(), 'HH:mm:ss'),
          lastAccessDate: lastAccessStr,
          daysMissed: diffDays - 1
        }
      });
      
      // Reinicia a sequência para 1 hoje (primeiro acesso)
      currentStreak = 1;
    }

    // Salva o estado atualizado
    appState.currentStreak = currentStreak;
    appState.maxStreak = maxStreak;
    appState.lastStudyDateStr = todayStr;
    await db.appState.put(appState);

    // Registra a presença do dia no histórico de ofensiva
    await db.activityLogs.add({
      id: uuidv4(),
      timestamp: Date.now(),
      dateStr: todayStr,
      category: 'streak',
      eventType: 'streak_day_registered',
      value: currentStreak,
      userId: 'default_user',
      metadata: {
        time: format(new Date(), 'HH:mm:ss'),
        counted: true,
        break: hadBreak,
        currentStreak,
        maxStreak
      }
    });

    console.log(`Ofensiva atualizada: ${currentStreak} dias (quebra: ${hadBreak}).`);
  } catch (err) {
    console.error("Erro ao verificar/atualizar ofensiva:", err);
  }
}

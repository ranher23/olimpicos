import { Router } from 'express';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { requireAuth } from '../middleware/auth.js';

const attemptSchema = z.object({
  moduleId: z.number().int().positive(),
  unitId: z.number().int().positive().nullable().optional(),
  mode: z.enum(['practice', 'mock_exam', 'lab', 'contest']).default('practice'),
  language: z.enum(['es', 'en']).default('es'),
  score: z.number().int().min(0),
  maxScore: z.number().int().min(1),
  durationSec: z.number().int().min(0).default(0),
  heartsRemaining: z.number().int().min(0).max(5).optional(),
  details: z.record(z.unknown()).optional()
});

export const BADGE_CATALOG: Record<string, { title: string; description: string; icon: string }> = {
  first_lesson: { title: 'Primer Paso Olímpico', description: 'Completaste tu primera sesión de entrenamiento', icon: 'award' },
  perfect_score: { title: 'Precisión Perfecta', description: 'Lograste 100% de aciertos en una lección o reto', icon: 'star' },
  fraction_master: { title: 'Maestro de Fracciones', description: 'Completaste retos en el Laboratorio Interactivo de Fracciones', icon: 'pie-chart' },
  mock_finisher: { title: 'Simulacro Superado', description: 'Completaste un simulacro cronometrado tipo Canguro', icon: 'timer' },
  hard_exam_challenger: { title: 'Desafío de Élite', description: 'Completaste la Prueba 3 de Alta Dificultad en Matemáticas', icon: 'flame' },
  bilingual_math: { title: 'Matemático Bilingüe', description: 'Entrenaste matemáticas en Español e Inglés', icon: 'globe' },
  spelling_champ: { title: 'Campeón del Deletreo', description: 'Completaste una sesión o concurso de Spelling Bee', icon: 'sparkles' },
  streak_7: { title: 'Racha Imparable', description: 'Mantuviste 7 días seguidos de entrenamiento', icon: 'flame' },
  xp_500: { title: 'Liga de Plata (500 XP)', description: 'Alcanzaste los 500 puntos de experiencia', icon: 'medal' },
  xp_1000: { title: 'Liga Olímpica (1000 XP)', description: 'Superaste los 1000 puntos de experiencia', icon: 'trophy' }
};

export function createProgressRouter(db: Database.Database): Router {
  const router = Router();

  router.post('/attempts', requireAuth, (req, res) => {
    const parsed = attemptSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Datos de intento inválidos', details: parsed.error.flatten() });
      return;
    }

    const { moduleId, unitId, mode, language, score, maxScore, durationSec, heartsRemaining, details } = parsed.data;
    const userId = req.user!.userId;

    const ratio = maxScore > 0 ? score / maxScore : 0;
    const isHardExam = mode === 'mock_exam' && details?.examSet === 'exam3_hard';
    const baseXp = mode === 'mock_exam' ? (isHardExam ? 190 : 140) : mode === 'contest' ? 110 : mode === 'lab' ? 90 : 80;
    const xpEarned = Math.max(15, Math.round(baseXp * Math.max(0.25, ratio)) + (ratio === 1 ? 25 : 0));

    const userRow = db
      .prepare('SELECT xp, streak_days, last_active_date, hearts FROM users WHERE id = ?')
      .get(userId) as { xp: number; streak_days: number; last_active_date: string | null; hearts: number };

    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    let newStreak = userRow.streak_days;
    if (userRow.last_active_date !== today) {
      newStreak = userRow.last_active_date === yesterday ? userRow.streak_days + 1 : 1;
    }

    const newXp = userRow.xp + xpEarned;
    const newHearts = heartsRemaining !== undefined ? Math.max(1, heartsRemaining) : userRow.hearts;

    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO lesson_attempts (user_id, module_id, unit_id, mode, language, score, max_score, xp_earned, duration_sec, details_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(userId, moduleId, unitId ?? null, mode, language, score, maxScore, xpEarned, durationSec, JSON.stringify(details ?? {}));

      db.prepare(
        'UPDATE users SET xp = ?, streak_days = ?, last_active_date = ?, hearts = ? WHERE id = ?'
      ).run(newXp, newStreak, today, newHearts, userId);

      // Evaluate unlockable badges
      const unlocked: string[] = [];
      const award = (code: string) => {
        const resInsert = db.prepare('INSERT OR IGNORE INTO user_badges (user_id, badge_code) VALUES (?, ?)').run(userId, code);
        if (resInsert.changes > 0) unlocked.push(code);
      };

      award('first_lesson');
      if (ratio >= 1) award('perfect_score');
      if (mode === 'lab') award('fraction_master');
      if (mode === 'mock_exam') award('mock_finisher');
      if (isHardExam) award('hard_exam_challenger');
      if (newStreak >= 7) award('streak_7');
      if (newXp >= 500) award('xp_500');
      if (newXp >= 1000) award('xp_1000');

      const mod = db.prepare('SELECT slug FROM olympiad_modules WHERE id = ?').get(moduleId) as { slug: string } | undefined;
      if (mod?.slug === 'spelling') {
        award('spelling_champ');
      }
      if (mod?.slug === 'math') {
        const langCount = db
          .prepare('SELECT COUNT(DISTINCT language) as c FROM lesson_attempts WHERE user_id = ? AND module_id = ?')
          .get(userId, moduleId) as { c: number };
        if (langCount.c >= 2) award('bilingual_math');
      }

      return unlocked;
    });

    const newBadges = tx();
    const updatedUser = db
      .prepare('SELECT id, name, email, role, grade, avatar, xp, streak_days, last_active_date, hearts FROM users WHERE id = ?')
      .get(userId);
    const badges = db.prepare('SELECT badge_code, earned_at FROM user_badges WHERE user_id = ?').all(userId);

    res.status(201).json({
      xpEarned,
      newBadges: newBadges.map((code) => ({ code, ...BADGE_CATALOG[code] })),
      user: { ...(updatedUser as Record<string, unknown>), badges }
    });
  });

  router.get('/summary', requireAuth, (req, res) => {
    const userId = req.user!.userId;
    const recentAttempts = db
      .prepare(
        `SELECT a.*, m.slug as module_slug, m.name as module_name, u.title as unit_title
         FROM lesson_attempts a
         JOIN olympiad_modules m ON m.id = a.module_id
         LEFT JOIN units u ON u.id = a.unit_id
         WHERE a.user_id = ?
         ORDER BY a.completed_at DESC
         LIMIT 20`
      )
      .all(userId);

    const badges = db
      .prepare('SELECT badge_code, earned_at FROM user_badges WHERE user_id = ? ORDER BY earned_at DESC')
      .all(userId) as Array<{ badge_code: string; earned_at: string }>;

    const totals = db
      .prepare(
        `SELECT COUNT(*) as total_sessions,
                COALESCE(SUM(xp_earned), 0) as total_xp_earned,
                COALESCE(AVG(CAST(score AS REAL) / NULLIF(max_score, 0)), 0) as avg_accuracy
         FROM lesson_attempts WHERE user_id = ?`
      )
      .get(userId);

    res.json({
      totals,
      recentAttempts,
      badges: badges.map((b) => ({ ...b, ...(BADGE_CATALOG[b.badge_code] || { title: b.badge_code, description: '', icon: 'award' }) })),
      badgeCatalog: BADGE_CATALOG
    });
  });

  router.get('/leaderboard', requireAuth, (req, res) => {
    const gradeFilter = req.query.grade && req.query.grade !== 'all' ? Number(req.query.grade) : null;

    const users = gradeFilter
      ? db
          .prepare(
            `SELECT id, name, grade, avatar, xp, streak_days,
              (SELECT COUNT(*) FROM user_badges b WHERE b.user_id = users.id) as badge_count
             FROM users WHERE role = 'student' AND grade = ?
             ORDER BY xp DESC, streak_days DESC LIMIT 30`
          )
          .all(gradeFilter)
      : db
          .prepare(
            `SELECT id, name, grade, avatar, xp, streak_days,
              (SELECT COUNT(*) FROM user_badges b WHERE b.user_id = users.id) as badge_count
             FROM users WHERE role = 'student'
             ORDER BY xp DESC, streak_days DESC LIMIT 30`
          )
          .all();

    const ranked = (users as Array<{ id: number; name: string; grade: number; avatar: string; xp: number; streak_days: number; badge_count: number }>).map(
      (u, idx) => ({
        rank: idx + 1,
        ...u,
        league: u.xp >= 900 ? 'Liga Olímpica' : u.xp >= 600 ? 'Liga Oro' : u.xp >= 300 ? 'Liga Plata' : 'Liga Bronce'
      })
    );

    res.json({ leaderboard: ranked, badgeCatalog: BADGE_CATALOG });
  });

  return router;
}

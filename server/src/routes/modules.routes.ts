import { Router } from 'express';
import type Database from 'better-sqlite3';
import { requireAuth } from '../middleware/auth.js';
import { localizeQuestion, type RawQuestionRow } from '../utils/localize.js';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createModulesRouter(db: Database.Database): Router {
  const router = Router();

  // List all olympiad modules (modular plugin registry)
  router.get('/', requireAuth, (_req, res) => {
    const rows = db
      .prepare(
        `SELECT m.*,
          (SELECT COUNT(*) FROM units u WHERE u.module_id = m.id) as unit_count,
          (SELECT COUNT(*) FROM questions q WHERE q.module_id = m.id) as question_count
         FROM olympiad_modules m
         ORDER BY CASE m.status WHEN 'active' THEN 0 WHEN 'coming_soon' THEN 1 ELSE 2 END, m.id ASC`
      )
      .all() as Array<Record<string, unknown>>;

    const modules = rows.map((row) => ({
      ...row,
      config: JSON.parse(String(row.config_json || '{}'))
    }));

    res.json({ modules });
  });

  // Get units for a specific module filtered by grade & track
  router.get('/:slug/units', requireAuth, (req, res) => {
    const { slug } = req.params;
    const grade = Number(req.query.grade) || 5;
    const track = String(req.query.track || 'general');

    const mod = db.prepare('SELECT * FROM olympiad_modules WHERE slug = ?').get(slug) as
      | { id: number; slug: string; name: string; status: string }
      | undefined;

    if (!mod) {
      res.status(404).json({ error: 'Módulo no encontrado' });
      return;
    }

    const units = db
      .prepare(
        `SELECT u.*,
          (SELECT COUNT(*) FROM questions q WHERE q.unit_id = u.id) as question_count,
          (SELECT COUNT(*) FROM lesson_attempts a WHERE a.unit_id = u.id AND a.user_id = ?) as attempts_count,
          (SELECT MAX(CAST(a.score AS REAL) / NULLIF(a.max_score, 0)) FROM lesson_attempts a WHERE a.unit_id = u.id AND a.user_id = ?) as best_ratio
         FROM units u
         WHERE u.module_id = ?
           AND u.min_grade <= ?
           AND u.max_grade >= ?
           AND (? = 'all' OR u.track = ?)
         ORDER BY u.order_index ASC, u.id ASC`
      )
      .all(req.user!.userId, req.user!.userId, mod.id, grade, grade, track, track);

    res.json({ module: mod, grade, track, units });
  });

  // Get localized questions for a specific unit
  router.get('/units/:unitId/questions', requireAuth, (req, res) => {
    const unitId = Number(req.params.unitId);
    const lang = req.query.lang === 'en' ? 'en' : 'es';

    const unit = db
      .prepare(
        `SELECT u.*, m.slug as module_slug, m.name as module_name
         FROM units u JOIN olympiad_modules m ON m.id = u.module_id
         WHERE u.id = ?`
      )
      .get(unitId);

    if (!unit) {
      res.status(404).json({ error: 'Unidad no encontrada' });
      return;
    }

    const rows = db
      .prepare('SELECT * FROM questions WHERE unit_id = ? ORDER BY points ASC, id ASC')
      .all(unitId) as RawQuestionRow[];

    const questions = rows.map((row) => localizeQuestion(row, lang));
    res.json({ unit, language: lang, questions });
  });

  // Generate a balanced bilingual Canguro Matemático / Math Kangaroo mock exam
  router.get('/math/mock-exam', requireAuth, (req, res) => {
    const grade = Math.min(8, Math.max(3, Number(req.query.grade) || 5));
    const lang = req.query.lang === 'en' ? 'en' : 'es';
    const rawExamSet = String(req.query.examSet || 'standard');
    const examSet: 'standard' | 'exam2' | 'exam3_hard' =
      rawExamSet === 'exam2' || rawExamSet === 'exam3_hard' ? rawExamSet : 'standard';
    const track = examSet === 'standard' ? 'general' : examSet;
    const length = examSet === 'standard' && req.query.length === 'official' ? 'official' : 'quick';

    const mathMod = db.prepare("SELECT * FROM olympiad_modules WHERE slug = 'math'").get() as
      | { id: number; slug: string; name: string }
      | undefined;

    if (!mathMod) {
      res.status(404).json({ error: 'Módulo de matemáticas no disponible' });
      return;
    }

    const category =
      grade <= 4
        ? { code: 'ecolier', labelEs: 'Ecolier (3°–4°)', labelEn: 'Ecolier (Grades 3–4)', officialCount: 24, officialMinutes: 75 }
        : grade <= 6
          ? { code: 'benjamin', labelEs: 'Benjamin (5°–6°)', labelEn: 'Benjamin (Grades 5–6)', officialCount: 27, officialMinutes: 75 }
          : { code: 'cadet', labelEs: 'Cadet (7°–8°)', labelEn: 'Cadet (Grades 7–8)', officialCount: 27, officialMinutes: 75 };

    const allGradeQuestions = db
      .prepare(
        `SELECT * FROM questions
         WHERE module_id = ? AND track = ? AND min_grade <= ? AND max_grade >= ? AND question_type = 'mcq'`
      )
      .all(mathMod.id, track, grade, grade) as RawQuestionRow[];

    const byPoints = {
      3: shuffle(allGradeQuestions.filter((q) => q.points === 3)),
      4: shuffle(allGradeQuestions.filter((q) => q.points === 4)),
      5: shuffle(allGradeQuestions.filter((q) => q.points === 5))
    };

    const counts =
      examSet === 'exam3_hard'
        ? { 3: 2, 4: 4, 5: 6 }
        : length === 'official'
          ? {
              3: Math.floor(category.officialCount / 3),
              4: Math.floor(category.officialCount / 3),
              5: Math.floor(category.officialCount / 3)
            }
          : { 3: 4, 4: 4, 5: 4 };

    const selected = [
      ...byPoints[3].slice(0, counts[3]),
      ...byPoints[4].slice(0, counts[4]),
      ...byPoints[5].slice(0, counts[5])
    ];

    const questions = selected.map((row) => localizeQuestion(row, lang));
    const maxScore = questions.reduce((sum, q) => sum + q.points, 0);
    const difficulty = examSet === 'exam3_hard' ? 'hard' : 'standard';
    const durationMinutes =
      examSet === 'exam3_hard' ? 35 : examSet === 'exam2' ? 30 : length === 'quick' ? 25 : category.officialMinutes;
    const title =
      examSet === 'exam3_hard'
        ? lang === 'en'
          ? `Math Olympiad Exam 3 (Advanced Challenge) — ${category.labelEn}`
          : `Prueba 3: Desafío Olímpico Avanzado — ${category.labelEs}`
        : examSet === 'exam2'
          ? lang === 'en'
            ? `Math Olympiad Exam 2 (Unseen Practice) — ${category.labelEn}`
            : `Prueba 2: Examen Olímpico Inédito — ${category.labelEs}`
          : lang === 'en'
            ? `Math Kangaroo Mock Exam — ${category.labelEn}`
            : `Simulacro Canguro Matemático — ${category.labelEs}`;

    res.json({
      exam: {
        moduleId: mathMod.id,
        title,
        category: category.code,
        examSet,
        difficulty,
        grade,
        language: lang,
        length,
        durationMinutes,
        maxScore,
        questionCount: questions.length
      },
      questions
    });
  });

  // Generate Spelling Bee Stage Contest (progressive difficulty)
  router.get('/spelling/contest', requireAuth, (req, res) => {
    const grade = Math.min(8, Math.max(3, Number(req.query.grade) || 5));
    const track = req.query.track === 'en' ? 'en' : 'es';
    const count = Math.min(16, Math.max(5, Number(req.query.count) || 10));

    const spellMod = db.prepare("SELECT * FROM olympiad_modules WHERE slug = 'spelling'").get() as
      | { id: number; slug: string }
      | undefined;

    if (!spellMod) {
      res.status(404).json({ error: 'Módulo de deletreo no disponible' });
      return;
    }

    const rows = db
      .prepare(
        `SELECT * FROM questions
         WHERE module_id = ? AND track = ? AND min_grade <= ? AND max_grade >= ?`
      )
      .all(spellMod.id, track, grade, grade) as RawQuestionRow[];

    const sorted = [
      ...shuffle(rows.filter((r) => r.points === 3)),
      ...shuffle(rows.filter((r) => r.points === 4)),
      ...shuffle(rows.filter((r) => r.points === 5))
    ].slice(0, count);

    const questions = sorted.map((row) => localizeQuestion(row, track));

    res.json({
      contest: {
        moduleId: spellMod.id,
        grade,
        track,
        tierName:
          track === 'en'
            ? grade <= 4
              ? 'One Bee'
              : grade <= 6
                ? 'Two Bee'
                : 'Three Bee'
            : grade <= 4
              ? 'Categoría Inicial'
              : grade <= 6
                ? 'Categoría Intermedia'
                : 'Categoría Olímpica',
        wordCount: questions.length
      },
      questions
    });
  });

  return router;
}

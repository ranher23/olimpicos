import { Router } from 'express';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { requireAuth, requireRole } from '../middleware/auth.js';

const createClassroomSchema = z.object({
  name: z.string().min(2).max(100),
  grade: z.number().int().min(3).max(8)
});

const createAssignmentSchema = z.object({
  classroomId: z.number().int().positive(),
  moduleId: z.number().int().positive(),
  unitId: z.number().int().positive().nullable().optional(),
  title: z.string().min(3).max(140),
  assignmentType: z.enum(['lesson', 'mock_exam', 'lab', 'contest']).default('lesson'),
  language: z.enum(['es', 'en']).default('es'),
  dueDate: z.string().optional()
});

const createQuestionSchema = z.object({
  moduleSlug: z.string().min(1),
  unitId: z.number().int().positive().nullable().optional(),
  track: z.enum(['general', 'es', 'en']).default('general'),
  minGrade: z.number().int().min(3).max(8),
  maxGrade: z.number().int().min(3).max(8),
  points: z.union([z.literal(3), z.literal(4), z.literal(5)]).default(3),
  topic: z.string().min(2).max(80),
  topicEn: z.string().max(80).optional(),
  questionType: z.enum(['mcq', 'spelling_audio']).default('mcq'),
  prompt: z.string().min(3),
  promptEn: z.string().optional(),
  options: z.array(z.string()).length(5).optional(),
  optionsEn: z.array(z.string()).length(5).optional(),
  answerKey: z.string().min(1),
  explanation: z.string().default(''),
  explanationEn: z.string().optional(),
  spellingData: z
    .object({
      word: z.string().min(2),
      definition: z.string().min(3),
      sentence: z.string().min(3),
      partOfSpeech: z.string().default('Sustantivo'),
      originOrRule: z.string().default(''),
      syllables: z.string().default('')
    })
    .optional()
});

function generateJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `OLIM-${suffix}`;
}

export function createTeacherRouter(db: Database.Database): Router {
  const router = Router();

  // ---- Student classroom endpoints (any authenticated user) ----
  router.get('/student/classrooms', requireAuth, (req, res) => {
    const userId = req.user!.userId;
    const classrooms = db
      .prepare(
        `SELECT c.*, u.name as teacher_name
         FROM classrooms c
         JOIN classroom_members cm ON cm.classroom_id = c.id
         JOIN users u ON u.id = c.teacher_id
         WHERE cm.student_id = ?
         ORDER BY cm.joined_at DESC`
      )
      .all(userId);

    const assignments = db
      .prepare(
        `SELECT a.*, c.name as classroom_name, m.slug as module_slug, m.name as module_name,
                u.title as unit_title,
                (SELECT COUNT(*) FROM lesson_attempts la
                 WHERE la.user_id = ? AND la.module_id = a.module_id
                   AND (a.unit_id IS NULL OR la.unit_id = a.unit_id)) as user_attempts
         FROM assignments a
         JOIN classrooms c ON c.id = a.classroom_id
         JOIN classroom_members cm ON cm.classroom_id = c.id
         JOIN olympiad_modules m ON m.id = a.module_id
         LEFT JOIN units u ON u.id = a.unit_id
         WHERE cm.student_id = ?
         ORDER BY a.created_at DESC`
      )
      .all(userId, userId);

    res.json({ classrooms, assignments });
  });

  router.post('/student/classrooms/join', requireAuth, (req, res) => {
    const code = String(req.body?.joinCode || '').trim().toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Ingresa un código de aula válido' });
      return;
    }

    const classroom = db.prepare('SELECT * FROM classrooms WHERE UPPER(join_code) = ?').get(code) as
      | { id: number; name: string }
      | undefined;

    if (!classroom) {
      res.status(404).json({ error: 'No encontramos ningún aula con ese código' });
      return;
    }

    db.prepare('INSERT OR IGNORE INTO classroom_members (classroom_id, student_id) VALUES (?, ?)').run(
      classroom.id,
      req.user!.userId
    );
    res.json({ message: `Te uniste a ${classroom.name}`, classroom });
  });

  // ---- Teacher & Admin endpoints ----
  router.get('/teacher/classrooms', requireAuth, requireRole('teacher', 'admin'), (req, res) => {
    const rows =
      req.user!.role === 'admin'
        ? db
            .prepare(
              `SELECT c.*, u.name as teacher_name,
                (SELECT COUNT(*) FROM classroom_members cm WHERE cm.classroom_id = c.id) as student_count,
                (SELECT COUNT(*) FROM assignments a WHERE a.classroom_id = c.id) as assignment_count
               FROM classrooms c JOIN users u ON u.id = c.teacher_id
               ORDER BY c.created_at DESC`
            )
            .all()
        : db
            .prepare(
              `SELECT c.*,
                (SELECT COUNT(*) FROM classroom_members cm WHERE cm.classroom_id = c.id) as student_count,
                (SELECT COUNT(*) FROM assignments a WHERE a.classroom_id = c.id) as assignment_count
               FROM classrooms c
               WHERE c.teacher_id = ?
               ORDER BY c.created_at DESC`
            )
            .all(req.user!.userId);

    res.json({ classrooms: rows });
  });

  router.post('/teacher/classrooms', requireAuth, requireRole('teacher', 'admin'), (req, res) => {
    const parsed = createClassroomSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Datos del aula inválidos', details: parsed.error.flatten() });
      return;
    }

    let joinCode = generateJoinCode();
    while (db.prepare('SELECT id FROM classrooms WHERE join_code = ?').get(joinCode)) {
      joinCode = generateJoinCode();
    }

    const info = db
      .prepare('INSERT INTO classrooms (teacher_id, name, grade, join_code) VALUES (?, ?, ?, ?)')
      .run(req.user!.userId, parsed.data.name.trim(), parsed.data.grade, joinCode);

    const classroom = db.prepare('SELECT * FROM classrooms WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ classroom });
  });

  router.get('/teacher/classrooms/:id/analytics', requireAuth, requireRole('teacher', 'admin'), (req, res) => {
    const classroomId = Number(req.params.id);
    const classroom = db.prepare('SELECT * FROM classrooms WHERE id = ?').get(classroomId) as
      | { id: number; teacher_id: number; name: string; grade: number; join_code: string }
      | undefined;

    if (!classroom) {
      res.status(404).json({ error: 'Aula no encontrada' });
      return;
    }
    if (req.user!.role === 'teacher' && classroom.teacher_id !== req.user!.userId) {
      res.status(403).json({ error: 'No tienes acceso a esta aula' });
      return;
    }

    const students = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.grade, u.avatar, u.xp, u.streak_days,
                (SELECT COUNT(*) FROM lesson_attempts a WHERE a.user_id = u.id) as sessions_completed,
                (SELECT COALESCE(ROUND(AVG(CAST(a.score AS REAL) * 100 / NULLIF(a.max_score, 0))), 0)
                 FROM lesson_attempts a WHERE a.user_id = u.id) as avg_accuracy_pct
         FROM classroom_members cm
         JOIN users u ON u.id = cm.student_id
         WHERE cm.classroom_id = ?
         ORDER BY u.xp DESC`
      )
      .all(classroomId);

    const assignments = db
      .prepare(
        `SELECT a.*, m.slug as module_slug, m.name as module_name, u.title as unit_title
         FROM assignments a
         JOIN olympiad_modules m ON m.id = a.module_id
         LEFT JOIN units u ON u.id = a.unit_id
         WHERE a.classroom_id = ?
         ORDER BY a.created_at DESC`
      )
      .all(classroomId);

    res.json({ classroom, students, assignments });
  });

  router.post('/teacher/assignments', requireAuth, requireRole('teacher', 'admin'), (req, res) => {
    const parsed = createAssignmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Datos de misión inválidos', details: parsed.error.flatten() });
      return;
    }

    const { classroomId, moduleId, unitId, title, assignmentType, language, dueDate } = parsed.data;
    const classroom = db.prepare('SELECT teacher_id FROM classrooms WHERE id = ?').get(classroomId) as
      | { teacher_id: number }
      | undefined;
    if (!classroom) {
      res.status(404).json({ error: 'Aula no encontrada' });
      return;
    }
    if (req.user!.role === 'teacher' && classroom.teacher_id !== req.user!.userId) {
      res.status(403).json({ error: 'No eres el docente de esta aula' });
      return;
    }

    const info = db
      .prepare(
        `INSERT INTO assignments (classroom_id, module_id, unit_id, title, assignment_type, language, due_date)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(classroomId, moduleId, unitId ?? null, title.trim(), assignmentType, language, dueDate || null);

    const assignment = db.prepare('SELECT * FROM assignments WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ assignment });
  });

  router.delete('/teacher/assignments/:id', requireAuth, requireRole('teacher', 'admin'), (req, res) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM assignments WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  router.get('/teacher/questions', requireAuth, requireRole('teacher', 'admin'), (req, res) => {
    const rows =
      req.user!.role === 'admin'
        ? db
            .prepare(
              `SELECT q.*, m.slug as module_slug, m.name as module_name
               FROM questions q JOIN olympiad_modules m ON m.id = q.module_id
               ORDER BY q.id DESC LIMIT 60`
            )
            .all()
        : db
            .prepare(
              `SELECT q.*, m.slug as module_slug, m.name as module_name
               FROM questions q JOIN olympiad_modules m ON m.id = q.module_id
               WHERE q.created_by = ?
               ORDER BY q.id DESC LIMIT 60`
            )
            .all(req.user!.userId);
    res.json({ questions: rows });
  });

  router.post('/teacher/questions', requireAuth, requireRole('teacher', 'admin'), (req, res) => {
    const parsed = createQuestionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Pregunta inválida', details: parsed.error.flatten() });
      return;
    }

    const data = parsed.data;
    const mod = db.prepare('SELECT id FROM olympiad_modules WHERE slug = ?').get(data.moduleSlug) as
      | { id: number }
      | undefined;
    if (!mod) {
      res.status(404).json({ error: 'Módulo no encontrado' });
      return;
    }

    let unitId = data.unitId ?? null;
    if (!unitId) {
      const matchingUnit = db
        .prepare(
          `SELECT id FROM units WHERE module_id = ? AND min_grade <= ? AND max_grade >= ?
           AND (? = 'general' OR track = ?) ORDER BY order_index ASC LIMIT 1`
        )
        .get(mod.id, data.minGrade, data.minGrade, data.track, data.track) as { id: number } | undefined;
      unitId = matchingUnit?.id ?? null;
    }

    const payload =
      data.questionType === 'spelling_audio' && data.spellingData
        ? {
            word: data.spellingData.word.trim(),
            language: data.track === 'en' ? 'en' : 'es',
            definition: data.spellingData.definition.trim(),
            sentence: data.spellingData.sentence.trim(),
            partOfSpeech: data.spellingData.partOfSpeech,
            originOrRule: data.spellingData.originOrRule,
            syllables: data.spellingData.syllables || data.spellingData.word.trim()
          }
        : { options: data.options ?? ['A', 'B', 'C', 'D', 'E'], diagram: null };

    const translations =
      data.promptEn && data.promptEn.trim()
        ? {
            en: {
              topic: data.topicEn?.trim() || data.topic,
              prompt: data.promptEn.trim(),
              options: data.optionsEn && data.optionsEn.length === 5 ? data.optionsEn : data.options,
              explanation: data.explanationEn?.trim() || data.explanation
            }
          }
        : {};

    const info = db
      .prepare(
        `INSERT INTO questions (module_id, unit_id, track, min_grade, max_grade, points, topic, question_type, prompt, payload_json, answer_key, explanation, translations_json, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        mod.id,
        unitId,
        data.track,
        data.minGrade,
        Math.max(data.minGrade, data.maxGrade),
        data.points,
        data.topic.trim(),
        data.questionType,
        data.prompt.trim(),
        JSON.stringify(payload),
        data.questionType === 'spelling_audio'
          ? (data.spellingData?.word || data.answerKey).trim().toLowerCase()
          : data.answerKey.trim().toUpperCase(),
        data.explanation.trim(),
        JSON.stringify(translations),
        req.user!.userId
      );

    const created = db.prepare('SELECT * FROM questions WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ question: created });
  });

  router.delete('/teacher/questions/:id', requireAuth, requireRole('teacher', 'admin'), (req, res) => {
    const id = Number(req.params.id);
    if (req.user!.role === 'teacher') {
      const q = db.prepare('SELECT created_by FROM questions WHERE id = ?').get(id) as { created_by: number | null } | undefined;
      if (!q || q.created_by !== req.user!.userId) {
        res.status(403).json({ error: 'Solo puedes eliminar preguntas que tú creaste' });
        return;
      }
    }
    db.prepare('DELETE FROM questions WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  return router;
}

import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { requireAuth, requireRole } from '../middleware/auth.js';

const updateUserSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  role: z.enum(['student', 'teacher', 'admin']).optional(),
  grade: z.number().int().min(3).max(8).optional()
});

const createUserSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['student', 'teacher', 'admin']),
  grade: z.number().int().min(3).max(8).default(5)
});

const createModuleSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9-]+$/),
  name: z.string().min(3).max(100),
  nameEn: z.string().max(100).optional(),
  description: z.string().min(5).max(300),
  descriptionEn: z.string().max(300).optional(),
  icon: z.string().default('trophy'),
  accentColor: z.string().default('#0EA5E9'),
  status: z.enum(['active', 'coming_soon', 'disabled']).default('coming_soon')
});

const updateModuleSchema = z.object({
  name: z.string().min(3).max(100).optional(),
  description: z.string().min(5).max(300).optional(),
  accentColor: z.string().optional(),
  status: z.enum(['active', 'coming_soon', 'disabled']).optional()
});

export function createAdminRouter(db: Database.Database): Router {
  const router = Router();
  router.use(requireAuth, requireRole('admin'));

  router.get('/overview', (_req, res) => {
    const usersByRole = db
      .prepare('SELECT role, COUNT(*) as count FROM users GROUP BY role')
      .all() as Array<{ role: string; count: number }>;
    const moduleCount = (db.prepare('SELECT COUNT(*) as c FROM olympiad_modules').get() as { c: number }).c;
    const activeModules = (db.prepare("SELECT COUNT(*) as c FROM olympiad_modules WHERE status = 'active'").get() as { c: number }).c;
    const questionCount = (db.prepare('SELECT COUNT(*) as c FROM questions').get() as { c: number }).c;
    const attemptCount = (db.prepare('SELECT COUNT(*) as c FROM lesson_attempts').get() as { c: number }).c;
    const classroomCount = (db.prepare('SELECT COUNT(*) as c FROM classrooms').get() as { c: number }).c;

    res.json({
      stats: {
        usersByRole,
        moduleCount,
        activeModules,
        questionCount,
        attemptCount,
        classroomCount
      }
    });
  });

  router.get('/users', (req, res) => {
    const search = String(req.query.q || '').trim().toLowerCase();
    const rows = search
      ? db
          .prepare(
            `SELECT id, name, email, role, grade, avatar, xp, streak_days, hearts, created_at
             FROM users
             WHERE LOWER(name) LIKE ? OR LOWER(email) LIKE ?
             ORDER BY created_at DESC`
          )
          .all(`%${search}%`, `%${search}%`)
      : db
          .prepare(
            `SELECT id, name, email, role, grade, avatar, xp, streak_days, hearts, created_at
             FROM users ORDER BY created_at DESC`
          )
          .all();

    res.json({ users: rows });
  });

  router.post('/users', (req, res) => {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Datos de usuario inválidos', details: parsed.error.flatten() });
      return;
    }

    const email = parsed.data.email.trim().toLowerCase();
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      res.status(409).json({ error: 'Este correo ya está registrado' });
      return;
    }

    const hash = bcrypt.hashSync(parsed.data.password, 8);
    const today = new Date().toISOString().slice(0, 10);
    const info = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, grade, avatar, xp, streak_days, last_active_date, hearts)
         VALUES (?, ?, ?, ?, ?, 'owl', 0, 1, ?, 5)`
      )
      .run(parsed.data.name.trim(), email, hash, parsed.data.role, parsed.data.grade, today);

    const user = db
      .prepare('SELECT id, name, email, role, grade, avatar, xp, streak_days, hearts, created_at FROM users WHERE id = ?')
      .get(info.lastInsertRowid);
    res.status(201).json({ user });
  });

  router.patch('/users/:id', (req, res) => {
    const userId = Number(req.params.id);
    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Datos inválidos', details: parsed.error.flatten() });
      return;
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    if (parsed.data.name !== undefined) {
      fields.push('name = ?');
      values.push(parsed.data.name.trim());
    }
    if (parsed.data.role !== undefined) {
      fields.push('role = ?');
      values.push(parsed.data.role);
    }
    if (parsed.data.grade !== undefined) {
      fields.push('grade = ?');
      values.push(parsed.data.grade);
    }

    if (fields.length > 0) {
      values.push(userId);
      db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    }

    const user = db
      .prepare('SELECT id, name, email, role, grade, avatar, xp, streak_days, hearts, created_at FROM users WHERE id = ?')
      .get(userId);
    res.json({ user });
  });

  router.delete('/users/:id', (req, res) => {
    const userId = Number(req.params.id);
    if (userId === req.user!.userId) {
      res.status(400).json({ error: 'No puedes eliminar tu propia cuenta de administrador' });
      return;
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    res.json({ ok: true });
  });

  router.get('/modules', (_req, res) => {
    const modules = db
      .prepare(
        `SELECT m.*,
          (SELECT COUNT(*) FROM units u WHERE u.module_id = m.id) as unit_count,
          (SELECT COUNT(*) FROM questions q WHERE q.module_id = m.id) as question_count
         FROM olympiad_modules m ORDER BY m.id ASC`
      )
      .all();
    res.json({ modules });
  });

  router.post('/modules', (req, res) => {
    const parsed = createModuleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Datos de módulo inválidos', details: parsed.error.flatten() });
      return;
    }

    const d = parsed.data;
    if (db.prepare('SELECT id FROM olympiad_modules WHERE slug = ?').get(d.slug)) {
      res.status(409).json({ error: 'Ya existe un módulo con ese identificador (slug)' });
      return;
    }

    const info = db
      .prepare(
        `INSERT INTO olympiad_modules (slug, name, name_en, description, description_en, icon, accent_color, status, config_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        d.slug,
        d.name.trim(),
        (d.nameEn || d.name).trim(),
        d.description.trim(),
        (d.descriptionEn || d.description).trim(),
        d.icon,
        d.accentColor,
        d.status,
        JSON.stringify({ languages: ['es', 'en'], grades: [3, 4, 5, 6, 7, 8] })
      );

    // Automatically create a starter unit so questions can be attached immediately
    db.prepare(
      `INSERT INTO units (module_id, track, min_grade, max_grade, order_index, title, title_en, subtitle, subtitle_en, unit_type)
       VALUES (?, 'general', 3, 8, 1, 'Unidad 1: Fundamentos', 'Unit 1: Fundamentals', 'Entrenamiento inicial', 'Starter training', 'lesson')`
    ).run(info.lastInsertRowid);

    const mod = db.prepare('SELECT * FROM olympiad_modules WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ module: mod });
  });

  router.patch('/modules/:id', (req, res) => {
    const moduleId = Number(req.params.id);
    const parsed = updateModuleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Datos inválidos', details: parsed.error.flatten() });
      return;
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    if (parsed.data.name !== undefined) {
      fields.push('name = ?');
      values.push(parsed.data.name.trim());
    }
    if (parsed.data.description !== undefined) {
      fields.push('description = ?');
      values.push(parsed.data.description.trim());
    }
    if (parsed.data.accentColor !== undefined) {
      fields.push('accent_color = ?');
      values.push(parsed.data.accentColor);
    }
    if (parsed.data.status !== undefined) {
      fields.push('status = ?');
      values.push(parsed.data.status);
    }

    if (fields.length > 0) {
      values.push(moduleId);
      db.prepare(`UPDATE olympiad_modules SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    }

    const mod = db.prepare('SELECT * FROM olympiad_modules WHERE id = ?').get(moduleId);
    res.json({ module: mod });
  });

  router.get('/questions', (req, res) => {
    const moduleSlug = String(req.query.module || 'all');
    const grade = req.query.grade && req.query.grade !== 'all' ? Number(req.query.grade) : null;

    let query = `
      SELECT q.*, m.slug as module_slug, m.name as module_name
      FROM questions q
      JOIN olympiad_modules m ON m.id = q.module_id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    if (moduleSlug !== 'all') {
      query += ' AND m.slug = ?';
      params.push(moduleSlug);
    }
    if (grade !== null) {
      query += ' AND q.min_grade <= ? AND q.max_grade >= ?';
      params.push(grade, grade);
    }
    query += ' ORDER BY q.id DESC LIMIT 120';

    const questions = db.prepare(query).all(...params);
    res.json({ questions });
  });

  router.delete('/questions/:id', (req, res) => {
    db.prepare('DELETE FROM questions WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return router;
}

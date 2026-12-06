import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { requireAuth, signToken } from '../middleware/auth.js';

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.enum(['student', 'teacher']).default('student'),
  grade: z.number().int().min(3).max(8).default(5),
  avatar: z.string().min(2).max(30).default('owl')
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

const profileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  grade: z.number().int().min(3).max(8).optional(),
  avatar: z.string().min(2).max(30).optional()
});

export function createAuthRouter(db: Database.Database): Router {
  const router = Router();

  function getSafeUser(userId: number) {
    const user = db
      .prepare(
        `SELECT id, name, email, role, grade, avatar, xp, streak_days, last_active_date, hearts, created_at
         FROM users WHERE id = ?`
      )
      .get(userId) as Record<string, unknown> | undefined;
    if (!user) return null;
    const badges = db
      .prepare('SELECT badge_code, earned_at FROM user_badges WHERE user_id = ? ORDER BY earned_at DESC')
      .all(userId);
    return { ...user, badges };
  }

  router.post('/register', (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Datos de registro inválidos', details: parsed.error.flatten() });
      return;
    }

    const { name, email, password, role, grade, avatar } = parsed.data;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'Ya existe una cuenta registrada con este correo' });
      return;
    }

    const passwordHash = bcrypt.hashSync(password, 8);
    const today = new Date().toISOString().slice(0, 10);

    const result = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, grade, avatar, xp, streak_days, last_active_date, hearts)
         VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?, 5)`
      )
      .run(name.trim(), normalizedEmail, passwordHash, role, grade, avatar, today);

    const userId = result.lastInsertRowid as number;
    const token = signToken({ userId, email: normalizedEmail, role });
    res.status(201).json({ token, user: getSafeUser(userId) });
  });

  router.post('/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Correo y contraseña requeridos' });
      return;
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const row = db
      .prepare('SELECT id, email, role, password_hash FROM users WHERE email = ?')
      .get(normalizedEmail) as
      | { id: number; email: string; role: 'student' | 'teacher' | 'admin'; password_hash: string }
      | undefined;

    if (!row || !bcrypt.compareSync(parsed.data.password, row.password_hash)) {
      res.status(401).json({ error: 'Credenciales incorrectas' });
      return;
    }

    const token = signToken({ userId: row.id, email: row.email, role: row.role });
    res.json({ token, user: getSafeUser(row.id) });
  });

  router.get('/me', requireAuth, (req, res) => {
    const user = getSafeUser(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: 'Usuario no encontrado' });
      return;
    }
    res.json({ user });
  });

  router.patch('/profile', requireAuth, (req, res) => {
    const parsed = profileSchema.safeParse(req.body);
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
    if (parsed.data.grade !== undefined) {
      fields.push('grade = ?');
      values.push(parsed.data.grade);
    }
    if (parsed.data.avatar !== undefined) {
      fields.push('avatar = ?');
      values.push(parsed.data.avatar);
    }

    if (fields.length > 0) {
      values.push(req.user!.userId);
      db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    }

    res.json({ user: getSafeUser(req.user!.userId) });
  });

  router.post('/refill-hearts', requireAuth, (req, res) => {
    db.prepare('UPDATE users SET hearts = 5 WHERE id = ?').run(req.user!.userId);
    res.json({ user: getSafeUser(req.user!.userId) });
  });

  return router;
}

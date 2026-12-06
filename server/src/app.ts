import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import type Database from 'better-sqlite3';
import { createAuthRouter } from './routes/auth.routes.js';
import { createModulesRouter } from './routes/modules.routes.js';
import { createProgressRouter } from './routes/progress.routes.js';
import { createTeacherRouter } from './routes/teacher.routes.js';
import { createAdminRouter } from './routes/admin.routes.js';

export function createApp(db: Database.Database) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', app: 'Olímpicos API', version: '1.0.0' });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/modules', createModulesRouter(db));
  app.use('/api/progress', createProgressRouter(db));
  app.use('/api', createTeacherRouter(db));
  app.use('/api/admin', createAdminRouter(db));

  // In production / single-service cloud deployment, serve the built Vite React frontend
  const candidates = [
    path.resolve(process.cwd(), 'client', 'dist'),
    path.resolve(process.cwd(), '..', 'client', 'dist')
  ];
  const staticDir = candidates.find((dir) => fs.existsSync(path.join(dir, 'index.html')));

  if (staticDir) {
    app.use(express.static(staticDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  return app;
}

import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { initSchema } from './schema.js';

export function createDatabase(dbPath?: string): Database.Database {
  const resolvedPath =
    dbPath ||
    process.env.OLIMPICOS_DB_PATH ||
    path.resolve(process.cwd(), 'data', 'olimpicos.db');

  if (resolvedPath !== ':memory:') {
    const dir = path.dirname(resolvedPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new Database(resolvedPath);
  initSchema(db);
  return db;
}

import type Database from 'better-sqlite3';

export function initSchema(db: Database.Database): void {
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'teacher', 'admin')) DEFAULT 'student',
      grade INTEGER NOT NULL CHECK(grade >= 3 AND grade <= 8) DEFAULT 5,
      avatar TEXT NOT NULL DEFAULT 'owl',
      xp INTEGER NOT NULL DEFAULT 0,
      streak_days INTEGER NOT NULL DEFAULT 1,
      last_active_date TEXT,
      hearts INTEGER NOT NULL DEFAULT 5,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS olympiad_modules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      name_en TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      description_en TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT 'trophy',
      accent_color TEXT NOT NULL DEFAULT '#22C55E',
      status TEXT NOT NULL CHECK(status IN ('active', 'coming_soon', 'disabled')) DEFAULT 'active',
      config_json TEXT NOT NULL DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module_id INTEGER NOT NULL,
      track TEXT NOT NULL DEFAULT 'general',
      min_grade INTEGER NOT NULL DEFAULT 3,
      max_grade INTEGER NOT NULL DEFAULT 8,
      order_index INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      title_en TEXT NOT NULL DEFAULT '',
      subtitle TEXT NOT NULL DEFAULT '',
      subtitle_en TEXT NOT NULL DEFAULT '',
      unit_type TEXT NOT NULL CHECK(unit_type IN ('lesson', 'interactive_lab', 'mock_exam')) DEFAULT 'lesson',
      FOREIGN KEY (module_id) REFERENCES olympiad_modules(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module_id INTEGER NOT NULL,
      unit_id INTEGER,
      track TEXT NOT NULL DEFAULT 'general',
      min_grade INTEGER NOT NULL DEFAULT 3,
      max_grade INTEGER NOT NULL DEFAULT 8,
      points INTEGER NOT NULL DEFAULT 3,
      topic TEXT NOT NULL DEFAULT 'General',
      question_type TEXT NOT NULL CHECK(question_type IN ('mcq', 'fraction_lab', 'spelling_audio', 'orthography_rule')) DEFAULT 'mcq',
      prompt TEXT NOT NULL,
      payload_json TEXT NOT NULL DEFAULT '{}',
      answer_key TEXT NOT NULL,
      explanation TEXT NOT NULL DEFAULT '',
      translations_json TEXT NOT NULL DEFAULT '{}',
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (module_id) REFERENCES olympiad_modules(id) ON DELETE CASCADE,
      FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS lesson_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      module_id INTEGER NOT NULL,
      unit_id INTEGER,
      mode TEXT NOT NULL CHECK(mode IN ('practice', 'mock_exam', 'lab', 'contest')) DEFAULT 'practice',
      language TEXT NOT NULL CHECK(language IN ('es', 'en')) DEFAULT 'es',
      score INTEGER NOT NULL DEFAULT 0,
      max_score INTEGER NOT NULL DEFAULT 0,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      details_json TEXT NOT NULL DEFAULT '{}',
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (module_id) REFERENCES olympiad_modules(id) ON DELETE CASCADE,
      FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS classrooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      grade INTEGER NOT NULL DEFAULT 5,
      join_code TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS classroom_members (
      classroom_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      joined_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (classroom_id, student_id),
      FOREIGN KEY (classroom_id) REFERENCES classrooms(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      classroom_id INTEGER NOT NULL,
      module_id INTEGER NOT NULL,
      unit_id INTEGER,
      title TEXT NOT NULL,
      assignment_type TEXT NOT NULL CHECK(assignment_type IN ('lesson', 'mock_exam', 'lab', 'contest')) DEFAULT 'lesson',
      language TEXT NOT NULL CHECK(language IN ('es', 'en')) DEFAULT 'es',
      due_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (classroom_id) REFERENCES classrooms(id) ON DELETE CASCADE,
      FOREIGN KEY (module_id) REFERENCES olympiad_modules(id) ON DELETE CASCADE,
      FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS user_badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      badge_code TEXT NOT NULL,
      earned_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, badge_code),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_questions_module_grade ON questions(module_id, min_grade, max_grade);
    CREATE INDEX IF NOT EXISTS idx_attempts_user ON lesson_attempts(user_id, completed_at);
    CREATE INDEX IF NOT EXISTS idx_units_module ON units(module_id, min_grade, max_grade);
  `);
}

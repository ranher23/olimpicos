import type Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { createDatabase } from './database.js';
import { MATH_QUESTIONS, MATH_UNITS } from './seedMathData.js';
import { MATH_EXAM_QUESTIONS } from './seedMathExams.js';
import { SPELLING_UNITS, SPELLING_WORDS } from './seedSpellingData.js';

function syncMissingMathUnits(db: Database.Database): void {
  const mathMod = db.prepare("SELECT id FROM olympiad_modules WHERE slug = 'math'").get() as { id: number } | undefined;
  const admin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get() as { id: number } | undefined;
  if (!mathMod) return;

  const findUnit = db.prepare('SELECT id FROM units WHERE module_id = ? AND title = ? AND min_grade = ? AND max_grade = ?');
  const findQuestion = db.prepare('SELECT id FROM questions WHERE unit_id = ? AND prompt = ?');
  const insertUnit = db.prepare(`
    INSERT INTO units (module_id, track, min_grade, max_grade, order_index, title, title_en, subtitle, subtitle_en, unit_type)
    VALUES (?, 'general', ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertQuestion = db.prepare(`
    INSERT INTO questions (module_id, unit_id, track, min_grade, max_grade, points, topic, question_type, prompt, payload_json, answer_key, explanation, translations_json, created_by)
    VALUES (?, ?, 'general', ?, ?, ?, ?, 'mcq', ?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    for (const u of MATH_UNITS) {
      const existing = findUnit.get(mathMod.id, u.titleEs, u.minGrade, u.maxGrade) as { id: number } | undefined;
      const unitId = existing
        ? existing.id
        : (insertUnit.run(
            mathMod.id,
            u.minGrade,
            u.maxGrade,
            u.orderIndex,
            u.titleEs,
            u.titleEn,
            u.subtitleEs,
            u.subtitleEn,
            u.unitType
          ).lastInsertRowid as number);

      for (const q of MATH_QUESTIONS.filter((item) => item.unitKey === u.key)) {
        const existingQ = findQuestion.get(unitId, q.promptEs) as { id: number } | undefined;
        if (existingQ) continue;
        insertQuestion.run(
          mathMod.id,
          unitId,
          q.minGrade,
          q.maxGrade,
          q.points,
          q.topicEs,
          q.promptEs,
          JSON.stringify({ options: q.optionsEs, diagram: q.diagram ?? null }),
          q.answerKey,
          q.explanationEs,
          JSON.stringify({
            en: { topic: q.topicEn, prompt: q.promptEn, options: q.optionsEn, explanation: q.explanationEn }
          }),
          admin?.id ?? null
        );
      }
    }
  });
  tx();
}

function syncMissingExamQuestions(db: Database.Database): void {
  const mathMod = db.prepare("SELECT id FROM olympiad_modules WHERE slug = 'math'").get() as { id: number } | undefined;
  const admin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get() as { id: number } | undefined;
  if (!mathMod) return;

  const findExamQuestion = db.prepare('SELECT id FROM questions WHERE module_id = ? AND track = ? AND prompt = ?');
  const insertExamQuestion = db.prepare(`
    INSERT INTO questions (module_id, unit_id, track, min_grade, max_grade, points, topic, question_type, prompt, payload_json, answer_key, explanation, translations_json, created_by)
    VALUES (?, NULL, ?, ?, ?, ?, ?, 'mcq', ?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    for (const q of MATH_EXAM_QUESTIONS) {
      const existing = findExamQuestion.get(mathMod.id, q.examSet, q.promptEs) as { id: number } | undefined;
      if (existing) continue;

      insertExamQuestion.run(
        mathMod.id,
        q.examSet,
        q.minGrade,
        q.maxGrade,
        q.points,
        q.topicEs,
        q.promptEs,
        JSON.stringify({ options: q.optionsEs, diagram: q.diagram ?? null }),
        q.answerKey,
        q.explanationEs,
        JSON.stringify({
          en: { topic: q.topicEn, prompt: q.promptEn, options: q.optionsEn, explanation: q.explanationEn }
        }),
        admin?.id ?? null
      );
    }
  });
  tx();
}

export function seedDatabase(db: Database.Database): void {
  const existingModules = db.prepare('SELECT COUNT(*) as count FROM olympiad_modules').get() as { count: number };
  if (existingModules.count > 0) {
    syncMissingMathUnits(db);
    syncMissingExamQuestions(db);
    return;
  }

  const runSeed = db.transaction(() => {
    // 1. Seed Olympiad Modules (Modular Plugin Registry)
    const insertModule = db.prepare(`
      INSERT INTO olympiad_modules (slug, name, name_en, description, description_en, icon, accent_color, status, config_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const mathModId = insertModule.run(
      'math',
      'Olimpiada de Matemáticas',
      'Math Olympiad',
      'Entrena para Canguro Matemático y Math Kangaroo (ES/EN) con ruta gamificada, simulacros por grado y Laboratorio Interactivo de Fracciones.',
      'Train for Math Kangaroo / Canguro Matemático (ES/EN) with a gamified path, grade mock exams, and an Interactive Fraction Lab.',
      'calculator',
      '#22C55E',
      'active',
      JSON.stringify({
        languages: ['es', 'en'],
        supportsMockExam: true,
        supportsInteractiveLab: true,
        grades: [3, 4, 5, 6, 7, 8],
        examFormat: 'Canguro Matemático / Math Kangaroo'
      })
    ).lastInsertRowid as number;

    const spellingModId = insertModule.run(
      'spelling',
      'Olimpiada de Deletreo & Spelling Bee',
      'Spelling Bee Olympiad',
      'Domina el deletreo de competición en Español (RAE) e Inglés (estilo Scripps One/Two/Three Bee) con pronunciación por voz y reglas ortográficas.',
      'Master competitive spelling in Spanish (RAE) and English (Scripps One/Two/Three Bee) with audio pronunciation and orthography rules.',
      'sparkles',
      '#F59E0B',
      'active',
      JSON.stringify({
        languages: ['es', 'en'],
        supportsContestMode: true,
        grades: [3, 4, 5, 6, 7, 8],
        examFormat: 'Scripps Spelling Bee & Concurso RAE'
      })
    ).lastInsertRowid as number;

    insertModule.run(
      'chemistry',
      'Olimpiada de Química',
      'Chemistry Olympiad',
      'Tabla periódica interactiva, balanceo de ecuaciones, estequiometría y experimentos virtuales para jóvenes científicos.',
      'Interactive periodic table, equation balancing, stoichiometry, and virtual experiments for young scientists.',
      'flask',
      '#0EA5E9',
      'coming_soon',
      JSON.stringify({ languages: ['es', 'en'], grades: [5, 6, 7, 8] })
    );

    insertModule.run(
      'robotics',
      'Olimpiada de Robótica y Lógica',
      'Robotics & Logic Olympiad',
      'Algoritmos visuales, sensores, circuitos básicos y retos de pensamiento computacional estilo Bebras y WRO.',
      'Visual algorithms, sensors, basic circuits, and computational thinking challenges inspired by Bebras and WRO.',
      'bot',
      '#EC4899',
      'coming_soon',
      JSON.stringify({ languages: ['es', 'en'], grades: [3, 4, 5, 6, 7, 8] })
    );

    // 2. Seed Users (Admin, Teacher, 3 Students across grades)
    const passwordHash = bcrypt.hashSync('olimpicos123', 8);
    const today = new Date().toISOString().slice(0, 10);

    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, grade, avatar, xp, streak_days, last_active_date, hearts)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const adminId = insertUser.run('Admin Olímpicos', 'admin@olimpicos.edu', passwordHash, 'admin', 8, 'trophy', 1200, 14, today, 5).lastInsertRowid as number;
    const teacherId = insertUser.run('Prof. Carmen Ríos', 'profe@olimpicos.edu', passwordHash, 'teacher', 6, 'compass', 650, 9, today, 5).lastInsertRowid as number;
    const sofiaId = insertUser.run('Sofía Morales', 'sofia@olimpicos.edu', passwordHash, 'student', 4, 'owl', 540, 7, today, 5).lastInsertRowid as number;
    const mateoId = insertUser.run('Mateo Castillo', 'mateo@olimpicos.edu', passwordHash, 'student', 6, 'fox', 790, 11, today, 5).lastInsertRowid as number;
    const valId = insertUser.run('Valentina Cruz', 'valentina@olimpicos.edu', passwordHash, 'student', 8, 'panda', 960, 15, today, 5).lastInsertRowid as number;

    // 3. Seed Math Units & 81 Bilingual Math Questions
    const insertUnit = db.prepare(`
      INSERT INTO units (module_id, track, min_grade, max_grade, order_index, title, title_en, subtitle, subtitle_en, unit_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const mathUnitIds = new Map<string, number>();
    for (const u of MATH_UNITS) {
      const id = insertUnit.run(
        mathModId,
        'general',
        u.minGrade,
        u.maxGrade,
        u.orderIndex,
        u.titleEs,
        u.titleEn,
        u.subtitleEs,
        u.subtitleEn,
        u.unitType
      ).lastInsertRowid as number;
      mathUnitIds.set(u.key, id);
    }

    const insertQuestion = db.prepare(`
      INSERT INTO questions (module_id, unit_id, track, min_grade, max_grade, points, topic, question_type, prompt, payload_json, answer_key, explanation, translations_json, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const q of MATH_QUESTIONS) {
      const unitId = mathUnitIds.get(q.unitKey) ?? null;
      const payload = {
        options: q.optionsEs,
        diagram: q.diagram ?? null
      };
      const translations = {
        en: {
          topic: q.topicEn,
          prompt: q.promptEn,
          options: q.optionsEn,
          explanation: q.explanationEn
        }
      };

      insertQuestion.run(
        mathModId,
        unitId,
        'general',
        q.minGrade,
        q.maxGrade,
        q.points,
        q.topicEs,
        'mcq',
        q.promptEs,
        JSON.stringify(payload),
        q.answerKey,
        q.explanationEs,
        JSON.stringify(translations),
        adminId
      );
    }

    // 4. Seed Spelling Units & 96 Bilingual Words
    const spellingUnitIds = new Map<string, number>();
    for (const u of SPELLING_UNITS) {
      const id = insertUnit.run(
        spellingModId,
        u.track,
        u.minGrade,
        u.maxGrade,
        u.orderIndex,
        u.titleEs,
        u.titleEn,
        u.subtitleEs,
        u.subtitleEn,
        u.unitType
      ).lastInsertRowid as number;
      spellingUnitIds.set(u.key, id);
    }

    for (const w of SPELLING_WORDS) {
      const unitId = spellingUnitIds.get(w.unitKey) ?? null;
      const payload = {
        word: w.word,
        language: w.track,
        definition: w.definition,
        sentence: w.sentence,
        partOfSpeech: w.partOfSpeech,
        originOrRule: w.originOrRule,
        syllables: w.syllables
      };
      const prompt =
        w.track === 'es'
          ? `Escucha la palabra y deletreala correctamente (${w.partOfSpeech}).`
          : `Listen carefully and spell the word correctly (${w.partOfSpeech}).`;

      insertQuestion.run(
        spellingModId,
        unitId,
        w.track,
        w.minGrade,
        w.maxGrade,
        w.points,
        w.topic,
        'spelling_audio',
        prompt,
        JSON.stringify(payload),
        w.word.toLowerCase(),
        w.originOrRule,
        JSON.stringify({}),
        adminId
      );
    }

    // 5. Seed Demo Classroom, Members & Assignments
    const insertClassroom = db.prepare(`
      INSERT INTO classrooms (teacher_id, name, grade, join_code)
      VALUES (?, ?, ?, ?)
    `);
    const clubId = insertClassroom.run(teacherId, 'Club Olímpico Primaria 5°–6°', 6, 'OLIM-2026').lastInsertRowid as number;

    const insertMember = db.prepare(`
      INSERT INTO classroom_members (classroom_id, student_id)
      VALUES (?, ?)
    `);
    insertMember.run(clubId, sofiaId);
    insertMember.run(clubId, mateoId);
    insertMember.run(clubId, valId);

    const insertAssignment = db.prepare(`
      INSERT INTO assignments (classroom_id, module_id, unit_id, title, assignment_type, language, due_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertAssignment.run(
      clubId,
      mathModId,
      mathUnitIds.get('benjamin-frac') ?? null,
      'Práctica guiada: Laboratorio de Fracciones',
      'lab',
      'es',
      '2026-12-05'
    );
    insertAssignment.run(
      clubId,
      mathModId,
      null,
      'Simulacro Math Kangaroo (English)',
      'mock_exam',
      'en',
      '2026-12-10'
    );
    insertAssignment.run(
      clubId,
      spellingModId,
      spellingUnitIds.get('spell-en-56-1') ?? null,
      'Entrenamiento Two Bee — Regional Qualifier',
      'lesson',
      'en',
      '2026-12-12'
    );

    // 6. Seed Sample Completed Attempts & Badges
    const insertAttempt = db.prepare(`
      INSERT INTO lesson_attempts (user_id, module_id, unit_id, mode, language, score, max_score, xp_earned, duration_sec, details_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertAttempt.run(sofiaId, mathModId, mathUnitIds.get('ecolier-arith') ?? null, 'practice', 'es', 5, 6, 85, 210, '{}');
    insertAttempt.run(mateoId, mathModId, mathUnitIds.get('benjamin-arith') ?? null, 'practice', 'es', 6, 6, 110, 195, '{}');
    insertAttempt.run(mateoId, mathModId, null, 'mock_exam', 'en', 39, 48, 160, 840, JSON.stringify({ examMode: 'quick' }));
    insertAttempt.run(valId, spellingModId, spellingUnitIds.get('spell-en-78-1') ?? null, 'practice', 'en', 8, 8, 130, 240, '{}');

    const insertBadge = db.prepare(`INSERT OR IGNORE INTO user_badges (user_id, badge_code) VALUES (?, ?)`);
    insertBadge.run(sofiaId, 'first_lesson');
    insertBadge.run(sofiaId, 'streak_7');
    insertBadge.run(mateoId, 'first_lesson');
    insertBadge.run(mateoId, 'mock_finisher');
    insertBadge.run(mateoId, 'bilingual_math');
    insertBadge.run(valId, 'first_lesson');
    insertBadge.run(valId, 'spelling_champ');
    insertBadge.run(valId, 'streak_7');
  });

  runSeed();
  syncMissingExamQuestions(db);
}

// Allow running directly via `npm run seed`
const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.ts');
if (isDirectRun) {
  const db = createDatabase();
  seedDatabase(db);
  const stats = {
    modules: (db.prepare('SELECT COUNT(*) as c FROM olympiad_modules').get() as { c: number }).c,
    units: (db.prepare('SELECT COUNT(*) as c FROM units').get() as { c: number }).c,
    questions: (db.prepare('SELECT COUNT(*) as c FROM questions').get() as { c: number }).c,
    users: (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c
  };
  console.log('Olímpicos database seeded:', stats);
  db.close();
}

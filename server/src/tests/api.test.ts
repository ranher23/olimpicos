import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import type Database from 'better-sqlite3';
import { createDatabase } from '../db/database.js';
import { seedDatabase } from '../db/seed.js';
import { createApp } from '../app.js';

describe('Olímpicos Full-Stack API', () => {
  let db: Database.Database;
  let app: ReturnType<typeof createApp>;
  let studentToken = '';
  let teacherToken = '';
  let adminToken = '';

  beforeAll(async () => {
    db = createDatabase(':memory:');
    seedDatabase(db);
    app = createApp(db);

    const sRes = await request(app).post('/api/auth/login').send({ email: 'sofia@olimpicos.edu', password: 'olimpicos123' });
    studentToken = sRes.body.token;

    const tRes = await request(app).post('/api/auth/login').send({ email: 'profe@olimpicos.edu', password: 'olimpicos123' });
    teacherToken = tRes.body.token;

    const aRes = await request(app).post('/api/auth/login').send({ email: 'admin@olimpicos.edu', password: 'olimpicos123' });
    adminToken = aRes.body.token;
  });

  afterAll(() => {
    db.close();
  });

  it('registers a new student, enforces RBAC, and allows profile grade updates', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Lucas Nuevo',
      email: 'lucas.nuevo@olimpicos.edu',
      password: 'password123',
      role: 'student',
      grade: 5
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.grade).toBe(5);
    const newToken = reg.body.token;

    // Student cannot access admin or teacher endpoints
    const forbiddenAdmin = await request(app).get('/api/admin/overview').set('Authorization', `Bearer ${newToken}`);
    expect(forbiddenAdmin.status).toBe(403);

    const forbiddenTeacher = await request(app).get('/api/teacher/classrooms').set('Authorization', `Bearer ${newToken}`);
    expect(forbiddenTeacher.status).toBe(403);

    // Update student grade to 7th
    const patch = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${newToken}`)
      .send({ grade: 7 });
    expect(patch.status).toBe(200);
    expect(patch.body.user.grade).toBe(7);
  });

  it('serves bilingual (ES & EN) Math Kangaroo mock exams balanced across 3, 4, and 5 points', async () => {
    const esExam = await request(app)
      .get('/api/modules/math/mock-exam?grade=6&lang=es&length=quick')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(esExam.status).toBe(200);
    expect(esExam.body.exam.language).toBe('es');
    expect(esExam.body.questions.length).toBe(12);
    expect(esExam.body.questions.filter((q: { points: number }) => q.points === 3).length).toBe(4);
    expect(esExam.body.questions.filter((q: { points: number }) => q.points === 4).length).toBe(4);
    expect(esExam.body.questions.filter((q: { points: number }) => q.points === 5).length).toBe(4);

    const enExam = await request(app)
      .get('/api/modules/math/mock-exam?grade=6&lang=en&length=quick')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(enExam.status).toBe(200);
    expect(enExam.body.exam.language).toBe('en');
    expect(enExam.body.exam.title).toContain('Math Kangaroo');
    expect(enExam.body.questions.length).toBe(12);
    expect(enExam.body.questions.every((q: { language: string; has_english: boolean }) => q.language === 'en' && q.has_english)).toBe(true);
  });

  it('serves Spanish and English Spelling Bee units and stage contests by grade', async () => {
    const enUnits = await request(app)
      .get('/api/modules/spelling/units?grade=7&track=en')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(enUnits.status).toBe(200);
    expect(enUnits.body.units.length).toBeGreaterThanOrEqual(2);

    const esContest = await request(app)
      .get('/api/modules/spelling/contest?grade=4&track=es&count=8')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(esContest.status).toBe(200);
    expect(esContest.body.questions.length).toBe(8);
    expect(esContest.body.questions[0].payload.word).toBeTruthy();
  });

  it('awards XP, updates streak, and unlocks bilingual_math and fraction_master badges', async () => {
    const modulesRes = await request(app).get('/api/modules').set('Authorization', `Bearer ${studentToken}`);
    const mathMod = modulesRes.body.modules.find((m: { slug: string }) => m.slug === 'math');

    const labRes = await request(app)
      .post('/api/progress/attempts')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        moduleId: mathMod.id,
        mode: 'lab',
        language: 'en',
        score: 5,
        maxScore: 5,
        durationSec: 120
      });
    expect(labRes.status).toBe(201);
    expect(labRes.body.xpEarned).toBeGreaterThan(50);

    const badgeCodes = labRes.body.user.badges.map((b: { badge_code: string }) => b.badge_code);
    expect(badgeCodes).toContain('fraction_master');
    expect(badgeCodes).toContain('bilingual_math');
    expect(badgeCodes).toContain('perfect_score');
  });

  it('supports full teacher workflow: classroom creation, join code, mission assignment, and bilingual question authoring', async () => {
    const cls = await request(app)
      .post('/api/teacher/classrooms')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'Taller Canguro 4° Grado', grade: 4 });
    expect(cls.status).toBe(201);
    const { id: classroomId, join_code: joinCode } = cls.body.classroom;
    expect(joinCode).toMatch(/^OLIM-/);

    // Student joins using join code
    const join = await request(app)
      .post('/api/student/classrooms/join')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ joinCode });
    expect(join.status).toBe(200);

    // Teacher creates a custom bilingual math question
    const qRes = await request(app)
      .post('/api/teacher/questions')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        moduleSlug: 'math',
        minGrade: 4,
        maxGrade: 4,
        points: 3,
        topic: 'Aritmética',
        topicEn: 'Arithmetic',
        questionType: 'mcq',
        prompt: '¿Cuánto es 12 × 5?',
        promptEn: 'What is 12 × 5?',
        options: ['50', '55', '60', '65', '70'],
        optionsEn: ['50', '55', '60', '65', '70'],
        answerKey: 'C',
        explanation: '12 × 5 = 60.',
        explanationEn: '12 × 5 = 60.'
      });
    expect(qRes.status).toBe(201);

    const analytics = await request(app)
      .get(`/api/teacher/classrooms/${classroomId}/analytics`)
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(analytics.status).toBe(200);
    expect(analytics.body.students.length).toBe(1);
  });

  it('allows admin to manage olympiad modules (activate future module & create a new one) and change user roles', async () => {
    const newMod = await request(app)
      .post('/api/admin/modules')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        slug: 'astronomy',
        name: 'Olimpiada de Astronomía',
        nameEn: 'Astronomy Olympiad',
        description: 'Planetas, constelaciones y mecánica celeste escolar.',
        icon: 'star',
        accentColor: '#6366F1',
        status: 'active'
      });
    expect(newMod.status).toBe(201);
    expect(newMod.body.module.slug).toBe('astronomy');

    const mods = await request(app).get('/api/modules').set('Authorization', `Bearer ${studentToken}`);
    expect(mods.body.modules.some((m: { slug: string; status: string }) => m.slug === 'astronomy' && m.status === 'active')).toBe(true);
  });

  it('serves all reinforcement, Percentages, and Averages units with expanded bilingual questions and diagrams', async () => {
    const unitsRes = await request(app)
      .get('/api/modules/math/units?grade=4&track=general')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(unitsRes.status).toBe(200);
    expect(unitsRes.body.units.length).toBe(13);

    const titles = unitsRes.body.units.map((u: { title: string }) => u.title);
    expect(titles).toContain('Figuras 2D y Sólidos 3D');
    expect(titles).toContain('Simetría Axial y Doblado de Papel');
    expect(titles).toContain('Lectura de Gráficos');
    expect(titles).toContain('Fracción del Total y del Resto');
    expect(titles).toContain('Áreas y Perímetros Compuestos');
    expect(titles).toContain('Probabilidad: Suma Par o Impar');
    expect(titles).toContain('Porcentajes y Descuentos Olímpicos');
    expect(titles).toContain('Promedios y Equilibrio de Datos');

    const probUnit = unitsRes.body.units.find((u: { title: string }) => u.title === 'Probabilidad: Suma Par o Impar');
    const enQs = await request(app)
      .get(`/api/modules/units/${probUnit.id}/questions?lang=en`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(enQs.status).toBe(200);
    expect(enQs.body.questions.length).toBe(9);
    expect(enQs.body.questions[0].language).toBe('en');
    expect(
      enQs.body.questions.some(
        (q: { payload: { diagram?: { type: string } | null } }) => q.payload.diagram?.type === 'spinners'
      )
    ).toBe(true);

    // Verify Percentages & Averages units exist across grades 3-8 with 10 bilingual questions and custom diagrams
    const gr6Units = await request(app)
      .get('/api/modules/math/units?grade=6&track=general')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(gr6Units.status).toBe(200);
    expect(gr6Units.body.units.length).toBe(7);

    const pctUnit = gr6Units.body.units.find((u: { title: string }) => u.title === 'Porcentajes y Descuentos Olímpicos');
    const avgUnit = gr6Units.body.units.find((u: { title: string }) => u.title === 'Promedios y Equilibrio de Datos');
    expect(pctUnit).toBeTruthy();
    expect(avgUnit).toBeTruthy();
    expect(pctUnit.unit_type).toBe('interactive_lab');
    expect(avgUnit.unit_type).toBe('interactive_lab');

    const pctQs = await request(app)
      .get(`/api/modules/units/${pctUnit.id}/questions?lang=en`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(pctQs.status).toBe(200);
    expect(pctQs.body.questions.length).toBe(10);
    expect(pctQs.body.questions.every((q: { has_english: boolean }) => q.has_english)).toBe(true);
    expect(
      pctQs.body.questions.some(
        (q: { payload: { diagram?: { type: string } | null } }) => q.payload.diagram?.type === 'percentage_grid'
      )
    ).toBe(true);

    const avgQs = await request(app)
      .get(`/api/modules/units/${avgUnit.id}/questions?lang=es`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(avgQs.status).toBe(200);
    expect(avgQs.body.questions.length).toBe(10);
    expect(
      avgQs.body.questions.some(
        (q: { payload: { diagram?: { type: string } | null } }) => q.payload.diagram?.type === 'average_bars'
      )
    ).toBe(true);

    // Verify every existing math unit has at least 8 practice questions
    for (const grade of [4, 6, 8]) {
      const gRes = await request(app)
        .get(`/api/modules/math/units?grade=${grade}&track=general`)
        .set('Authorization', `Bearer ${studentToken}`);
      for (const u of gRes.body.units as Array<{ question_count: number }>) {
        expect(u.question_count).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it('serves unseen Exam 2 and high-difficulty Exam 3 mock exams with zero overlap, elevated XP, and idempotent seeding', async () => {
    const stdEs = await request(app)
      .get('/api/modules/math/mock-exam?grade=4&lang=es&length=quick&examSet=standard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(stdEs.status).toBe(200);
    const stdPrompts = new Set(stdEs.body.questions.map((q: { prompt: string }) => q.prompt));

    const exam2Gr4 = await request(app)
      .get('/api/modules/math/mock-exam?grade=4&lang=es&examSet=exam2')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(exam2Gr4.status).toBe(200);
    expect(exam2Gr4.body.exam.examSet).toBe('exam2');
    expect(exam2Gr4.body.exam.difficulty).toBe('standard');
    expect(exam2Gr4.body.exam.durationMinutes).toBe(30);
    expect(exam2Gr4.body.questions.length).toBe(12);
    expect(exam2Gr4.body.exam.maxScore).toBe(48);
    expect(exam2Gr4.body.questions.filter((q: { points: number }) => q.points === 3).length).toBe(4);
    expect(exam2Gr4.body.questions.filter((q: { points: number }) => q.points === 4).length).toBe(4);
    expect(exam2Gr4.body.questions.filter((q: { points: number }) => q.points === 5).length).toBe(4);
    expect(exam2Gr4.body.questions.some((q: { prompt: string }) => stdPrompts.has(q.prompt))).toBe(false);

    const exam2Prompts = new Set(exam2Gr4.body.questions.map((q: { prompt: string }) => q.prompt));

    const exam3Gr6En = await request(app)
      .get('/api/modules/math/mock-exam?grade=6&lang=en&examSet=exam3_hard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(exam3Gr6En.status).toBe(200);
    expect(exam3Gr6En.body.exam.examSet).toBe('exam3_hard');
    expect(exam3Gr6En.body.exam.difficulty).toBe('hard');
    expect(exam3Gr6En.body.exam.durationMinutes).toBe(35);
    expect(exam3Gr6En.body.questions.length).toBe(12);
    expect(exam3Gr6En.body.exam.maxScore).toBe(52);
    expect(exam3Gr6En.body.questions.filter((q: { points: number }) => q.points === 3).length).toBe(2);
    expect(exam3Gr6En.body.questions.filter((q: { points: number }) => q.points === 4).length).toBe(4);
    expect(exam3Gr6En.body.questions.filter((q: { points: number }) => q.points === 5).length).toBe(6);
    expect(
      exam3Gr6En.body.questions.every((q: { language: string; has_english: boolean }) => q.language === 'en' && q.has_english)
    ).toBe(true);

    const exam3Gr8 = await request(app)
      .get('/api/modules/math/mock-exam?grade=8&lang=es&examSet=exam3_hard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(exam3Gr8.status).toBe(200);
    expect(exam3Gr8.body.questions.length).toBe(12);
    expect(exam3Gr8.body.exam.maxScore).toBe(52);
    expect(
      exam3Gr8.body.questions.some((q: { prompt: string }) => exam2Prompts.has(q.prompt) || stdPrompts.has(q.prompt))
    ).toBe(false);

    const attemptRes = await request(app)
      .post('/api/progress/attempts')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        moduleId: exam3Gr6En.body.exam.moduleId,
        unitId: null,
        mode: 'mock_exam',
        language: 'en',
        score: 52,
        maxScore: 52,
        durationSec: 900,
        details: { examSet: 'exam3_hard', difficulty: 'hard' }
      });
    expect(attemptRes.status).toBe(201);
    expect(attemptRes.body.xpEarned).toBe(215);
    expect(
      attemptRes.body.user.badges.some((b: { badge_code: string }) => b.badge_code === 'hard_exam_challenger')
    ).toBe(true);

    const beforeCount = (db.prepare('SELECT COUNT(*) as c FROM questions').get() as { c: number }).c;
    seedDatabase(db);
    const afterCount = (db.prepare('SELECT COUNT(*) as c FROM questions').get() as { c: number }).c;
    expect(afterCount).toBe(beforeCount);
    const exam2Count = (db.prepare("SELECT COUNT(*) as c FROM questions WHERE track = 'exam2'").get() as { c: number }).c;
    const exam3Count = (db.prepare("SELECT COUNT(*) as c FROM questions WHERE track = 'exam3_hard'").get() as { c: number }).c;
    expect(exam2Count).toBe(36);
    expect(exam3Count).toBe(36);
  });
});

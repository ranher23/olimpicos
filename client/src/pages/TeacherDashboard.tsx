import React, { useEffect, useState } from 'react';
import { BookOpen, PlusCircle, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Assignment, Classroom, OlympiadModule } from '../types';

interface StudentStat {
  id: number;
  name: string;
  email: string;
  grade: number;
  xp: number;
  streak_days: number;
  sessions_completed: number;
  avg_accuracy_pct: number;
}

export function TeacherDashboard({ modules }: { modules: OlympiadModule[] }) {
  const [tab, setTab] = useState<'classrooms' | 'author'>('classrooms');
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [students, setStudents] = useState<StudentStat[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [customQuestions, setCustomQuestions] = useState<Array<Record<string, unknown>>>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Create classroom form
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState(5);

  // Create assignment form
  const [assignTitle, setAssignTitle] = useState('');
  const [assignModuleId, setAssignModuleId] = useState<number>(modules[0]?.id || 1);
  const [assignType, setAssignType] = useState<'lesson' | 'mock_exam' | 'lab' | 'contest'>('mock_exam');
  const [assignLang, setAssignLang] = useState<'es' | 'en'>('es');
  const [assignDue, setAssignDue] = useState('');

  // Author bilingual question / spelling word form
  const [qModule, setQModule] = useState<'math' | 'spelling'>('math');
  const [qGrade, setQGrade] = useState(5);
  const [qPoints, setQPoints] = useState<3 | 4 | 5>(4);
  const [qTopic, setQTopic] = useState('Aritmética');
  const [qPromptEs, setQPromptEs] = useState('');
  const [qPromptEn, setQPromptEn] = useState('');
  const [qOptionsEs, setQOptionsEs] = useState(['', '', '', '', '']);
  const [qOptionsEn, setQOptionsEn] = useState(['', '', '', '', '']);
  const [qAnswerKey, setQAnswerKey] = useState('A');
  const [qExpEs, setQExpEs] = useState('');
  const [qExpEn, setQExpEn] = useState('');

  // Spelling authoring
  const [sLang, setSLang] = useState<'es' | 'en'>('es');
  const [sWord, setSWord] = useState('');
  const [sDef, setSDef] = useState('');
  const [sSentence, setSSentence] = useState('');
  const [sRule, setSRule] = useState('');

  async function loadClassrooms() {
    const data = await apiRequest<{ classrooms: Classroom[] }>('/api/teacher/classrooms');
    setClassrooms(data.classrooms);
    if (data.classrooms.length > 0 && !selectedId) {
      setSelectedId(data.classrooms[0].id);
    }
  }

  async function loadAnalytics(id: number) {
    const data = await apiRequest<{ students: StudentStat[]; assignments: Assignment[] }>(
      `/api/teacher/classrooms/${id}/analytics`
    );
    setStudents(data.students);
    setAssignments(data.assignments);
  }

  async function loadCustomQuestions() {
    const data = await apiRequest<{ questions: Array<Record<string, unknown>> }>('/api/teacher/questions');
    setCustomQuestions(data.questions);
  }

  useEffect(() => {
    loadClassrooms();
    loadCustomQuestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedId) loadAnalytics(selectedId);
  }, [selectedId]);

  async function handleCreateClassroom(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ classroom: Classroom }>('/api/teacher/classrooms', {
        method: 'POST',
        body: JSON.stringify({ name: newClassName, grade: newClassGrade })
      });
      setNotice(`Aula creada con código de invitación: ${res.classroom.join_code}`);
      setNewClassName('');
      await loadClassrooms();
      setSelectedId(res.classroom.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear aula');
    }
  }

  async function handleCreateAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/teacher/assignments', {
        method: 'POST',
        body: JSON.stringify({
          classroomId: selectedId,
          moduleId: assignModuleId,
          title: assignTitle,
          assignmentType: assignType,
          language: assignLang,
          dueDate: assignDue || undefined
        })
      });
      setNotice('Misión asignada correctamente al aula');
      setAssignTitle('');
      loadAnalytics(selectedId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al asignar misión');
    }
  }

  async function handleCreateQuestion(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (qModule === 'math') {
        await apiRequest('/api/teacher/questions', {
          method: 'POST',
          body: JSON.stringify({
            moduleSlug: 'math',
            track: 'general',
            minGrade: qGrade,
            maxGrade: qGrade,
            points: qPoints,
            topic: qTopic,
            topicEn: qTopic,
            questionType: 'mcq',
            prompt: qPromptEs,
            promptEn: qPromptEn || undefined,
            options: qOptionsEs,
            optionsEn: qOptionsEn.every((o) => o.trim()) ? qOptionsEn : undefined,
            answerKey: qAnswerKey,
            explanation: qExpEs,
            explanationEn: qExpEn || undefined
          })
        });
        setQPromptEs('');
        setQPromptEn('');
        setQOptionsEs(['', '', '', '', '']);
        setQOptionsEn(['', '', '', '', '']);
        setQExpEs('');
        setQExpEn('');
        setNotice('Problema bilingüe agregado al banco de Matemáticas.');
      } else {
        await apiRequest('/api/teacher/questions', {
          method: 'POST',
          body: JSON.stringify({
            moduleSlug: 'spelling',
            track: sLang,
            minGrade: qGrade,
            maxGrade: qGrade,
            points: qPoints,
            topic: sLang === 'en' ? 'Custom Bee' : 'Ortografía Docente',
            questionType: 'spelling_audio',
            prompt: sLang === 'en' ? 'Listen and spell the word.' : 'Escucha y deletrea la palabra.',
            answerKey: sWord,
            explanation: sRule,
            spellingData: {
              word: sWord,
              definition: sDef,
              sentence: sSentence,
              partOfSpeech: sLang === 'en' ? 'Word' : 'Palabra',
              originOrRule: sRule,
              syllables: sWord
            }
          })
        });
        setSWord('');
        setSDef('');
        setSSentence('');
        setSRule('');
        setNotice('Palabra agregada al banco de Deletreo.');
      }
      loadCustomQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar pregunta');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="module-banner banner-sky" style={{ marginBottom: 0 }}>
        <div>
          <span className="badge-chip" style={{ background: 'rgba(255,255,255,0.22)', color: '#fff', marginBottom: 8 }}>
            <Users size={14} /> Panel de Profesores
          </span>
          <h2 style={{ fontSize: '1.8rem' }}>Gestión de Aulas, Misiones y Banco Propio</h2>
          <p style={{ opacity: 0.94, marginTop: 4 }}>
            Supervisa el avance de tus estudiantes, asigna simulacros ES/EN y crea tus propios retos olímpicos.
          </p>
        </div>
      </div>

      <div className="sub-tabs" style={{ marginBottom: 0 }}>
        <button className={`sub-tab ${tab === 'classrooms' ? 'active' : ''}`} onClick={() => setTab('classrooms')}>
          <Users size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Mis Aulas y Progreso
        </button>
        <button className={`sub-tab ${tab === 'author' ? 'active' : ''}`} onClick={() => setTab('author')}>
          <BookOpen size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Crear Preguntas / Palabras
        </button>
      </div>

      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice}</div>}

      {tab === 'classrooms' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20, alignItems: 'start' }}>
          {/* Left: Classroom list + create form */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card card-compact">
              <h3 style={{ marginBottom: 12 }}>Tus Aulas ({classrooms.length})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {classrooms.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    style={{
                      textAlign: 'left',
                      padding: 12,
                      borderRadius: 14,
                      border: `2px solid ${selectedId === c.id ? 'var(--sky)' : 'var(--border-soft)'}`,
                      background: selectedId === c.id ? 'var(--sky-soft)' : '#FFFFFF',
                      cursor: 'pointer'
                    }}
                  >
                    <strong style={{ display: 'block' }}>{c.name}</strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                      {c.grade}° Grado · Código: <strong>{c.join_code}</strong>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="card card-compact">
              <h3 style={{ marginBottom: 12 }}>Nueva Aula</h3>
              <form onSubmit={handleCreateClassroom}>
                <div className="form-group">
                  <label className="form-label">Nombre del grupo</label>
                  <input
                    className="form-input"
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    placeholder="Ej. Selección Canguro 6°"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grado principal</label>
                  <select className="form-select" value={newClassGrade} onChange={(e) => setNewClassGrade(Number(e.target.value))}>
                    {[3, 4, 5, 6, 7, 8].map((g) => (
                      <option key={g} value={g}>
                        {g}° Grado
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="btn btn-sky" style={{ width: '100%' }}>
                  <PlusCircle size={16} /> Crear Aula
                </button>
              </form>
            </div>
          </div>

          {/* Right: Analytics & Assignments */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="card">
              <h3 style={{ marginBottom: 12 }}>Progreso de Estudiantes</h3>
              {students.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>
                  Comparte el código del aula con tus alumnos para ver sus estadísticas aquí.
                </p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Estudiante</th>
                      <th>Grado</th>
                      <th>Sesiones</th>
                      <th>Precisión</th>
                      <th>Racha</th>
                      <th>XP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <strong>{s.name}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{s.email}</div>
                        </td>
                        <td>{s.grade}°</td>
                        <td>{s.sessions_completed}</td>
                        <td>
                          <span className="badge-chip chip-green">{s.avg_accuracy_pct}%</span>
                        </td>
                        <td>🔥 {s.streak_days}d</td>
                        <td>
                          <strong>{s.xp} XP</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 14 }}>Asignar Misión o Simulacro</h3>
              <form
                onSubmit={handleCreateAssignment}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}
              >
                <input
                  className="form-input"
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="Título de la misión"
                  required
                />
                <select
                  className="form-select"
                  value={assignModuleId}
                  onChange={(e) => setAssignModuleId(Number(e.target.value))}
                >
                  {modules
                    .filter((m) => m.status === 'active')
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                </select>
                <select
                  className="form-select"
                  value={assignType}
                  onChange={(e) => setAssignType(e.target.value as 'lesson' | 'mock_exam' | 'lab' | 'contest')}
                >
                  <option value="mock_exam">Simulacro Canguro</option>
                  <option value="lab">Laboratorio Fracciones</option>
                  <option value="lesson">Lección de Ruta</option>
                  <option value="contest">Concurso Spelling Bee</option>
                </select>
                <select
                  className="form-select"
                  value={assignLang}
                  onChange={(e) => setAssignLang(e.target.value as 'es' | 'en')}
                >
                  <option value="es">Español (ES)</option>
                  <option value="en">English (EN)</option>
                </select>
                <input type="date" className="form-input" value={assignDue} onChange={(e) => setAssignDue(e.target.value)} />
                <button type="submit" className="btn btn-primary">
                  Asignar
                </button>
              </form>

              {assignments.length > 0 && (
                <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {assignments.map((a) => (
                    <div
                      key={a.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 14px',
                        borderRadius: 12,
                        background: '#F8FAFC',
                        border: '1px solid var(--border-soft)'
                      }}
                    >
                      <div>
                        <strong>{a.title}</strong>
                        <span style={{ marginLeft: 8 }} className="badge-chip chip-amber">
                          {a.language.toUpperCase()} · {a.assignment_type}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={async () => {
                          await apiRequest(`/api/teacher/assignments/${a.id}`, { method: 'DELETE' });
                          if (selectedId) loadAnalytics(selectedId);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <h3 style={{ marginBottom: 14 }}>Editor de Contenido Olímpico (Bilingüe ES / EN)</h3>
          <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
            <button
              type="button"
              className={`btn btn-sm ${qModule === 'math' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setQModule('math')}
            >
              Problema de Matemáticas (ES + EN)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${qModule === 'spelling' ? 'btn-amber' : 'btn-outline'}`}
              onClick={() => setQModule('spelling')}
            >
              Palabra de Deletreo / Spelling Bee
            </button>
          </div>

          <form onSubmit={handleCreateQuestion}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Grado</label>
                <select className="form-select" value={qGrade} onChange={(e) => setQGrade(Number(e.target.value))}>
                  {[3, 4, 5, 6, 7, 8].map((g) => (
                    <option key={g} value={g}>
                      {g}° Grado
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Dificultad (Puntos Canguro)</label>
                <select className="form-select" value={qPoints} onChange={(e) => setQPoints(Number(e.target.value) as 3 | 4 | 5)}>
                  <option value={3}>3 puntos (Base)</option>
                  <option value={4}>4 puntos (Intermedio)</option>
                  <option value={5}>5 puntos (Medalla)</option>
                </select>
              </div>
              {qModule === 'math' ? (
                <div className="form-group">
                  <label className="form-label">Tema</label>
                  <input className="form-input" value={qTopic} onChange={(e) => setQTopic(e.target.value)} required />
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label">Idioma</label>
                  <select className="form-select" value={sLang} onChange={(e) => setSLang(e.target.value as 'es' | 'en')}>
                    <option value="es">Español (RAE)</option>
                    <option value="en">English (Spelling Bee)</option>
                  </select>
                </div>
              )}
            </div>

            {qModule === 'math' ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <div className="form-group">
                    <label className="form-label">Enunciado (Español)</label>
                    <textarea className="form-textarea" rows={3} value={qPromptEs} onChange={(e) => setQPromptEs(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Problem Statement (English — opcional)</label>
                    <textarea className="form-textarea" rows={3} value={qPromptEn} onChange={(e) => setQPromptEn(e.target.value)} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginBottom: 12 }}>
                  {['A', 'B', 'C', 'D', 'E'].map((letter, idx) => (
                    <div key={letter}>
                      <label className="form-label">Opción {letter} (ES)</label>
                      <input
                        className="form-input"
                        value={qOptionsEs[idx]}
                        onChange={(e) => {
                          const copy = [...qOptionsEs];
                          copy[idx] = e.target.value;
                          setQOptionsEs(copy);
                        }}
                        required
                      />
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginBottom: 12 }}>
                  {['A', 'B', 'C', 'D', 'E'].map((letter, idx) => (
                    <div key={letter}>
                      <label className="form-label">Option {letter} (EN)</label>
                      <input
                        className="form-input"
                        value={qOptionsEn[idx]}
                        onChange={(e) => {
                          const copy = [...qOptionsEn];
                          copy[idx] = e.target.value;
                          setQOptionsEn(copy);
                        }}
                        placeholder="(opcional)"
                      />
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Respuesta</label>
                    <select className="form-select" value={qAnswerKey} onChange={(e) => setQAnswerKey(e.target.value)}>
                      {['A', 'B', 'C', 'D', 'E'].map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Explicación (ES)</label>
                    <input className="form-input" value={qExpEs} onChange={(e) => setQExpEs(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Explanation (EN)</label>
                    <input className="form-input" value={qExpEn} onChange={(e) => setQExpEn(e.target.value)} />
                  </div>
                </div>
              </>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Palabra exacta</label>
                  <input className="form-input" value={sWord} onChange={(e) => setSWord(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Definición</label>
                  <input className="form-input" value={sDef} onChange={(e) => setSDef(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Oración de ejemplo</label>
                  <input className="form-input" value={sSentence} onChange={(e) => setSSentence(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Regla ortográfica / Etimología</label>
                  <input className="form-input" value={sRule} onChange={(e) => setSRule(e.target.value)} required />
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary">
              <PlusCircle size={16} /> Guardar en el Banco de Olímpicos
            </button>
          </form>

          {customQuestions.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <h4 style={{ marginBottom: 10 }}>Preguntas creadas recientemente ({customQuestions.length})</h4>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Módulo</th>
                    <th>Grados</th>
                    <th>Tema</th>
                    <th>Enunciado / Palabra</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {customQuestions.slice(0, 12).map((q) => (
                    <tr key={String(q.id)}>
                      <td>{String(q.module_name)}</td>
                      <td>
                        {String(q.min_grade)}°–{String(q.max_grade)}°
                      </td>
                      <td>{String(q.topic)}</td>
                      <td>{String(q.prompt).slice(0, 80)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            await apiRequest(`/api/teacher/questions/${q.id}`, { method: 'DELETE' });
                            loadCustomQuestions();
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { BookMarked, CheckCircle2, Play, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Assignment, Classroom } from '../types';

interface StudentClassroomsPageProps {
  onLaunchAssignment: (assignment: Assignment) => void;
}

export function StudentClassroomsPage({ onLaunchAssignment }: StudentClassroomsPageProps) {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const data = await apiRequest<{ classrooms: Classroom[]; assignments: Assignment[] }>('/api/student/classrooms');
      setClassrooms(data.classrooms);
      setAssignments(data.assignments);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await apiRequest<{ message: string }>('/api/student/classrooms/join', {
        method: 'POST',
        body: JSON.stringify({ joinCode })
      });
      setMessage(res.message);
      setJoinCode('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo unir al aula');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="card">
        <h2 style={{ fontSize: '1.5rem', marginBottom: 6 }}>Mis Clases y Misiones Asignadas</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
          Únete al aula de tu profesor con su código (por ejemplo <strong>OLIM-2026</strong>) para recibir simulacros y tareas.
        </p>

        {error && <div className="error-box">{error}</div>}
        {message && <div className="success-box">{message}</div>}

        <form onSubmit={handleJoin} style={{ display: 'flex', gap: 10, maxWidth: 460 }}>
          <input
            className="form-input"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Código de aula (ej. OLIM-2026)"
            required
          />
          <button type="submit" className="btn btn-primary">
            Unirme
          </button>
        </form>
      </div>

      {loading ? (
        <div className="card">Cargando tus clases...</div>
      ) : (
        <>
          <div className="card">
            <h3 style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} color="#0284C7" /> Aulas Inscritas ({classrooms.length})
            </h3>
            {classrooms.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>Aún no estás inscrito en ninguna aula.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
                {classrooms.map((c) => (
                  <div key={c.id} className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC' }}>
                    <strong>{c.name}</strong>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      Docente: {c.teacher_name} · {c.grade}° Grado
                    </div>
                    <span className="badge-chip chip-sky" style={{ marginTop: 8 }}>
                      Código: {c.join_code}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookMarked size={18} color="#16A34A" /> Misiones del Profesor ({assignments.length})
            </h3>
            {assignments.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>No tienes misiones pendientes por ahora.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {assignments.map((a) => {
                  const done = (a.user_attempts || 0) > 0;
                  return (
                    <div
                      key={a.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 14,
                        flexWrap: 'wrap',
                        padding: 16,
                        borderRadius: 16,
                        border: '2px solid var(--border-soft)',
                        background: done ? '#F0FDF4' : '#FFFFFF'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                          <span className="badge-chip chip-sky">{a.module_name}</span>
                          <span className="badge-chip chip-amber">{a.language.toUpperCase()}</span>
                          {done && (
                            <span className="badge-chip chip-green">
                              <CheckCircle2 size={13} /> Practicada
                            </span>
                          )}
                        </div>
                        <strong>{a.title}</strong>
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          Aula: {a.classroom_name} {a.due_date ? `· Entrega: ${a.due_date}` : ''}
                        </div>
                      </div>

                      <button type="button" className="btn btn-primary btn-sm" onClick={() => onLaunchAssignment(a)}>
                        <Play size={14} /> Abrir Misión
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

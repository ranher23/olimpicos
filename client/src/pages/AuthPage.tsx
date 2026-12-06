import React, { useState } from 'react';
import { Calculator, Sparkles, Trophy, Users, FlaskConical } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { OliMascot } from '../components/common/OliMascot';

const DEMO_USERS = [
  { label: 'Sofía (4° Primaria)', role: 'Estudiante · Ecolier', email: 'sofia@olimpicos.edu' },
  { label: 'Mateo (6° Primaria)', role: 'Estudiante · Benjamin', email: 'mateo@olimpicos.edu' },
  { label: 'Prof. Carmen Ríos', role: 'Profesor · Aulas y Retos', email: 'profe@olimpicos.edu' },
  { label: 'Admin Olímpicos', role: 'Administrador · Módulos', email: 'admin@olimpicos.edu' }
];

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [grade, setGrade] = useState(5);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, role, grade, avatar: role === 'teacher' ? 'compass' : 'owl' });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error');
    } finally {
      setBusy(false);
    }
  }

  async function quickDemoLogin(demoEmail: string) {
    setError('');
    setBusy(true);
    try {
      await login(demoEmail, 'olimpicos123');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión demo');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-hero">
        <div className="auth-brand">
          <OliMascot size={68} mood="celebrate" />
          <div>
            <h1>Olímpicos</h1>
            <span className="badge-chip chip-green">Entrenamiento Olímpico · Grados 3° a 8°</span>
          </div>
        </div>

        <h2 className="auth-headline">Entrena como un campeón para tus olimpiadas académicas</h2>
        <p className="auth-subtext">
          Practica con misiones diarias estilo Duolingo, exámenes modelo <strong>Canguro Matemático / Math Kangaroo</strong> en
          Español e Inglés, laboratorios interactivos de fracciones y concursos de <strong>Deletreo &amp; Spelling Bee</strong>.
        </p>

        <div className="auth-highlights">
          <div className="auth-highlight-item">
            <Calculator size={24} color="#16A34A" />
            <div>
              <strong>Matemáticas ES / EN</strong>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                81 problemas modelo (3, 4 y 5 pts) + simulacros cronometrados.
              </p>
            </div>
          </div>
          <div className="auth-highlight-item">
            <Sparkles size={24} color="#D97706" />
            <div>
              <strong>Spelling Bee &amp; Deletreo</strong>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Audio en Inglés (Scripps) y Español (RAE) con reglas ortográficas.
              </p>
            </div>
          </div>
          <div className="auth-highlight-item">
            <Users size={24} color="#0284C7" />
            <div>
              <strong>Aulas y Profesores</strong>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Grupos por código, tareas bilingües y seguimiento en vivo.
              </p>
            </div>
          </div>
          <div className="auth-highlight-item">
            <FlaskConical size={24} color="#EC4899" />
            <div>
              <strong>Plataforma Modular</strong>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Lista para expandir con Química, Robótica y más olimpiadas.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="auth-panel-wrap">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Crear Cuenta
            </button>
          </div>

          {error && <div className="error-box">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label" htmlFor="auth-name">
                  Nombre completo
                </label>
                <input
                  id="auth-name"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Valeria Torres"
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="auth-email">
                Correo electrónico
              </label>
              <input
                id="auth-email"
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.edu"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="auth-password">
                Contraseña
              </label>
              <input
                id="auth-password"
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                required
              />
            </div>

            {mode === 'register' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="auth-role">
                    Perfil
                  </label>
                  <select
                    id="auth-role"
                    className="form-select"
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'student' | 'teacher')}
                  >
                    <option value="student">Estudiante</option>
                    <option value="teacher">Profesor</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="auth-grade">
                    Grado escolar
                  </label>
                  <select
                    id="auth-grade"
                    className="form-select"
                    value={grade}
                    onChange={(e) => setGrade(Number(e.target.value))}
                  >
                    {[3, 4, 5, 6, 7, 8].map((g) => (
                      <option key={g} value={g}>
                        {g}° Grado
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <button
              type="submit"
              id="auth-submit-btn"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: 6 }}
              disabled={busy}
            >
              <Trophy size={18} />
              {busy ? 'Entrando...' : mode === 'login' ? 'Entrar a Olímpicos' : 'Comenzar mi entrenamiento'}
            </button>
          </form>

          <div className="demo-accounts">
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Acceso rápido con cuentas demo (clave: olimpicos123)
            </div>
            <div className="demo-grid">
              {DEMO_USERS.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  className="demo-btn"
                  disabled={busy}
                  onClick={() => quickDemoLogin(d.email)}
                >
                  <strong style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>{d.label}</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>{d.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

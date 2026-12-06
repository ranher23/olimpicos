import { useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  Calculator,
  Compass,
  Flame,
  FlaskConical,
  Heart,
  LogOut,
  Shield,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Zap
} from 'lucide-react';
import { apiRequest } from './api/client';
import { useAuth } from './context/AuthContext';
import type { Assignment, OlympiadModule } from './types';
import { getPluginMeta } from './modules/registry';
import { OliMascot } from './components/common/OliMascot';
import { AuthPage } from './pages/AuthPage';
import { MathPathView } from './modules/math/MathPathView';
import { OlympiadLabsHub, type LabTopicId } from './modules/math/OlympiadLabsHub';
import { MockExamRunner } from './modules/math/MockExamRunner';
import { SpellingHub } from './modules/spelling/SpellingHub';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { StudentClassroomsPage } from './pages/StudentClassroomsPage';
import { TeacherDashboard } from './pages/TeacherDashboard';
import { AdminDashboard } from './pages/AdminDashboard';

type NavView = 'learn' | 'lab' | 'mock_exam' | 'leaderboard' | 'classrooms' | 'teacher' | 'admin';

function ModuleIcon({ icon, size = 16 }: { icon: string; size?: number }) {
  if (icon === 'calculator') return <Calculator size={size} />;
  if (icon === 'sparkles') return <Sparkles size={size} />;
  if (icon === 'flask') return <FlaskConical size={size} />;
  if (icon === 'bot') return <Bot size={size} />;
  return <Trophy size={size} />;
}

export function App() {
  const { user, loading, logout, updateProfile, refillHearts } = useAuth();
  const [modules, setModules] = useState<OlympiadModule[]>([]);
  const [activeSlug, setActiveSlug] = useState<string>('math');
  const [view, setView] = useState<NavView>('learn');
  const [mathLang, setMathLang] = useState<'es' | 'en'>('es');
  const [spellingTrack, setSpellingTrack] = useState<'es' | 'en'>('es');
  const [labTopic, setLabTopic] = useState<LabTopicId>('fractions');

  function openLab(topic?: LabTopicId) {
    setActiveSlug('math');
    if (topic) setLabTopic(topic);
    setView('lab');
  }

  async function loadModules() {
    if (!user) return;
    const data = await apiRequest<{ modules: OlympiadModule[] }>('/api/modules');
    setModules(data.modules);
  }

  useEffect(() => {
    if (user) {
      loadModules();
      if (user.role === 'teacher') setView('teacher');
      else if (user.role === 'admin') setView('admin');
      else setView('learn');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <OliMascot size={78} mood="happy" />
          <h2 style={{ marginTop: 10 }}>Cargando Olímpicos...</h2>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const activeModule = modules.find((m) => m.slug === activeSlug) || modules[0];
  const mathModule = modules.find((m) => m.slug === 'math') || activeModule;

  function handleLaunchAssignment(a: Assignment) {
    if (a.module_slug === 'math') {
      setActiveSlug('math');
      setMathLang(a.language);
      if (a.assignment_type === 'lab') openLab('fractions');
      else if (a.assignment_type === 'mock_exam') setView('mock_exam');
      else setView('learn');
    } else if (a.module_slug === 'spelling') {
      setActiveSlug('spelling');
      setSpellingTrack(a.language);
      setView('learn');
    } else if (a.module_slug) {
      setActiveSlug(a.module_slug);
      setView('learn');
    }
  }

  return (
    <div className="app-shell">
      {/* Left Navigation Sidebar (Duolingo Style) */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <OliMascot size={42} mood="happy" />
          <span>Olímpicos</span>
        </div>

        <div className="nav-section-label">Entrenamiento</div>
        <button
          type="button"
          className={`nav-item ${view === 'learn' ? 'active' : ''}`}
          onClick={() => setView('learn')}
        >
          <BookOpen size={20} /> Aprender
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'lab' ? 'active' : ''}`}
          onClick={() => openLab()}
        >
          <Compass size={20} /> Laboratorios (7)
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'mock_exam' ? 'active' : ''}`}
          onClick={() => {
            setActiveSlug('math');
            setView('mock_exam');
          }}
        >
          <Timer size={20} /> Simulacros (ES/EN)
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'leaderboard' ? 'active' : ''}`}
          onClick={() => setView('leaderboard')}
        >
          <Trophy size={20} /> Clasificación
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'classrooms' ? 'active' : ''}`}
          onClick={() => setView('classrooms')}
        >
          <Users size={20} /> Mis Clases
        </button>

        {(user.role === 'teacher' || user.role === 'admin') && (
          <>
            <div className="nav-section-label">Gestión</div>
            <button
              type="button"
              className={`nav-item ${view === 'teacher' ? 'active' : ''}`}
              onClick={() => setView('teacher')}
            >
              <Users size={20} /> Panel Profesor
            </button>
          </>
        )}

        {user.role === 'admin' && (
          <button
            type="button"
            className={`nav-item ${view === 'admin' ? 'active' : ''}`}
            onClick={() => setView('admin')}
          >
            <Shield size={20} /> Panel Admin
          </button>
        )}

        <div className="sidebar-footer">
          <div style={{ padding: '6px 10px' }}>
            <strong style={{ display: 'block', fontSize: '0.92rem' }}>{user.name}</strong>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              {user.role === 'admin' ? 'Administrador' : user.role === 'teacher' ? 'Profesor' : `Estudiante · ${user.grade}° Grado`}
            </span>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={logout}>
            <LogOut size={15} /> Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="main-column">
        <header className="topbar">
          {/* Modular Olympiad Switcher */}
          <div className="module-pills" role="tablist" aria-label="Módulos de olimpiadas">
            {modules
              .filter((m) => m.status !== 'disabled')
              .map((mod) => {
                const meta = getPluginMeta(mod);
                const isSelected = activeSlug === mod.slug && (view === 'learn' || view === 'lab' || view === 'mock_exam');
                return (
                  <button
                    key={mod.id}
                    type="button"
                    className={`module-pill ${isSelected ? `active ${mod.slug}` : ''} ${
                      mod.status === 'coming_soon' ? 'coming-soon' : ''
                    }`}
                    onClick={() => {
                      setActiveSlug(mod.slug);
                      setView('learn');
                    }}
                  >
                    <ModuleIcon icon={mod.icon} />
                    <span>{meta.shortLabel}</span>
                    {mod.status === 'coming_soon' && (
                      <span style={{ fontSize: '0.68rem', opacity: 0.8 }}>(Pronto)</span>
                    )}
                  </button>
                );
              })}
          </div>

          {/* Gamification Bar & Grade Selector */}
          <div className="topbar-stats">
            <select
              aria-label="Seleccionar grado escolar"
              className="grade-select"
              value={user.grade}
              onChange={(e) => updateProfile({ grade: Number(e.target.value) })}
            >
              {[3, 4, 5, 6, 7, 8].map((g) => (
                <option key={g} value={g}>
                  {g}° Grado
                </option>
              ))}
            </select>

            <span className="stat-pill" title="Racha diaria">
              <Flame size={16} color="#EA580C" fill="#FB923C" /> {user.streak_days}
            </span>
            <span className="stat-pill" title="Puntos de experiencia">
              <Zap size={16} color="#D97706" fill="#FACC15" /> {user.xp} XP
            </span>
            <button
              type="button"
              className="stat-pill"
              style={{ cursor: 'pointer' }}
              title="Vidas (clic para recargar con práctica)"
              onClick={refillHearts}
            >
              <Heart size={16} color="#EF4444" fill="#EF4444" /> {user.hearts}
            </button>
          </div>
        </header>

        <main className="main-content">
          {view === 'learn' && activeModule && (
            <>
              {activeModule.status === 'coming_soon' ? (
                <div className="card" style={{ textAlign: 'center', padding: '44px 28px', maxWidth: 680, margin: '0 auto' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
                    <OliMascot size={86} mood="thinking" />
                  </div>
                  <span className="badge-chip chip-sky" style={{ marginBottom: 10 }}>
                    Módulo Extensible · Próximamente
                  </span>
                  <h2 style={{ fontSize: '1.9rem' }}>{activeModule.name}</h2>
                  <p style={{ color: 'var(--text-secondary)', marginTop: 10, lineHeight: 1.6 }}>
                    {activeModule.description}
                  </p>
                  <p style={{ color: 'var(--text-muted)', marginTop: 14, fontSize: '0.9rem' }}>
                    Un Administrador puede activar este módulo y poblar sus unidades en cualquier momento desde el Panel Admin.
                  </p>
                  <div style={{ marginTop: 22, display: 'flex', justifyContent: 'center', gap: 12 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setActiveSlug('math')}
                    >
                      Entrenar Matemáticas
                    </button>
                    <button
                      type="button"
                      className="btn btn-amber"
                      onClick={() => setActiveSlug('spelling')}
                    >
                      Entrenar Deletreo / Bee
                    </button>
                  </div>
                </div>
              ) : activeModule.slug === 'math' ? (
                <MathPathView
                  module={activeModule}
                  grade={user.grade}
                  language={mathLang}
                  onLanguageChange={setMathLang}
                  onOpenLab={openLab}
                  onOpenMockExam={() => setView('mock_exam')}
                />
              ) : activeModule.slug === 'spelling' ? (
                <SpellingHub
                  module={activeModule}
                  grade={user.grade}
                  track={spellingTrack}
                  onTrackChange={setSpellingTrack}
                />
              ) : (
                <MathPathView
                  module={activeModule}
                  grade={user.grade}
                  language={mathLang}
                  onLanguageChange={setMathLang}
                  onOpenLab={openLab}
                  onOpenMockExam={() => setView('mock_exam')}
                />
              )}
            </>
          )}

          {view === 'lab' && mathModule && (
            <OlympiadLabsHub
              key={labTopic}
              moduleId={mathModule.id}
              language={mathLang}
              onLanguageChange={setMathLang}
              initialTopic={labTopic}
            />
          )}

          {view === 'mock_exam' && (
            <MockExamRunner grade={user.grade} language={mathLang} onLanguageChange={setMathLang} />
          )}

          {view === 'leaderboard' && <LeaderboardPage />}

          {view === 'classrooms' && <StudentClassroomsPage onLaunchAssignment={handleLaunchAssignment} />}

          {view === 'teacher' && (user.role === 'teacher' || user.role === 'admin') && (
            <TeacherDashboard modules={modules} />
          )}

          {view === 'admin' && user.role === 'admin' && <AdminDashboard onModulesChanged={loadModules} />}
        </main>
      </div>
    </div>
  );
}
export default App;

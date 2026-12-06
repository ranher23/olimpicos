import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Flag, Globe, Play, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { LocalizedQuestion, User } from '../../types';
import { MathDiagramSvg } from './MathDiagramSvg';
import { OliMascot } from '../../components/common/OliMascot';

interface MockExamRunnerProps {
  grade: number;
  language: 'es' | 'en';
  onLanguageChange: (lang: 'es' | 'en') => void;
}

interface ExamMeta {
  moduleId: number;
  title: string;
  category: string;
  grade: number;
  language: 'es' | 'en';
  length: 'quick' | 'official';
  durationMinutes: number;
  maxScore: number;
  questionCount: number;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function MockExamRunner({ grade, language, onLanguageChange }: MockExamRunnerProps) {
  const { updateUserLocal } = useAuth();
  const isEn = language === 'en';

  const [length, setLength] = useState<'quick' | 'official'>('quick');
  const [officialPenalty, setOfficialPenalty] = useState(false);
  const [phase, setPhase] = useState<'setup' | 'running' | 'review'>('setup');
  const [loading, setLoading] = useState(false);
  const [exam, setExam] = useState<ExamMeta | null>(null);
  const [questions, setQuestions] = useState<LocalizedQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [xpAwarded, setXpAwarded] = useState(0);

  useEffect(() => {
    if (phase !== 'running') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  async function startExam() {
    setLoading(true);
    try {
      const data = await apiRequest<{ exam: ExamMeta; questions: LocalizedQuestion[] }>(
        `/api/modules/math/mock-exam?grade=${grade}&lang=${language}&length=${length}`
      );
      setExam(data.exam);
      setQuestions(data.questions);
      setAnswers({});
      setFlagged({});
      setCurrentIdx(0);
      setSecondsLeft(data.exam.durationMinutes * 60);
      setPhase('running');
    } finally {
      setLoading(false);
    }
  }

  function computeScore() {
    let earnedPoints = 0;
    let maxPoints = 0;
    let correct = 0;
    let wrong = 0;
    let blank = 0;

    for (const q of questions) {
      maxPoints += q.points;
      const ans = answers[q.id];
      if (!ans) {
        blank++;
      } else if (ans === q.answer_key) {
        correct++;
        earnedPoints += q.points;
      } else {
        wrong++;
        if (officialPenalty) earnedPoints -= 1;
      }
    }
    return { earnedPoints: Math.max(0, earnedPoints), maxPoints, correct, wrong, blank };
  }

  async function finishExam() {
    if (!exam) return;
    setPhase('review');
    const summary = computeScore();
    const durationSec = Math.max(1, exam.durationMinutes * 60 - secondsLeft);
    try {
      const res = await apiRequest<{ xpEarned: number; user: User }>('/api/progress/attempts', {
        method: 'POST',
        body: JSON.stringify({
          moduleId: exam.moduleId,
          unitId: null,
          mode: 'mock_exam',
          language: exam.language,
          score: summary.earnedPoints,
          maxScore: Math.max(1, summary.maxPoints),
          durationSec,
          details: { length: exam.length, officialPenalty, correct: summary.correct, wrong: summary.wrong, blank: summary.blank }
        })
      });
      setXpAwarded(res.xpEarned);
      updateUserLocal(res.user);
    } catch {
      setXpAwarded(60);
    }
  }

  function formatTime(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  if (phase === 'setup') {
    const categoryLabel =
      grade <= 4 ? 'Ecolier (3°–4°)' : grade <= 6 ? 'Benjamin (5°–6°)' : 'Cadet (7°–8°)';

    return (
      <div style={{ maxWidth: 820, margin: '0 auto' }}>
        <div className="module-banner banner-math">
          <div>
            <span className="badge-chip" style={{ background: 'rgba(255,255,255,0.22)', color: '#fff', marginBottom: 8 }}>
              <Globe size={14} /> {isEn ? 'Bilingual Olympiad Exam' : 'Examen Olímpico Bilingüe'}
            </span>
            <h2 style={{ fontSize: '1.85rem' }}>
              {isEn ? `Math Kangaroo Mock Exam — ${categoryLabel}` : `Simulacro Canguro Matemático — ${categoryLabel}`}
            </h2>
            <p style={{ opacity: 0.94, marginTop: 4 }}>
              {isEn
                ? 'Timed competition simulator with 3-point, 4-point, and 5-point problems.'
                : 'Simulador cronometrado con problemas reales de 3, 4 y 5 puntos por grado.'}
            </p>
          </div>
          <OliMascot size={74} mood="happy" />
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16 }}>
            {isEn ? 'Configure Your Mock Exam' : 'Configura tu Simulacro'}
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC' }}>
              <div className="form-label" style={{ marginBottom: 8 }}>
                {isEn ? '1. Exam Language' : '1. Idioma del Examen'}
              </div>
              <div className="lang-toggle" style={{ width: '100%' }}>
                <button
                  type="button"
                  style={{ flex: 1, justifyContent: 'center' }}
                  className={`lang-btn ${language === 'es' ? 'active' : ''}`}
                  onClick={() => onLanguageChange('es')}
                >
                  🇪🇸 Español
                </button>
                <button
                  type="button"
                  style={{ flex: 1, justifyContent: 'center' }}
                  className={`lang-btn ${language === 'en' ? 'active' : ''}`}
                  onClick={() => onLanguageChange('en')}
                >
                  🇺🇸 English
                </button>
              </div>
            </div>

            <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC' }}>
              <div className="form-label" style={{ marginBottom: 8 }}>
                {isEn ? '2. Duration & Length' : '2. Duración y Extensión'}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${length === 'quick' ? 'btn-sky' : 'btn-outline'}`}
                  style={{ flex: 1 }}
                  onClick={() => setLength('quick')}
                >
                  {isEn ? 'Quick (12 Qs · 25m)' : 'Rápido (12 · 25m)'}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${length === 'official' ? 'btn-sky' : 'btn-outline'}`}
                  style={{ flex: 1 }}
                  onClick={() => setLength('official')}
                >
                  {isEn ? 'Full (24–27 · 75m)' : 'Completo (24–27 · 75m)'}
                </button>
              </div>
            </div>

            <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC' }}>
              <div className="form-label" style={{ marginBottom: 8 }}>
                {isEn ? '3. Scoring Rule' : '3. Regla de Puntuación'}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${!officialPenalty ? 'btn-primary' : 'btn-outline'}`}
                  style={{ flex: 1 }}
                  onClick={() => setOfficialPenalty(false)}
                >
                  {isEn ? 'Training (0 pen.)' : 'Entrenamiento'}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${officialPenalty ? 'btn-amber' : 'btn-outline'}`}
                  style={{ flex: 1 }}
                  onClick={() => setOfficialPenalty(true)}
                >
                  {isEn ? 'Official (−1 err)' : 'Oficial (−1 err)'}
                </button>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 22, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              {isEn
                ? `Grade ${grade} selected · Balanced 3-pt, 4-pt, and 5-pt problems.`
                : `Grado ${grade}° seleccionado · Distribución equilibrada de 3, 4 y 5 puntos.`}
            </div>
            <button type="button" className="btn btn-primary btn-lg" disabled={loading} onClick={startExam}>
              <Play size={18} />
              {loading
                ? isEn
                  ? 'Building Exam...'
                  : 'Preparando Simulacro...'
                : isEn
                  ? 'Start Timed Exam'
                  : 'Comenzar Simulacro'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'review' && exam) {
    const summary = computeScore();
    const pct = Math.round((summary.earnedPoints / Math.max(1, summary.maxPoints)) * 100);
    const medal =
      pct >= 85
        ? isEn
          ? 'Gold Medal Level 🥇'
          : 'Nivel Medalla de Oro 🥇'
        : pct >= 65
          ? isEn
            ? 'Silver Medal Level 🥈'
            : 'Nivel Medalla de Plata 🥈'
          : isEn
            ? 'Bronze & Rising Star 🥉'
            : 'Nivel Bronce y Progreso 🥉';

    return (
      <div style={{ maxWidth: 880, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="card" style={{ textAlign: 'center', padding: 30 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
            <OliMascot size={86} mood={pct >= 65 ? 'celebrate' : 'happy'} />
          </div>
          <span className="badge-chip chip-amber" style={{ marginBottom: 8 }}>
            <Award size={15} /> {medal}
          </span>
          <h2 style={{ fontSize: '1.9rem' }}>{exam.title}</h2>

          <div className="kpi-grid" style={{ marginTop: 20, marginBottom: 14 }}>
            <div className="kpi-card">
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                {isEn ? 'SCORE' : 'PUNTAJE'}
              </div>
              <div className="kpi-value" style={{ color: 'var(--green-dark)' }}>
                {summary.earnedPoints}/{summary.maxPoints}
              </div>
            </div>
            <div className="kpi-card">
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                {isEn ? 'CORRECT' : 'ACIERTOS'}
              </div>
              <div className="kpi-value" style={{ color: 'var(--sky-dark)' }}>
                {summary.correct}/{questions.length}
              </div>
            </div>
            <div className="kpi-card">
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                {isEn ? 'WRONG / BLANK' : 'ERRORES / OMIT.'}
              </div>
              <div className="kpi-value" style={{ color: 'var(--coral-dark)' }}>
                {summary.wrong} / {summary.blank}
              </div>
            </div>
            <div className="kpi-card">
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>XP</div>
              <div className="kpi-value" style={{ color: 'var(--amber-dark)' }}>
                +{xpAwarded}
              </div>
            </div>
          </div>

          <button className="btn btn-primary" onClick={() => setPhase('setup')}>
            <RotateCcw size={16} /> {isEn ? 'Take Another Mock Exam' : 'Hacer Nuevo Simulacro'}
          </button>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16 }}>
            <Trophy size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
            {isEn ? 'Detailed Solutions Review' : 'Revisión Detallada con Solucionario'}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {questions.map((q, i) => {
              const userAns = answers[q.id];
              const ok = userAns === q.answer_key;
              return (
                <div
                  key={q.id}
                  style={{
                    padding: 16,
                    borderRadius: 16,
                    border: `2px solid ${ok ? '#86EFAC' : userAns ? '#FCA5A5' : '#E2E8F0'}`,
                    background: ok ? '#F0FDF4' : userAns ? '#FEF2F2' : '#F8FAFC'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong>
                      #{i + 1} · {q.topic} ({q.points} pts)
                    </strong>
                    <span className={`badge-chip ${ok ? 'chip-green' : userAns ? 'chip-coral' : 'chip-neutral'}`}>
                      {ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                      {userAns
                        ? isEn
                          ? `You: ${userAns} · Key: ${q.answer_key}`
                          : `Tu resp: ${userAns} · Clave: ${q.answer_key}`
                        : isEn
                          ? `Skipped · Key: ${q.answer_key}`
                          : `Omitida · Clave: ${q.answer_key}`}
                    </span>
                  </div>
                  <p style={{ marginTop: 8, fontWeight: 700 }}>{q.prompt}</p>
                  <p style={{ marginTop: 6, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    <strong>{isEn ? 'Explanation:' : 'Explicación:'}</strong> {q.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // RUNNING PHASE
  const q = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="exam-layout">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="badge-chip chip-sky">
              #{currentIdx + 1} / {questions.length}
            </span>
            <span className="badge-chip chip-amber">
              {q.points} {isEn ? 'points' : 'puntos'}
            </span>
            <span className="badge-chip chip-neutral">{q.topic}</span>
          </div>

          <button
            type="button"
            className={`btn btn-sm ${flagged[q.id] ? 'btn-amber' : 'btn-outline'}`}
            onClick={() => setFlagged((f) => ({ ...f, [q.id]: !f[q.id] }))}
          >
            <Flag size={14} /> {flagged[q.id] ? (isEn ? 'Flagged' : 'Marcada') : isEn ? 'Flag' : 'Marcar'}
          </button>
        </div>

        <h3 style={{ fontSize: '1.22rem', lineHeight: 1.5, marginTop: 16 }}>{q.prompt}</h3>
        <MathDiagramSvg diagram={q.payload.diagram} />

        <div className="options-grid">
          {(q.payload.options || []).map((opt, idx) => {
            const letter = LETTERS[idx];
            const isSelected = answers[q.id] === letter;
            return (
              <button
                key={letter}
                type="button"
                className={`option-btn ${isSelected ? 'selected' : ''}`}
                onClick={() =>
                  setAnswers((prev) => {
                    if (prev[q.id] === letter) {
                      const next = { ...prev };
                      delete next[q.id];
                      return next;
                    }
                    return { ...prev, [q.id]: letter };
                  })
                }
              >
                <span className="option-letter">{letter}</span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22, gap: 10 }}>
          <button
            type="button"
            className="btn btn-outline"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          >
            {isEn ? 'Previous' : 'Anterior'}
          </button>
          {currentIdx + 1 < questions.length ? (
            <button
              type="button"
              className="btn btn-sky"
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
            >
              {isEn ? 'Next Question' : 'Siguiente'}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={finishExam}>
              {isEn ? 'Submit Mock Exam' : 'Finalizar y Calificar'}
            </button>
          )}
        </div>
      </div>

      {/* Right sidebar: Timer & Question Navigator */}
      <aside className="card card-compact">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 800, color: 'var(--text-muted)', fontSize: '0.82rem' }}>
            {isEn ? 'TIME LEFT' : 'TIEMPO RESTANTE'}
          </span>
          <span className={`badge-chip ${secondsLeft < 180 ? 'chip-coral' : 'chip-sky'}`} style={{ fontSize: '1rem' }}>
            <Clock size={15} /> {formatTime(secondsLeft)}
          </span>
        </div>

        <div style={{ marginTop: 14, fontSize: '0.86rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
          {isEn
            ? `Answered: ${answeredCount} of ${questions.length}`
            : `Respondidas: ${answeredCount} de ${questions.length}`}
        </div>

        <div className="exam-palette">
          {questions.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`palette-cell ${idx === currentIdx ? 'current' : ''} ${answers[item.id] ? 'answered' : ''} ${
                flagged[item.id] ? 'flagged' : ''
              }`}
              onClick={() => setCurrentIdx(idx)}
              title={`${item.points} pts`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', marginTop: 18 }}
          onClick={finishExam}
        >
          {isEn ? 'Finish & Grade' : 'Entregar Simulacro'}
        </button>
      </aside>
    </div>
  );
}

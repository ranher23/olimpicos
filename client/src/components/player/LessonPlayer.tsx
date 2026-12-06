import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Heart, Sparkles, Trophy, XCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { LocalizedQuestion, User } from '../../types';
import { MathDiagramSvg } from '../../modules/math/MathDiagramSvg';
import { SpellingExercise } from '../../modules/spelling/SpellingExercise';
import { OliMascot } from '../common/OliMascot';

interface LessonPlayerProps {
  title: string;
  moduleId: number;
  unitId: number | null;
  language: 'es' | 'en';
  mode?: 'practice' | 'contest';
  questions: LocalizedQuestion[];
  onExit: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function LessonPlayer({
  title,
  moduleId,
  unitId,
  language,
  mode = 'practice',
  questions,
  onExit
}: LessonPlayerProps) {
  const { user, updateUserLocal } = useAuth();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [hearts, setHearts] = useState(mode === 'contest' ? 3 : Math.max(3, user?.hearts ?? 5));
  const [startedAt] = useState(() => Date.now());
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resultSummary, setResultSummary] = useState<{
    xpEarned: number;
    newBadges: Array<{ code: string; title: string }>;
  } | null>(null);

  const current = questions[index];
  const progressPct = useMemo(
    () => (questions.length > 0 ? Math.round(((index + (checked ? 1 : 0)) / questions.length) * 100) : 0),
    [index, checked, questions.length]
  );

  if (!current && !finished) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40 }}>
        <h3>No hay ejercicios disponibles en esta unidad todavía.</h3>
        <button className="btn btn-outline" style={{ marginTop: 16 }} onClick={onExit}>
          Volver
        </button>
      </div>
    );
  }

  function handleCheckMcq() {
    if (!selected || checked) return;
    const ok = selected.toUpperCase() === current.answer_key.toUpperCase();
    setChecked(true);
    setIsCorrect(ok);
    if (ok) {
      setCorrectCount((c) => c + 1);
    } else {
      setHearts((h) => Math.max(0, h - 1));
    }
  }

  function handleSpellingResult(ok: boolean) {
    setChecked(true);
    setIsCorrect(ok);
    if (ok) {
      setCorrectCount((c) => c + 1);
    } else {
      setHearts((h) => Math.max(0, h - 1));
    }
  }

  async function handleNext() {
    const outOfLivesInContest = mode === 'contest' && hearts <= 0;
    if (index + 1 >= questions.length || outOfLivesInContest) {
      setFinished(true);
      setSaving(true);
      try {
        const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        const res = await apiRequest<{
          xpEarned: number;
          newBadges: Array<{ code: string; title: string }>;
          user: User;
        }>('/api/progress/attempts', {
          method: 'POST',
          body: JSON.stringify({
            moduleId,
            unitId,
            mode,
            language,
            score: correctCount,
            maxScore: questions.length,
            durationSec,
            heartsRemaining: Math.max(1, hearts)
          })
        });
        updateUserLocal(res.user);
        setResultSummary({ xpEarned: res.xpEarned, newBadges: res.newBadges });
      } catch {
        setResultSummary({ xpEarned: 25, newBadges: [] });
      } finally {
        setSaving(false);
      }
      return;
    }

    setIndex((i) => i + 1);
    setSelected(null);
    setChecked(false);
    setIsCorrect(false);
  }

  if (finished) {
    const pct = Math.round((correctCount / Math.max(1, questions.length)) * 100);
    return (
      <div className="player-shell">
        <div className="card" style={{ textAlign: 'center', padding: '36px 28px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <OliMascot size={92} mood={pct >= 70 ? 'celebrate' : 'happy'} />
          </div>
          <h2 style={{ fontSize: '2rem', color: 'var(--green-dark)' }}>
            {language === 'en' ? 'Session Complete!' : '¡Entrenamiento Completado!'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 6, fontSize: '1.02rem' }}>{title}</p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 14,
              maxWidth: 480,
              margin: '24px auto'
            }}
          >
            <div className="kpi-card" style={{ padding: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                {language === 'en' ? 'ACCURACY' : 'PRECISIÓN'}
              </div>
              <div className="kpi-value" style={{ color: 'var(--green-dark)' }}>
                {pct}%
              </div>
            </div>
            <div className="kpi-card" style={{ padding: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                {language === 'en' ? 'CORRECT' : 'ACIERTOS'}
              </div>
              <div className="kpi-value" style={{ color: 'var(--sky-dark)' }}>
                {correctCount}/{questions.length}
              </div>
            </div>
            <div className="kpi-card" style={{ padding: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>XP</div>
              <div className="kpi-value" style={{ color: 'var(--amber-dark)' }}>
                +{saving ? '...' : resultSummary?.xpEarned ?? 0}
              </div>
            </div>
          </div>

          {resultSummary && resultSummary.newBadges.length > 0 && (
            <div style={{ marginBottom: 22 }}>
              <span className="badge-chip chip-amber" style={{ fontSize: '0.88rem', padding: '7px 14px' }}>
                <Trophy size={15} />{' '}
                {language === 'en' ? 'New Badges:' : '¡Nuevas Medallas!'}{' '}
                {resultSummary.newBadges.map((b) => b.title).join(', ')}
              </span>
            </div>
          )}

          <button className="btn btn-primary btn-lg" onClick={onExit}>
            {language === 'en' ? 'Continue Training' : 'Volver a mi Ruta'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="player-shell">
      <div className="player-header">
        <button className="btn btn-outline btn-sm" onClick={onExit} aria-label="Salir">
          <ArrowLeft size={16} />
        </button>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <span className="badge-chip chip-neutral">
          {index + 1} / {questions.length}
        </span>
        <span className="badge-chip chip-coral">
          <Heart size={15} fill="#EF4444" color="#EF4444" /> {hearts}
        </span>
      </div>

      {current.question_type === 'spelling_audio' ? (
        <SpellingExercise
          key={current.id}
          question={current}
          isContest={mode === 'contest'}
          onResolved={handleSpellingResult}
          onNext={handleNext}
        />
      ) : (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="badge-chip chip-green">
              <Sparkles size={14} /> {current.topic}
            </span>
            <span className="badge-chip chip-amber">
              {current.points} {language === 'en' ? 'pts' : 'puntos'} · {language.toUpperCase()}
            </span>
          </div>

          <h3 style={{ fontSize: '1.28rem', lineHeight: 1.45, marginTop: 14 }}>{current.prompt}</h3>

          <MathDiagramSvg diagram={current.payload.diagram} />

          <div className="options-grid">
            {(current.payload.options || []).map((opt, idx) => {
              const letter = LETTERS[idx];
              const isSelected = selected === letter;
              let stateClass = isSelected ? 'selected' : '';
              if (checked) {
                if (letter === current.answer_key) stateClass = 'correct';
                else if (isSelected && !isCorrect) stateClass = 'wrong';
              }
              return (
                <button
                  key={letter}
                  type="button"
                  disabled={checked}
                  className={`option-btn ${stateClass}`}
                  onClick={() => setSelected(letter)}
                >
                  <span className="option-letter">{letter}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {!checked ? (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 22 }}>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                disabled={!selected}
                onClick={handleCheckMcq}
              >
                {language === 'en' ? 'Check Answer' : 'Comprobar Respuesta'}
              </button>
            </div>
          ) : (
            <div className={`feedback-banner ${isCorrect ? 'ok' : 'err'}`} style={{ marginTop: 20 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                {isCorrect ? <CheckCircle2 size={26} /> : <XCircle size={26} />}
                <div>
                  <strong style={{ fontSize: '1.05rem' }}>
                    {isCorrect
                      ? language === 'en'
                        ? 'Brilliant! Correct answer!'
                        : '¡Excelente! Respuesta correcta'
                      : language === 'en'
                        ? `Correct answer: ${current.answer_key}`
                        : `La respuesta correcta es ${current.answer_key}`}
                  </strong>
                  <p style={{ marginTop: 4, lineHeight: 1.5 }}>{current.explanation}</p>
                </div>
              </div>
              <button
                type="button"
                className={`btn ${isCorrect ? 'btn-primary' : 'btn-coral'}`}
                onClick={handleNext}
              >
                {language === 'en' ? 'Continue' : 'Continuar'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { CheckCircle2, Minus, Plus, RotateCcw, Sparkles, XCircle } from 'lucide-react';

interface AveragesLabProps {
  isEn: boolean;
  onComplete: (score: number, maxScore: number) => void;
}

interface AverageChallenge {
  promptEs: string;
  promptEn: string;
  labels: string[];
  values: number[];
  targetAvg?: number;
  missingIndex?: number;
  answer: number;
  hintEs: string;
  hintEn: string;
  explainEs: string;
  explainEn: string;
}

const AVERAGE_CHALLENGES: AverageChallenge[] = [
  {
    promptEs: 'Calcula el promedio de las 4 barras: 4, 8, 10 y 14.',
    promptEn: 'Find the average of the 4 bars: 4, 8, 10, and 14.',
    labels: ['A', 'B', 'C', 'D'],
    values: [4, 8, 10, 14],
    answer: 9,
    hintEs: 'Suma los 4 valores y divide entre 4.',
    hintEn: 'Add all 4 values and divide by 4.',
    explainEs: '(4 + 8 + 10 + 14) ÷ 4 = 36 ÷ 4 = 9.',
    explainEn: '(4 + 8 + 10 + 14) ÷ 4 = 36 ÷ 4 = 9.'
  },
  {
    promptEs: '¿Qué número falta en la 4ª barra para que el promedio exacto sea 10?',
    promptEn: 'What number is missing in the 4th bar so the exact average is 10?',
    labels: ['P1', 'P2', 'P3', 'P4'],
    values: [7, 11, 8, 14],
    targetAvg: 10,
    missingIndex: 3,
    answer: 14,
    hintEs: 'Para promedio 10 con 4 datos necesitas suma total 4 × 10 = 40.',
    hintEn: 'For average 10 across 4 values you need total sum 4 × 10 = 40.',
    explainEs: '40 − (7 + 11 + 8) = 40 − 26 = 14.',
    explainEn: '40 − (7 + 11 + 8) = 40 − 26 = 14.'
  },
  {
    promptEs: 'El promedio de 5 datos es 12. ¿Cuál es la suma total de los 5 datos?',
    promptEn: 'The average of 5 numbers is 12. What is the total sum of all 5 numbers?',
    labels: ['D1', 'D2', 'D3', 'D4', 'D5'],
    values: [12, 12, 12, 12, 12],
    targetAvg: 12,
    answer: 60,
    hintEs: 'Suma total = Promedio × Cantidad de datos.',
    hintEn: 'Total sum = Average × Count.',
    explainEs: '12 × 5 = 60.',
    explainEn: '12 × 5 = 60.'
  },
  {
    promptEs: 'Las 3 primeras pruebas tienen notas 6, 10 y 8. Si en la 4ª sacas 16, ¿cuál es el nuevo promedio?',
    promptEn: 'Your first 3 quizzes are 6, 10, and 8. If you score 16 on the 4th, what is the new average?',
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    values: [6, 10, 8, 16],
    answer: 10,
    hintEs: 'Suma los 4 puntajes y divide entre 4.',
    hintEn: 'Add all 4 scores and divide by 4.',
    explainEs: '(6 + 10 + 8 + 16) ÷ 4 = 40 ÷ 4 = 10.',
    explainEn: '(6 + 10 + 8 + 16) ÷ 4 = 40 ÷ 4 = 10.'
  },
  {
    promptEs: 'El promedio de 5 puntajes es 14. Si quitamos un puntaje de 22, ¿cuál es el promedio de los 4 restantes?',
    promptEn: 'The average of 5 scores is 14. If we remove a score of 22, what is the average of the remaining 4?',
    labels: ['S1', 'S2', 'S3', 'S4', '−22'],
    values: [12, 12, 12, 12, 22],
    targetAvg: 14,
    answer: 12,
    hintEs: 'Suma inicial = 5 × 14 = 70. Resta 22 y divide entre 4.',
    hintEn: 'Initial sum = 5 × 14 = 70. Subtract 22 and divide by 4.',
    explainEs: '(70 − 22) ÷ 4 = 48 ÷ 4 = 12.',
    explainEn: '(70 − 22) ÷ 4 = 48 ÷ 4 = 12.'
  },
  {
    promptEs: 'Cinco torres tienen 5, 7, 9, 11 y 13 cubos. ¿Cuál es la altura promedio?',
    promptEn: 'Five towers have 5, 7, 9, 11, and 13 cubes. What is the average height?',
    labels: ['T1', 'T2', 'T3', 'T4', 'T5'],
    values: [5, 7, 9, 11, 13],
    answer: 9,
    hintEs: 'En una secuencia espaciada por igual, el promedio es el valor del centro.',
    hintEn: 'In an evenly spaced sequence, the average is the middle value.',
    explainEs: '45 ÷ 5 = 9 (justo el valor central).',
    explainEn: '45 ÷ 5 = 9 (right in the middle).'
  },
  {
    promptEs: 'Para que 5 puntajes promedien 15 (llevando 12, 16, 14 y 13), ¿cuánto debe valer el 5° puntaje?',
    promptEn: 'For 5 scores to average 15 (given 12, 16, 14, and 13), what must the 5th score be?',
    labels: ['E1', 'E2', 'E3', 'E4', 'E5'],
    values: [12, 16, 14, 13, 20],
    targetAvg: 15,
    missingIndex: 4,
    answer: 20,
    hintEs: 'Meta de suma = 5 × 15 = 75.',
    hintEn: 'Target sum = 5 × 15 = 75.',
    explainEs: '75 − (12 + 16 + 14 + 13) = 75 − 55 = 20.',
    explainEn: '75 − (12 + 16 + 14 + 13) = 75 − 55 = 20.'
  },
  {
    promptEs: 'Grupo A (2 niños) promedia 10 pts y Grupo B (3 niños) promedia 15 pts. ¿Cuál es el promedio de los 5 niños juntos?',
    promptEn: 'Group A (2 kids) averages 10 pts and Group B (3 kids) averages 15 pts. What is the combined average of all 5 kids?',
    labels: ['A1', 'A2', 'B1', 'B2', 'B3'],
    values: [10, 10, 15, 15, 15],
    answer: 13,
    hintEs: 'Suma A = 2 × 10 = 20; Suma B = 3 × 15 = 45.',
    hintEn: 'Sum A = 2 × 10 = 20; Sum B = 3 × 15 = 45.',
    explainEs: '(20 + 45) ÷ 5 = 65 ÷ 5 = 13.',
    explainEn: '(20 + 45) ÷ 5 = 65 ÷ 5 = 13.'
  }
];

const BAR_COLORS = ['#38BDF8', '#4ADE80', '#FBBF24', '#F87171', '#A78BFA', '#FB923C'];

export function AveragesLab({ isEn, onComplete }: AveragesLabProps) {
  const [sub, setSub] = useState<'explorer' | 'quiz'>('explorer');

  // Explorer state
  const [bars, setBars] = useState<number[]>([6, 10, 8, 12]);
  const [leveled, setLeveled] = useState(false);

  // Quiz state
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [inputVal, setInputVal] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [finished, setFinished] = useState(false);

  const sum = useMemo(() => bars.reduce((a, b) => a + b, 0), [bars]);
  const avg = useMemo(() => (bars.length > 0 ? sum / bars.length : 0), [sum, bars.length]);
  const avgDisplay = Number.isInteger(avg) ? String(avg) : avg.toFixed(2);
  const maxBar = Math.max(16, ...bars);

  function updateBar(index: number, delta: number) {
    setLeveled(false);
    setBars((prev) => prev.map((v, i) => (i === index ? Math.max(0, Math.min(20, v + delta)) : v)));
  }

  function addBar() {
    if (bars.length >= 6) return;
    setLeveled(false);
    setBars((prev) => [...prev, Math.round(avg) || 8]);
  }

  function removeBar() {
    if (bars.length <= 2) return;
    setLeveled(false);
    setBars((prev) => prev.slice(0, -1));
  }

  const current = AVERAGE_CHALLENGES[step];

  function resetQuiz() {
    setStep(0);
    setScore(0);
    setInputVal('');
    setFeedback(null);
    setFinished(false);
  }

  function handleCheckQuiz() {
    if (!inputVal.trim() || feedback) return;
    const numeric = Number(inputVal.replace(',', '.'));
    const ok = Math.abs(numeric - current.answer) < 0.01;
    const nextScore = score + (ok ? 1 : 0);
    setScore(nextScore);
    setFeedback({
      ok,
      text: ok
        ? isEn
          ? `Correct! ${current.explainEn}`
          : `¡Correcto! ${current.explainEs}`
        : isEn
          ? `Answer: ${current.answer}. ${current.explainEn}`
          : `Respuesta: ${current.answer}. ${current.explainEs}`
    });
    if (step + 1 >= AVERAGE_CHALLENGES.length) {
      setFinished(true);
      onComplete(nextScore, AVERAGE_CHALLENGES.length);
    }
  }

  function handleNext() {
    setStep((s) => s + 1);
    setInputVal('');
    setFeedback(null);
  }

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3>{isEn ? 'Interactive Averages & Bar Leveler Lab' : 'Laboratorio Interactivo de Promedios (Nivelador de Barras)'}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 2 }}>
            {isEn
              ? 'Adjust each tower and click "Level Bars" to see how the average balances surplus and deficit!'
              : 'Ajusta cada barra y pulsa "Nivelar Barras" para ver cómo el promedio reparte lo que sobra hacia lo que falta.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className={`btn btn-sm ${sub === 'explorer' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSub('explorer')}>
            ⚖️ {isEn ? 'Bar Leveler' : 'Nivelador Visual'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${sub === 'quiz' ? 'btn-amber' : 'btn-outline'}`}
            onClick={() => {
              setSub('quiz');
              if (finished) resetQuiz();
            }}
          >
            🎯 {isEn ? `Practice (${AVERAGE_CHALLENGES.length})` : `Retos (${AVERAGE_CHALLENGES.length})`}
          </button>
        </div>
      </div>

      {sub === 'explorer' ? (
        <div className="fraction-grid">
          {/* Interactive Bar Chart with Average Line */}
          <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setBars([4, 8, 9, 11]);
                  setLeveled(false);
                }}
              >
                4, 8, 9, 11
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setBars([5, 7, 9, 11, 13]);
                  setLeveled(false);
                }}
              >
                5, 7, 9, 11, 13
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={addBar} disabled={bars.length >= 6}>
                <Plus size={13} /> {isEn ? 'Add Bar' : 'Agregar'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={removeBar} disabled={bars.length <= 2}>
                <Minus size={13} /> {isEn ? 'Remove' : 'Quitar'}
              </button>
            </div>

            <div
              style={{
                position: 'relative',
                height: 200,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-around',
                padding: '24px 16px 8px',
                background: '#FFFFFF',
                borderRadius: 14,
                border: '2px solid var(--border-soft)'
              }}
            >
              {/* Average dashed balance line */}
              <div
                style={{
                  position: 'absolute',
                  left: 8,
                  right: 8,
                  bottom: `${8 + (avg / maxBar) * 155}px`,
                  borderTop: '3px dashed #EF4444',
                  pointerEvents: 'none',
                  transition: 'bottom 0.25s ease'
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    right: 4,
                    top: -22,
                    background: '#FEE2E2',
                    color: '#B91C1C',
                    fontSize: '0.74rem',
                    fontWeight: 900,
                    padding: '2px 8px',
                    borderRadius: 999
                  }}
                >
                  {isEn ? `Avg = ${avgDisplay}` : `Prom = ${avgDisplay}`}
                </span>
              </div>

              {bars.map((val, i) => {
                const displayVal = leveled ? avg : val;
                const h = Math.max(4, (displayVal / maxBar) * 155);
                const diff = Number((val - avg).toFixed(1));
                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 48 }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 900, marginBottom: 4 }}>
                      {leveled ? avgDisplay : val}
                    </span>
                    <div
                      style={{
                        width: 36,
                        height: `${h}px`,
                        borderRadius: '8px 8px 3px 3px',
                        background: leveled ? '#22C55E' : BAR_COLORS[i % BAR_COLORS.length],
                        border: '2px solid #1E293B',
                        transition: 'height 0.3s ease, background 0.3s ease'
                      }}
                    />
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: diff > 0 ? '#15803D' : diff < 0 ? '#B91C1C' : '#475569', marginTop: 3 }}>
                      {leveled ? '±0' : diff > 0 ? `+${diff}` : `${diff}`}
                    </span>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${leveled ? 'btn-amber' : 'btn-primary'}`}
                onClick={() => setLeveled((v) => !v)}
              >
                ⚖️ {leveled ? (isEn ? 'Show Original Bars' : 'Ver Barras Originales') : isEn ? 'Level Bars to Average!' : '¡Nivelar Barras al Promedio!'}
              </button>
            </div>
          </div>

          {/* Controls + KPIs */}
          <div className="card card-compact" style={{ boxShadow: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <div className="kpi-card" style={{ padding: 10 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                  {isEn ? 'TOTAL SUM' : 'SUMA TOTAL'}
                </div>
                <div className="kpi-value" style={{ fontSize: '1.45rem', color: 'var(--sky-dark)' }}>
                  {sum}
                </div>
              </div>
              <div className="kpi-card" style={{ padding: 10 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                  {isEn ? 'COUNT (n)' : 'DATOS (n)'}
                </div>
                <div className="kpi-value" style={{ fontSize: '1.45rem', color: 'var(--amber-dark)' }}>
                  {bars.length}
                </div>
              </div>
              <div className="kpi-card" style={{ padding: 10 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                  {isEn ? 'AVERAGE' : 'PROMEDIO'}
                </div>
                <div className="kpi-value" style={{ fontSize: '1.45rem', color: 'var(--green-dark)' }}>
                  {avgDisplay}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {bars.map((val, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 800, minWidth: 58, fontSize: '0.86rem' }}>
                    {isEn ? `Bar ${i + 1}` : `Barra ${i + 1}`}
                  </span>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => updateBar(i, -1)}>
                    <Minus size={13} />
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    value={val}
                    onChange={(e) => {
                      setLeveled(false);
                      const next = Number(e.target.value);
                      setBars((prev) => prev.map((v, idx) => (idx === i ? next : v)));
                    }}
                    style={{ flex: 1 }}
                  />
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => updateBar(i, 1)}>
                    <Plus size={13} />
                  </button>
                  <strong style={{ minWidth: 26, textAlign: 'right' }}>{val}</strong>
                </div>
              ))}
            </div>

            <div style={{ padding: 12, borderRadius: 12, background: '#FEF3C7', color: '#92400E', fontSize: '0.85rem', fontWeight: 800 }}>
              {isEn
                ? `Balance Rule: Sum ÷ Count = ${sum} ÷ ${bars.length} = ${avgDisplay}. Notice the surplus (+) above the red line always equals the deficit (−) below it!`
                : `Regla del Equilibrio: Suma ÷ Datos = ${sum} ÷ ${bars.length} = ${avgDisplay}. ¡Lo que sobra (+) arriba de la línea roja siempre compensa lo que falta (−) abajo!`}
            </div>

            <button type="button" className="btn btn-primary btn-sm" onClick={() => onComplete(1, 1)}>
              <Sparkles size={14} /> {isEn ? 'Save Exploration (+XP)' : 'Registrar Práctica (+XP)'}
            </button>
          </div>
        </div>
      ) : (
        /* Mode 2: 8 Interactive Average Challenges */
        <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <span className="badge-chip chip-amber">
              {isEn ? `Challenge ${step + 1} / ${AVERAGE_CHALLENGES.length}` : `Reto ${step + 1} / ${AVERAGE_CHALLENGES.length}`}
            </span>
            <span className="badge-chip chip-green">
              {isEn ? `Score: ${score}` : `Aciertos: ${score}`}
            </span>
          </div>

          <div className="fraction-grid" style={{ alignItems: 'center' }}>
            {/* Visual Bars Preview */}
            <div style={{ background: '#FFFFFF', borderRadius: 14, border: '2px solid var(--border-soft)', padding: 14 }}>
              <div style={{ position: 'relative', height: 150, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', paddingTop: 22 }}>
                {current.targetAvg !== undefined && (
                  <div
                    style={{
                      position: 'absolute',
                      left: 6,
                      right: 6,
                      bottom: `${(current.targetAvg / Math.max(20, ...current.values)) * 120}px`,
                      borderTop: '2.5px dashed #EF4444'
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        right: 0,
                        top: -20,
                        background: '#FEE2E2',
                        color: '#B91C1C',
                        fontSize: '0.72rem',
                        fontWeight: 900,
                        padding: '1px 7px',
                        borderRadius: 999
                      }}
                    >
                      {isEn ? `Avg = ${current.targetAvg}` : `Prom = ${current.targetAvg}`}
                    </span>
                  </div>
                )}
                {current.values.map((v, i) => {
                  const isMissing = current.missingIndex === i && !feedback;
                  const maxV = Math.max(20, ...current.values);
                  const h = isMissing ? 62 : Math.max(10, (v / maxV) * 120);
                  return (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.8rem', marginBottom: 3, color: isMissing ? '#B45309' : '#0F172A' }}>
                        {isMissing ? '?' : v}
                      </strong>
                      <div
                        style={{
                          width: 32,
                          height: `${h}px`,
                          borderRadius: '6px 6px 2px 2px',
                          background: isMissing ? '#FEF3C7' : BAR_COLORS[i % BAR_COLORS.length],
                          border: isMissing ? '2.5px dashed #D97706' : '2px solid #1E293B'
                        }}
                      />
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#475569', marginTop: 4 }}>
                        {current.labels[i]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h4 style={{ fontSize: '1.15rem' }}>{isEn ? current.promptEn : current.promptEs}</h4>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                💡 {isEn ? current.hintEn : current.hintEs}
              </p>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="number"
                  step="any"
                  className="form-input"
                  style={{ width: 130 }}
                  placeholder={isEn ? 'Your answer' : 'Tu respuesta'}
                  value={inputVal}
                  disabled={Boolean(feedback)}
                  onChange={(e) => setInputVal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCheckQuiz();
                  }}
                />

                {!feedback ? (
                  <button type="button" className="btn btn-primary" disabled={!inputVal.trim()} onClick={handleCheckQuiz}>
                    {isEn ? 'Check' : 'Verificar'}
                  </button>
                ) : !finished ? (
                  <button type="button" className="btn btn-sky" onClick={handleNext}>
                    {isEn ? 'Next Challenge →' : 'Siguiente Reto →'}
                  </button>
                ) : (
                  <button type="button" className="btn btn-amber" onClick={resetQuiz}>
                    <RotateCcw size={15} /> {isEn ? 'Play Again' : 'Repetir Retos'}
                  </button>
                )}
              </div>

              {feedback && (
                <div className={`feedback-banner ${feedback.ok ? 'ok' : 'err'}`}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
                    {feedback.ok ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                    {feedback.text}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';

interface PercentagesLabProps {
  isEn: boolean;
  onComplete: (score: number, maxScore: number) => void;
}

interface PercentChallenge {
  kind: 'part' | 'discount' | 'markup' | 'find_pct' | 'find_total' | 'successive';
  promptEs: string;
  promptEn: string;
  gridPct: number;
  baseValue: number;
  answer: number;
  unitSuffix: string;
  hintEs: string;
  hintEn: string;
  explainEs: string;
  explainEn: string;
}

const PERCENT_CHALLENGES: PercentChallenge[] = [
  {
    kind: 'part',
    promptEs: '¿Cuánto es el 25% de 80?',
    promptEn: 'What is 25% of 80?',
    gridPct: 25,
    baseValue: 80,
    answer: 20,
    unitSuffix: '',
    hintEs: '25% equivale a 1/4 del total.',
    hintEn: '25% equals 1/4 of the total.',
    explainEs: '25% de 80 = 80 ÷ 4 = 20.',
    explainEn: '25% of 80 = 80 ÷ 4 = 20.'
  },
  {
    kind: 'part',
    promptEs: 'Calcula el 15% de 200.',
    promptEn: 'Calculate 15% of 200.',
    gridPct: 15,
    baseValue: 200,
    answer: 30,
    unitSuffix: '',
    hintEs: '10% de 200 es 20, y 5% es la mitad (10).',
    hintEn: '10% of 200 is 20, and 5% is half of that (10).',
    explainEs: '10% (20) + 5% (10) = 30.',
    explainEn: '10% (20) + 5% (10) = 30.'
  },
  {
    kind: 'discount',
    promptEs: 'Un libro cuesta $50 y tiene 20% de descuento. ¿Cuánto pagas al final ($)?',
    promptEn: 'A book costs $50 and is 20% off. How much do you pay ($)?',
    gridPct: 80,
    baseValue: 50,
    answer: 40,
    unitSuffix: '$',
    hintEs: 'Resta el 20% de 50 (= 10) al precio original.',
    hintEn: 'Subtract 20% of 50 (= 10) from the original price.',
    explainEs: 'Descuento = $10 → Precio final = $50 − $10 = $40.',
    explainEn: 'Discount = $10 → Final price = $50 − $10 = $40.'
  },
  {
    kind: 'markup',
    promptEs: 'Un equipo tenía 40 puntos y aumentó su puntaje un 30%. ¿Cuántos puntos tiene ahora?',
    promptEn: 'A team had 40 points and increased its score by 30%. How many points does it have now?',
    gridPct: 30,
    baseValue: 40,
    answer: 52,
    unitSuffix: '',
    hintEs: '10% de 40 es 4, así que 30% es 12.',
    hintEn: '10% of 40 is 4, so 30% is 12.',
    explainEs: '40 + 12 = 52 puntos.',
    explainEn: '40 + 12 = 52 points.'
  },
  {
    kind: 'find_pct',
    promptEs: 'Acertaste 18 de 24 preguntas. ¿Qué porcentaje (%) acertaste?',
    promptEn: 'You got 18 out of 24 questions right. What percentage (%) is that?',
    gridPct: 75,
    baseValue: 24,
    answer: 75,
    unitSuffix: '%',
    hintEs: 'Simplifica 18/24 dividiendo entre 6.',
    hintEn: 'Simplify 18/24 by dividing by 6.',
    explainEs: '18/24 = 3/4 = 75%.',
    explainEn: '18/24 = 3/4 = 75%.'
  },
  {
    kind: 'find_total',
    promptEs: 'El 20% de una caja de fichas son 14 fichas. ¿Cuántas fichas tiene la caja en total?',
    promptEn: '20% of a box of tiles is 14 tiles. How many tiles are in the whole box?',
    gridPct: 20,
    baseValue: 70,
    answer: 70,
    unitSuffix: '',
    hintEs: '20% cabe 5 veces en el 100%.',
    hintEn: '20% fits 5 times into 100%.',
    explainEs: '14 × 5 = 70 fichas en total.',
    explainEn: '14 × 5 = 70 tiles in total.'
  },
  {
    kind: 'discount',
    promptEs: 'Una chaqueta de $120 tiene 35% de descuento. ¿Cuál es el precio rebajado ($)?',
    promptEn: 'A $120 jacket has a 35% discount. What is the sale price ($)?',
    gridPct: 65,
    baseValue: 120,
    answer: 78,
    unitSuffix: '$',
    hintEs: '35% de 120 = 30% (36) + 5% (6) = 42.',
    hintEn: '35% of 120 = 30% (36) + 5% (6) = 42.',
    explainEs: '$120 − $42 = $78.',
    explainEn: '$120 − $42 = $78.'
  },
  {
    kind: 'successive',
    promptEs: 'Un artículo de $100 sube 10% y luego baja 10%. ¿Cuál es su precio final ($)?',
    promptEn: 'A $100 item increases by 10% and then drops by 10%. What is its final price ($)?',
    gridPct: 99,
    baseValue: 100,
    answer: 99,
    unitSuffix: '$',
    hintEs: 'Primero llega a $110, luego quita el 10% de $110.',
    hintEn: 'First it becomes $110, then subtract 10% of $110.',
    explainEs: '$100 → $110 → $110 − $11 = $99 (¡baja 1%!).',
    explainEn: '$100 → $110 → $110 − $11 = $99 (1% lower!).'
  }
];

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

export function PercentagesLab({ isEn, onComplete }: PercentagesLabProps) {
  const [sub, setSub] = useState<'explorer' | 'quiz'>('explorer');

  // Explorer state
  const [percent, setPercent] = useState(25);
  const [baseAmount, setBaseAmount] = useState(120);
  const [calcMode, setCalcMode] = useState<'part' | 'discount' | 'markup'>('part');

  // Quiz state
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [inputVal, setInputVal] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [finished, setFinished] = useState(false);

  const partValue = useMemo(() => Number(((percent / 100) * baseAmount).toFixed(2)), [percent, baseAmount]);
  const finalValue = useMemo(() => {
    if (calcMode === 'discount') return Number((baseAmount - partValue).toFixed(2));
    if (calcMode === 'markup') return Number((baseAmount + partValue).toFixed(2));
    return partValue;
  }, [calcMode, baseAmount, partValue]);

  const g = gcd(percent, 100);
  const simpNum = percent / g;
  const simpDen = 100 / g;

  const current = PERCENT_CHALLENGES[step];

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
          : `¡Exacto! ${current.explainEs}`
        : isEn
          ? `Answer: ${current.answer}${current.unitSuffix}. ${current.explainEn}`
          : `Respuesta: ${current.answer}${current.unitSuffix}. ${current.explainEs}`
    });
    if (step + 1 >= PERCENT_CHALLENGES.length) {
      setFinished(true);
      onComplete(nextScore, PERCENT_CHALLENGES.length);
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
          <h3>{isEn ? 'Interactive Percentages & 100-Grid Lab' : 'Laboratorio Interactivo de Porcentajes (Cuadrícula de 100)'}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 2 }}>
            {isEn
              ? 'Click any square in the 10×10 grid to see fractions, decimals, discounts, and markups instantly.'
              : 'Haz clic en la cuadrícula de 100 para ver equivalencias con fracciones, decimales, descuentos y aumentos al instante.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className={`btn btn-sm ${sub === 'explorer' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSub('explorer')}>
            💯 {isEn ? 'Visual Explorer' : 'Explorador 100'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${sub === 'quiz' ? 'btn-amber' : 'btn-outline'}`}
            onClick={() => {
              setSub('quiz');
              if (finished) resetQuiz();
            }}
          >
            🎯 {isEn ? `Practice (${PERCENT_CHALLENGES.length})` : `Retos (${PERCENT_CHALLENGES.length})`}
          </button>
        </div>
      </div>

      {sub === 'explorer' ? (
        <div className="fraction-grid">
          {/* Interactive 10x10 Grid */}
          <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {[10, 20, 25, 35, 50, 75, 80].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`btn btn-sm ${percent === preset ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setPercent(preset)}
                >
                  {preset}%
                </button>
              ))}
            </div>

            <div
              style={{
                display: 'inline-grid',
                gridTemplateColumns: 'repeat(10, 24px)',
                gap: 3,
                padding: 10,
                background: '#FFFFFF',
                borderRadius: 14,
                border: '2px solid var(--border-soft)'
              }}
            >
              {Array.from({ length: 100 }).map((_, idx) => {
                const filled = idx < percent;
                const fillColor =
                  calcMode === 'discount' ? '#F87171' : calcMode === 'markup' ? '#0EA5E9' : '#22C55E';
                return (
                  <button
                    key={idx}
                    type="button"
                    title={`${idx + 1}%`}
                    onClick={() => setPercent(idx + 1 === percent ? idx : idx + 1)}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 4,
                      border: '1px solid #CBD5E1',
                      background: filled ? fillColor : '#F1F5F9',
                      cursor: 'pointer',
                      padding: 0,
                      transition: 'background 0.12s ease'
                    }}
                  />
                );
              })}
            </div>

            <div style={{ marginTop: 12, maxWidth: 280, marginInline: 'auto' }}>
              <label className="form-label" style={{ display: 'block' }}>
                {isEn ? `Percentage: ${percent}%` : `Porcentaje: ${percent}%`}
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={percent}
                  onChange={(e) => setPercent(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </label>
            </div>
          </div>

          {/* Live Conversions & Discount / Markup Simulator */}
          <div className="card card-compact" style={{ boxShadow: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <div className="kpi-card" style={{ padding: 10 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                  {isEn ? 'PERCENT' : 'PORCENTAJE'}
                </div>
                <div className="kpi-value" style={{ fontSize: '1.45rem', color: 'var(--green-dark)' }}>
                  {percent}%
                </div>
              </div>
              <div className="kpi-card" style={{ padding: 10 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                  {isEn ? 'FRACTION' : 'FRACCIÓN'}
                </div>
                <div className="kpi-value" style={{ fontSize: '1.45rem', color: 'var(--sky-dark)' }}>
                  {simpNum}/{simpDen}
                </div>
              </div>
              <div className="kpi-card" style={{ padding: 10 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                  {isEn ? 'DECIMAL' : 'DECIMAL'}
                </div>
                <div className="kpi-value" style={{ fontSize: '1.45rem', color: 'var(--amber-dark)' }}>
                  {(percent / 100).toFixed(2)}
                </div>
              </div>
            </div>

            <div>
              <div className="form-label" style={{ marginBottom: 6 }}>
                {isEn ? 'Mode:' : 'Modo de cálculo:'}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${calcMode === 'part' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setCalcMode('part')}
                >
                  {isEn ? 'Part of Total' : 'Parte del Total'}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${calcMode === 'discount' ? 'btn-coral' : 'btn-outline'}`}
                  onClick={() => setCalcMode('discount')}
                >
                  {isEn ? 'Discount (−%)' : 'Descuento (−%)'}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${calcMode === 'markup' ? 'btn-sky' : 'btn-outline'}`}
                  onClick={() => setCalcMode('markup')}
                >
                  {isEn ? 'Increase (+%)' : 'Aumento (+%)'}
                </button>
              </div>
            </div>

            <div>
              <div className="form-label" style={{ marginBottom: 6 }}>
                {isEn ? `Base quantity / price: ${baseAmount}` : `Cantidad o precio base: ${baseAmount}`}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                {[40, 50, 80, 100, 120, 200, 250].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`btn btn-sm ${baseAmount === v ? 'btn-amber' : 'btn-outline'}`}
                    onClick={() => setBaseAmount(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={10}
                max={400}
                step={10}
                value={baseAmount}
                onChange={(e) => setBaseAmount(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>

            <div style={{ padding: 14, borderRadius: 14, background: '#F0FDF4', border: '2px solid #86EFAC' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#15803D' }}>
                {calcMode === 'part'
                  ? isEn
                    ? `${percent}% of ${baseAmount}`
                    : `${percent}% de ${baseAmount}`
                  : calcMode === 'discount'
                    ? isEn
                      ? `${baseAmount} with ${percent}% discount (−${partValue})`
                      : `${baseAmount} con ${percent}% de descuento (−${partValue})`
                    : isEn
                      ? `${baseAmount} with ${percent}% increase (+${partValue})`
                      : `${baseAmount} con ${percent}% de aumento (+${partValue})`}
              </div>
              <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#14532D', marginTop: 2 }}>
                = {finalValue}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                {calcMode === 'discount'
                  ? isEn
                    ? `Shortcut: you pay ${100 - percent}% of ${baseAmount} = ${finalValue}.`
                    : `Atajo olímpico: pagas el ${100 - percent}% de ${baseAmount} = ${finalValue}.`
                  : calcMode === 'markup'
                    ? isEn
                      ? `Shortcut: you have ${100 + percent}% of ${baseAmount} = ${finalValue}.`
                      : `Atajo olímpico: obtienes el ${100 + percent}% de ${baseAmount} = ${finalValue}.`
                    : isEn
                      ? `Formula: (${percent} × ${baseAmount}) ÷ 100 = ${partValue}.`
                      : `Fórmula: (${percent} × ${baseAmount}) ÷ 100 = ${partValue}.`}
              </div>
            </div>

            <button type="button" className="btn btn-primary btn-sm" onClick={() => onComplete(1, 1)}>
              <Sparkles size={14} /> {isEn ? 'Save Exploration (+XP)' : 'Registrar Práctica (+XP)'}
            </button>
          </div>
        </div>
      ) : (
        /* Mode 2: 8 Interactive Percentage Challenges */
        <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <span className="badge-chip chip-amber">
              {isEn ? `Challenge ${step + 1} / ${PERCENT_CHALLENGES.length}` : `Reto ${step + 1} / ${PERCENT_CHALLENGES.length}`}
            </span>
            <span className="badge-chip chip-green">
              {isEn ? `Score: ${score}` : `Aciertos: ${score}`}
            </span>
          </div>

          <div className="fraction-grid" style={{ alignItems: 'center' }}>
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  display: 'inline-grid',
                  gridTemplateColumns: 'repeat(10, 18px)',
                  gap: 2,
                  padding: 8,
                  background: '#FFFFFF',
                  borderRadius: 12,
                  border: '2px solid var(--border-soft)'
                }}
              >
                {Array.from({ length: 100 }).map((_, idx) => (
                  <div
                    key={idx}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 3,
                      background: idx < current.gridPct ? '#22C55E' : '#E2E8F0'
                    }}
                  />
                ))}
              </div>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-muted)', marginTop: 6 }}>
                {isEn ? `Visual cue: ${current.gridPct}% shaded` : `Guía visual: ${current.gridPct}% sombreado`}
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
                {current.unitSuffix && <strong style={{ fontSize: '1.1rem' }}>{current.unitSuffix}</strong>}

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

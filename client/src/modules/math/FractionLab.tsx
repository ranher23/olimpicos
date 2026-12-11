import { useMemo, useState } from 'react';
import { CheckCircle2, Compass, Plus, Minus, Sparkles, Trophy, XCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { User } from '../../types';

type LabMode = 'explorer' | 'build' | 'equivalent' | 'compare' | 'operate';

interface FractionLabProps {
  moduleId: number;
  language: 'es' | 'en';
  onLanguageChange: (lang: 'es' | 'en') => void;
}

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

function simplify(n: number, d: number): [number, number] {
  if (n === 0) return [0, 1];
  const g = gcd(n, d);
  return [n / g, d / g];
}

function FractionPie({
  num,
  den,
  color = '#22C55E',
  onSliceClick
}: {
  num: number;
  den: number;
  color?: string;
  onSliceClick?: (sliceIndex: number) => void;
}) {
  const cx = 80;
  const cy = 80;
  const r = 68;

  const slices = Array.from({ length: den }).map((_, idx) => {
    const startAngle = (idx / den) * 2 * Math.PI - Math.PI / 2;
    const endAngle = ((idx + 1) / den) * 2 * Math.PI - Math.PI / 2;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
    const d =
      den === 1
        ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
        : `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    const filled = idx < num;
    return (
      <path
        key={idx}
        d={d}
        fill={filled ? color : '#FFFFFF'}
        stroke="#1E293B"
        strokeWidth="2.5"
        style={{ cursor: onSliceClick ? 'pointer' : 'default', transition: 'fill 0.18s ease' }}
        onClick={() => onSliceClick?.(idx)}
      />
    );
  });

  return (
    <svg width="160" height="160" viewBox="0 0 160 160">
      {slices}
    </svg>
  );
}

interface BuildChallenge {
  targetNum: number;
  targetDen: number;
  hintEs: string;
  hintEn: string;
}

const BUILD_CHALLENGES: BuildChallenge[] = [
  { targetNum: 3, targetDen: 4, hintEs: 'Divide en 4 partes iguales y colorea 3.', hintEn: 'Split into 4 equal parts and shade 3.' },
  { targetNum: 5, targetDen: 8, hintEs: 'Necesitas 5 octavos de la barra.', hintEn: 'Shade 5 out of 8 equal slices.' },
  { targetNum: 2, targetDen: 3, hintEs: 'Colorea dos tercios del círculo.', hintEn: 'Shade two thirds of the circle.' },
  { targetNum: 4, targetDen: 6, hintEs: 'Cuatro sextos equivale también a 2/3.', hintEn: 'Four sixths is also equivalent to 2/3.' },
  { targetNum: 3, targetDen: 5, hintEs: 'Colorea 3 de las 5 partes iguales (60%).', hintEn: 'Shade 3 out of 5 equal parts (60%).' },
  { targetNum: 7, targetDen: 10, hintEs: 'Siete décimos equivale a 70%.', hintEn: 'Seven tenths equals 70%.' },
  { targetNum: 5, targetDen: 6, hintEs: 'Deja solo 1 sexto sin colorear.', hintEn: 'Leave just 1 sixth unshaded.' },
  { targetNum: 7, targetDen: 12, hintEs: 'Colorea 7 de las 12 partes iguales.', hintEn: 'Shade 7 out of 12 equal slices.' }
];

const EQUIV_CHALLENGES = [
  { baseNum: 1, baseDen: 2, targetDen: 6, answerNum: 3 },
  { baseNum: 2, baseDen: 3, targetDen: 9, answerNum: 6 },
  { baseNum: 3, baseDen: 4, targetDen: 8, answerNum: 6 },
  { baseNum: 2, baseDen: 5, targetDen: 10, answerNum: 4 },
  { baseNum: 3, baseDen: 5, targetDen: 15, answerNum: 9 },
  { baseNum: 1, baseDen: 4, targetDen: 12, answerNum: 3 },
  { baseNum: 5, baseDen: 6, targetDen: 12, answerNum: 10 },
  { baseNum: 4, baseDen: 7, targetDen: 14, answerNum: 8 }
];

const COMPARE_CHALLENGES = [
  { aNum: 2, aDen: 3, bNum: 3, bDen: 5 },
  { aNum: 3, aDen: 6, bNum: 2, bDen: 4 },
  { aNum: 4, aDen: 7, bNum: 5, bDen: 8 },
  { aNum: 5, aDen: 6, bNum: 7, bDen: 9 },
  { aNum: 3, aDen: 4, bNum: 7, bDen: 10 },
  { aNum: 4, aDen: 6, bNum: 6, bDen: 9 },
  { aNum: 5, aDen: 12, bNum: 1, bDen: 2 },
  { aNum: 7, aDen: 8, bNum: 5, bDen: 6 }
];

const OPERATE_CHALLENGES = [
  { aNum: 1, aDen: 4, bNum: 2, bDen: 4, op: '+' as const, ansNum: 3, ansDen: 4 },
  { aNum: 1, aDen: 2, bNum: 1, bDen: 4, op: '+' as const, ansNum: 3, ansDen: 4 },
  { aNum: 5, aDen: 6, bNum: 1, bDen: 3, op: '-' as const, ansNum: 1, ansDen: 2 },
  { aNum: 2, aDen: 3, bNum: 1, bDen: 6, op: '+' as const, ansNum: 5, ansDen: 6 },
  { aNum: 3, aDen: 4, bNum: 1, bDen: 8, op: '-' as const, ansNum: 5, ansDen: 8 },
  { aNum: 2, aDen: 5, bNum: 3, bDen: 10, op: '+' as const, ansNum: 7, ansDen: 10 },
  { aNum: 7, aDen: 8, bNum: 1, bDen: 4, op: '-' as const, ansNum: 5, ansDen: 8 },
  { aNum: 1, aDen: 3, bNum: 1, bDen: 4, op: '+' as const, ansNum: 7, ansDen: 12 }
];

export function FractionLab({ moduleId, language, onLanguageChange }: FractionLabProps) {
  const { updateUserLocal } = useAuth();
  const isEn = language === 'en';
  const [mode, setMode] = useState<LabMode>('explorer');

  // Explorer state
  const [numA, setNumA] = useState(2);
  const [denA, setDenA] = useState(4);
  const [numB, setNumB] = useState(3);
  const [denB, setDenB] = useState(6);

  // Interactive challenge state
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [buildShaded, setBuildShaded] = useState(0);
  const [equivInput, setEquivInput] = useState('');
  const [opNumInput, setOpNumInput] = useState('');
  const [opDenInput, setOpDenInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [xpBanner, setXpBanner] = useState<string | null>(null);

  const relation = useMemo(() => {
    const left = numA * denB;
    const right = numB * denA;
    if (left === right) return '=';
    return left > right ? '>' : '<';
  }, [numA, denA, numB, denB]);

  const [simpA_n, simpA_d] = simplify(numA, denA);
  const [simpB_n, simpB_d] = simplify(numB, denB);

  function resetChallenge(nextMode: LabMode) {
    setMode(nextMode);
    setStep(0);
    setScore(0);
    setBuildShaded(0);
    setEquivInput('');
    setOpNumInput('');
    setOpDenInput('');
    setFeedback(null);
    setXpBanner(null);
  }

  async function recordLabCompletion(finalScore: number, total: number) {
    try {
      const res = await apiRequest<{ xpEarned: number; user: User }>('/api/progress/attempts', {
        method: 'POST',
        body: JSON.stringify({
          moduleId,
          unitId: null,
          mode: 'lab',
          language,
          score: finalScore,
          maxScore: total,
          durationSec: 90,
          details: { labTopic: 'fractions', subMode: mode }
        })
      });
      updateUserLocal(res.user);
      setXpBanner(
        isEn
          ? `Lab Complete! +${res.xpEarned} XP earned (${finalScore}/${total})`
          : `¡Laboratorio completado! Ganaste +${res.xpEarned} XP (${finalScore}/${total})`
      );
    } catch {
      // ignore offline error
    }
  }

  function advanceOrFinish(wasCorrect: boolean, totalSteps: number) {
    const nextScore = score + (wasCorrect ? 1 : 0);
    setScore(nextScore);
    if (step + 1 >= totalSteps) {
      recordLabCompletion(nextScore, totalSteps);
    }
  }

  function nextStep() {
    setStep((s) => s + 1);
    setBuildShaded(0);
    setEquivInput('');
    setOpNumInput('');
    setOpDenInput('');
    setFeedback(null);
  }

  const currentBuild = BUILD_CHALLENGES[step % BUILD_CHALLENGES.length];
  const currentEquiv = EQUIV_CHALLENGES[step % EQUIV_CHALLENGES.length];
  const currentCompare = COMPARE_CHALLENGES[step % COMPARE_CHALLENGES.length];
  const currentOp = OPERATE_CHALLENGES[step % OPERATE_CHALLENGES.length];

  return (
    <div>
      <div className="module-banner banner-sky">
        <div>
          <span className="badge-chip" style={{ background: 'rgba(255,255,255,0.22)', color: '#fff', marginBottom: 8 }}>
            <Compass size={14} /> {isEn ? 'Interactive Theory Lab' : 'Laboratorio Teórico Interactivo'}
          </span>
          <h2 style={{ fontSize: '1.85rem' }}>
            {isEn ? 'Visual Fractions Lab' : 'Laboratorio Interactivo de Fracciones'}
          </h2>
          <p style={{ opacity: 0.94, marginTop: 4 }}>
            {isEn
              ? 'Manipulate pies, bars, and number lines to master fractions before your Olympiad!'
              : 'Manipula pasteles, barras y rectas numéricas para dominar fracciones antes de tu Olimpiada.'}
          </p>
        </div>

        <div className="lang-toggle" style={{ background: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.35)' }}>
          <button
            type="button"
            className={`lang-btn ${language === 'es' ? 'active' : ''}`}
            style={language !== 'es' ? { color: '#fff' } : undefined}
            onClick={() => onLanguageChange('es')}
          >
            🇪🇸 Español
          </button>
          <button
            type="button"
            className={`lang-btn ${language === 'en' ? 'active' : ''}`}
            style={language !== 'en' ? { color: '#fff' } : undefined}
            onClick={() => onLanguageChange('en')}
          >
            🇺🇸 English
          </button>
        </div>
      </div>

      <div className="sub-tabs">
        <button className={`sub-tab ${mode === 'explorer' ? 'active' : ''}`} onClick={() => resetChallenge('explorer')}>
          {isEn ? '1. Visual Explorer' : '1. Explorador Visual'}
        </button>
        <button className={`sub-tab ${mode === 'build' ? 'active' : ''}`} onClick={() => resetChallenge('build')}>
          {isEn ? '2. Build Fractions' : '2. Construye la Fracción'}
        </button>
        <button className={`sub-tab ${mode === 'equivalent' ? 'active' : ''}`} onClick={() => resetChallenge('equivalent')}>
          {isEn ? '3. Equivalents' : '3. Equivalentes'}
        </button>
        <button className={`sub-tab ${mode === 'compare' ? 'active' : ''}`} onClick={() => resetChallenge('compare')}>
          {isEn ? '4. Compare (< = >)' : '4. Compara (< = >)'}
        </button>
        <button className={`sub-tab ${mode === 'operate' ? 'active' : ''}`} onClick={() => resetChallenge('operate')}>
          {isEn ? '5. Add & Subtract' : '5. Suma y Resta'}
        </button>
      </div>

      {xpBanner && (
        <div className="success-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={18} /> {xpBanner}
          </span>
          <button className="btn btn-primary btn-sm" onClick={() => resetChallenge(mode)}>
            {isEn ? 'Play Again' : 'Practicar de nuevo'}
          </button>
        </div>
      )}

      {/* ================= MODE 1: VISUAL EXPLORER ================= */}
      {mode === 'explorer' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="fraction-grid">
            {/* Fraction A */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>{isEn ? 'Fraction A' : 'Fracción A'}</h3>
                <span className="badge-chip chip-green">
                  {simpA_n}/{simpA_d} · {Math.round((numA / denA) * 100)}%
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', margin: '18px 0', flexWrap: 'wrap', gap: 16 }}>
                <FractionPie num={numA} den={denA} color="#22C55E" />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                    {isEn ? 'NUMERATOR' : 'NUMERADOR'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', margin: '6px 0' }}>
                    <button className="btn btn-outline btn-sm" onClick={() => setNumA((n) => Math.max(0, n - 1))}>
                      <Minus size={14} />
                    </button>
                    <strong style={{ fontSize: '1.8rem', minWidth: 32 }}>{numA}</strong>
                    <button className="btn btn-outline btn-sm" onClick={() => setNumA((n) => Math.min(denA, n + 1))}>
                      <Plus size={14} />
                    </button>
                  </div>
                  <div style={{ height: 3, background: 'var(--text-primary)', margin: '6px 0' }} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', margin: '6px 0' }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        const nextD = Math.max(1, denA - 1);
                        setDenA(nextD);
                        setNumA((n) => Math.min(n, nextD));
                      }}
                    >
                      <Minus size={14} />
                    </button>
                    <strong style={{ fontSize: '1.8rem', minWidth: 32 }}>{denA}</strong>
                    <button className="btn btn-outline btn-sm" onClick={() => setDenA((d) => Math.min(12, d + 1))}>
                      <Plus size={14} />
                    </button>
                  </div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                    {isEn ? 'DENOMINATOR' : 'DENOMINADOR'}
                  </div>
                </div>
              </div>
              <div className="fraction-bar-visual">
                {Array.from({ length: denA }).map((_, i) => (
                  <div
                    key={i}
                    className={`fraction-bar-segment ${i < numA ? 'filled' : ''}`}
                    onClick={() => setNumA(i + 1 === numA ? i : i + 1)}
                    title={`${i + 1}/${denA}`}
                  />
                ))}
              </div>
            </div>

            {/* Fraction B */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>{isEn ? 'Fraction B' : 'Fracción B'}</h3>
                <span className="badge-chip chip-sky">
                  {simpB_n}/{simpB_d} · {Math.round((numB / denB) * 100)}%
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', margin: '18px 0', flexWrap: 'wrap', gap: 16 }}>
                <FractionPie num={numB} den={denB} color="#0EA5E9" />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                    {isEn ? 'NUMERATOR' : 'NUMERADOR'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', margin: '6px 0' }}>
                    <button className="btn btn-outline btn-sm" onClick={() => setNumB((n) => Math.max(0, n - 1))}>
                      <Minus size={14} />
                    </button>
                    <strong style={{ fontSize: '1.8rem', minWidth: 32 }}>{numB}</strong>
                    <button className="btn btn-outline btn-sm" onClick={() => setNumB((n) => Math.min(denB, n + 1))}>
                      <Plus size={14} />
                    </button>
                  </div>
                  <div style={{ height: 3, background: 'var(--text-primary)', margin: '6px 0' }} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', margin: '6px 0' }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        const nextD = Math.max(1, denB - 1);
                        setDenB(nextD);
                        setNumB((n) => Math.min(n, nextD));
                      }}
                    >
                      <Minus size={14} />
                    </button>
                    <strong style={{ fontSize: '1.8rem', minWidth: 32 }}>{denB}</strong>
                    <button className="btn btn-outline btn-sm" onClick={() => setDenB((d) => Math.min(12, d + 1))}>
                      <Plus size={14} />
                    </button>
                  </div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                    {isEn ? 'DENOMINATOR' : 'DENOMINADOR'}
                  </div>
                </div>
              </div>
              <div className="fraction-bar-visual">
                {Array.from({ length: denB }).map((_, i) => (
                  <div
                    key={i}
                    className={`fraction-bar-segment ${i < numB ? 'filled-b' : ''}`}
                    onClick={() => setNumB(i + 1 === numB ? i : i + 1)}
                    title={`${i + 1}/${denB}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Live Number Line & Equivalence Verdict */}
          <div className="card" style={{ textAlign: 'center' }}>
            <h3 style={{ fontSize: '1.45rem' }}>
              <span style={{ color: 'var(--green-dark)' }}>
                {numA}/{denA}
              </span>{' '}
              <span className="badge-chip chip-amber" style={{ fontSize: '1.2rem', padding: '4px 16px' }}>
                {relation}
              </span>{' '}
              <span style={{ color: 'var(--sky-dark)' }}>
                {numB}/{denB}
              </span>
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              {relation === '='
                ? isEn
                  ? 'Awesome! They are equivalent fractions — they land on the exact same point on the number line.'
                  : '¡Genial! Son fracciones equivalentes: ocupan el mismo punto exacto en la recta numérica.'
                : isEn
                  ? `Cross-multiplication check: ${numA} × ${denB} = ${numA * denB} ${relation} ${numB} × ${denA} = ${numB * denA}`
                  : `Producto cruzado: ${numA} × ${denB} = ${numA * denB} ${relation} ${numB} × ${denA} = ${numB * denA}`}
            </p>

            {/* Number Line 0 -> 1 */}
            <div style={{ position: 'relative', maxWidth: 640, margin: '28px auto 12px', padding: '18px 0' }}>
              <div style={{ height: 6, background: 'var(--border-strong)', borderRadius: 999 }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontWeight: 800, color: 'var(--text-muted)' }}>
                <span>0</span>
                <span>1/2 (0.5)</span>
                <span>1</span>
              </div>
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: `${(numA / denA) * 100}%`,
                  transform: 'translateX(-50%)'
                }}
              >
                <div className="badge-chip chip-green">
                  A ({numA}/{denA})
                </div>
              </div>
              <div
                style={{
                  position: 'absolute',
                  bottom: 24,
                  left: `${(numB / denB) * 100}%`,
                  transform: 'translateX(-50%)'
                }}
              >
                <div className="badge-chip chip-sky">
                  B ({numB}/{denB})
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODE 2: BUILD FRACTIONS ================= */}
      {mode === 'build' && !xpBanner && (
        <div className="card" style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
          <span className="badge-chip chip-sky">
            {isEn ? `Challenge ${step + 1} of ${BUILD_CHALLENGES.length}` : `Reto ${step + 1} de ${BUILD_CHALLENGES.length}`}
          </span>
          <h3 style={{ fontSize: '1.5rem', marginTop: 12 }}>
            {isEn
              ? `Click slices to build the fraction ${currentBuild.targetNum}/${currentBuild.targetDen}`
              : `Haz clic en las porciones para construir ${currentBuild.targetNum}/${currentBuild.targetDen}`}
          </h3>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
            {isEn ? currentBuild.hintEn : currentBuild.hintEs}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', margin: '22px 0' }}>
            <FractionPie
              num={buildShaded}
              den={currentBuild.targetDen}
              color="#22C55E"
              onSliceClick={(idx) => {
                if (feedback) return;
                setBuildShaded(idx + 1 === buildShaded ? idx : idx + 1);
              }}
            />
          </div>

          <div className="fraction-bar-visual" style={{ maxWidth: 420, margin: '0 auto 18px' }}>
            {Array.from({ length: currentBuild.targetDen }).map((_, idx) => (
              <div
                key={idx}
                className={`fraction-bar-segment ${idx < buildShaded ? 'filled' : ''}`}
                onClick={() => {
                  if (feedback) return;
                  setBuildShaded(idx + 1 === buildShaded ? idx : idx + 1);
                }}
              />
            ))}
          </div>

          <div style={{ fontSize: '1.3rem', fontWeight: 900, marginBottom: 18 }}>
            {isEn ? 'Your fraction:' : 'Tu fracción:'} {buildShaded}/{currentBuild.targetDen}
          </div>

          {!feedback ? (
            <button
              className="btn btn-primary btn-lg"
              onClick={() => {
                const ok = buildShaded === currentBuild.targetNum;
                setFeedback({
                  ok,
                  text: ok
                    ? isEn
                      ? `Perfect! ${buildShaded} out of ${currentBuild.targetDen} equal parts.`
                      : `¡Perfecto! Coloreaste ${buildShaded} de ${currentBuild.targetDen} partes iguales.`
                    : isEn
                      ? `You shaded ${buildShaded}/${currentBuild.targetDen}, target was ${currentBuild.targetNum}/${currentBuild.targetDen}.`
                      : `Coloreaste ${buildShaded}/${currentBuild.targetDen}, la meta era ${currentBuild.targetNum}/${currentBuild.targetDen}.`
                });
                advanceOrFinish(ok, BUILD_CHALLENGES.length);
              }}
            >
              {isEn ? 'Check Fraction' : 'Comprobar Fracción'}
            </button>
          ) : (
            <div className={`feedback-banner ${feedback.ok ? 'ok' : 'err'}`}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
                {feedback.ok ? <CheckCircle2 size={22} /> : <XCircle size={22} />} {feedback.text}
              </span>
              {step + 1 < BUILD_CHALLENGES.length && (
                <button className="btn btn-primary btn-sm" onClick={nextStep}>
                  {isEn ? 'Next' : 'Siguiente'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= MODE 3: EQUIVALENT FRACTIONS ================= */}
      {mode === 'equivalent' && !xpBanner && (
        <div className="card" style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
          <span className="badge-chip chip-amber">
            {isEn ? `Challenge ${step + 1} of ${EQUIV_CHALLENGES.length}` : `Reto ${step + 1} de ${EQUIV_CHALLENGES.length}`}
          </span>
          <h3 style={{ fontSize: '1.5rem', marginTop: 12 }}>
            {isEn ? 'Find the missing numerator for an equivalent fraction:' : 'Encuentra el numerador equivalente:'}
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28, margin: '24px 0', flexWrap: 'wrap' }}>
            <div>
              <FractionPie num={currentEquiv.baseNum} den={currentEquiv.baseDen} color="#22C55E" />
              <div style={{ fontSize: '1.7rem', fontWeight: 900, marginTop: 6 }}>
                {currentEquiv.baseNum} / {currentEquiv.baseDen}
              </div>
            </div>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--amber-dark)' }}>=</div>
            <div>
              <FractionPie
                num={Math.min(currentEquiv.targetDen, Math.max(0, Number(equivInput) || 0))}
                den={currentEquiv.targetDen}
                color="#0EA5E9"
              />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 6 }}>
                <input
                  type="number"
                  min={0}
                  max={currentEquiv.targetDen}
                  className="form-input"
                  style={{ width: 72, textAlign: 'center', fontSize: '1.3rem', fontWeight: 900 }}
                  value={equivInput}
                  disabled={Boolean(feedback)}
                  onChange={(e) => setEquivInput(e.target.value)}
                  placeholder="?"
                />
                <span style={{ fontSize: '1.7rem', fontWeight: 900 }}>/ {currentEquiv.targetDen}</span>
              </div>
            </div>
          </div>

          {!feedback ? (
            <button
              className="btn btn-primary btn-lg"
              disabled={!equivInput}
              onClick={() => {
                const ok = Number(equivInput) === currentEquiv.answerNum;
                const factor = currentEquiv.targetDen / currentEquiv.baseDen;
                setFeedback({
                  ok,
                  text: ok
                    ? isEn
                      ? `Spot on! Multiply top and bottom by ${factor}: ${currentEquiv.baseNum}×${factor} = ${currentEquiv.answerNum}.`
                      : `¡Exacto! Multiplicamos arriba y abajo por ${factor}: ${currentEquiv.baseNum}×${factor} = ${currentEquiv.answerNum}.`
                    : isEn
                      ? `Not quite. Multiply ${currentEquiv.baseNum} by ${factor} to get ${currentEquiv.answerNum}/${currentEquiv.targetDen}.`
                      : `Casi. Multiplica ${currentEquiv.baseNum} por ${factor} para obtener ${currentEquiv.answerNum}/${currentEquiv.targetDen}.`
                });
                advanceOrFinish(ok, EQUIV_CHALLENGES.length);
              }}
            >
              {isEn ? 'Check Equivalence' : 'Comprobar Equivalencia'}
            </button>
          ) : (
            <div className={`feedback-banner ${feedback.ok ? 'ok' : 'err'}`}>
              <span style={{ fontWeight: 800 }}>{feedback.text}</span>
              {step + 1 < EQUIV_CHALLENGES.length && (
                <button className="btn btn-primary btn-sm" onClick={nextStep}>
                  {isEn ? 'Next' : 'Siguiente'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= MODE 4: COMPARE FRACTIONS ================= */}
      {mode === 'compare' && !xpBanner && (
        <div className="card" style={{ maxWidth: 660, margin: '0 auto', textAlign: 'center' }}>
          <span className="badge-chip chip-green">
            {isEn ? `Compare ${step + 1} of ${COMPARE_CHALLENGES.length}` : `Compara ${step + 1} de ${COMPARE_CHALLENGES.length}`}
          </span>
          <h3 style={{ fontSize: '1.5rem', marginTop: 12 }}>
            {isEn ? 'Which symbol makes the comparison true?' : '¿Qué símbolo completa correctamente la comparación?'}
          </h3>

          <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', margin: '24px 0', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <FractionPie num={currentCompare.aNum} den={currentCompare.aDen} color="#22C55E" />
              <div style={{ fontSize: '1.7rem', fontWeight: 900 }}>
                {currentCompare.aNum}/{currentCompare.aDen}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              {(['<', '=', '>'] as const).map((sym) => (
                <button
                  key={sym}
                  type="button"
                  disabled={Boolean(feedback)}
                  className="btn btn-amber btn-lg"
                  style={{ minWidth: 62, fontSize: '1.4rem' }}
                  onClick={() => {
                    const l = currentCompare.aNum * currentCompare.bDen;
                    const r = currentCompare.bNum * currentCompare.aDen;
                    const expected = l === r ? '=' : l > r ? '>' : '<';
                    const ok = sym === expected;
                    setFeedback({
                      ok,
                      text: isEn
                        ? `${currentCompare.aNum}/${currentCompare.aDen} ${expected} ${currentCompare.bNum}/${currentCompare.bDen} (cross products: ${l} ${expected} ${r}).`
                        : `${currentCompare.aNum}/${currentCompare.aDen} ${expected} ${currentCompare.bNum}/${currentCompare.bDen} (producto cruzado: ${l} ${expected} ${r}).`
                    });
                    advanceOrFinish(ok, COMPARE_CHALLENGES.length);
                  }}
                >
                  {sym}
                </button>
              ))}
            </div>

            <div>
              <FractionPie num={currentCompare.bNum} den={currentCompare.bDen} color="#0EA5E9" />
              <div style={{ fontSize: '1.7rem', fontWeight: 900 }}>
                {currentCompare.bNum}/{currentCompare.bDen}
              </div>
            </div>
          </div>

          {feedback && (
            <div className={`feedback-banner ${feedback.ok ? 'ok' : 'err'}`}>
              <span style={{ fontWeight: 800 }}>{feedback.text}</span>
              {step + 1 < COMPARE_CHALLENGES.length && (
                <button className="btn btn-primary btn-sm" onClick={nextStep}>
                  {isEn ? 'Next' : 'Siguiente'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= MODE 5: ADD & SUBTRACT ================= */}
      {mode === 'operate' && !xpBanner && (
        <div className="card" style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
          <span className="badge-chip chip-sky">
            <Sparkles size={14} /> {isEn ? `Operation ${step + 1} of ${OPERATE_CHALLENGES.length}` : `Operación ${step + 1} de ${OPERATE_CHALLENGES.length}`}
          </span>
          <h3 style={{ fontSize: '1.5rem', marginTop: 12 }}>
            {isEn ? 'Compute the fraction result:' : 'Calcula la fracción resultante:'}
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, margin: '24px 0', flexWrap: 'wrap' }}>
            <div>
              <FractionPie num={currentOp.aNum} den={currentOp.aDen} color="#22C55E" />
              <div style={{ fontSize: '1.6rem', fontWeight: 900 }}>
                {currentOp.aNum}/{currentOp.aDen}
              </div>
            </div>
            <div style={{ fontSize: '2.2rem', fontWeight: 900 }}>{currentOp.op}</div>
            <div>
              <FractionPie num={currentOp.bNum} den={currentOp.bDen} color="#0EA5E9" />
              <div style={{ fontSize: '1.6rem', fontWeight: 900 }}>
                {currentOp.bNum}/{currentOp.bDen}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 18 }}>
            <input
              type="number"
              className="form-input"
              style={{ width: 84, textAlign: 'center', fontSize: '1.3rem', fontWeight: 900 }}
              placeholder={isEn ? 'Num' : 'Num'}
              value={opNumInput}
              disabled={Boolean(feedback)}
              onChange={(e) => setOpNumInput(e.target.value)}
            />
            <span style={{ fontSize: '1.8rem', fontWeight: 900 }}>/</span>
            <input
              type="number"
              className="form-input"
              style={{ width: 84, textAlign: 'center', fontSize: '1.3rem', fontWeight: 900 }}
              placeholder={isEn ? 'Den' : 'Den'}
              value={opDenInput}
              disabled={Boolean(feedback)}
              onChange={(e) => setOpDenInput(e.target.value)}
            />
          </div>

          {!feedback ? (
            <button
              className="btn btn-primary btn-lg"
              disabled={!opNumInput || !opDenInput}
              onClick={() => {
                const n = Number(opNumInput);
                const d = Number(opDenInput);
                const ok = d > 0 && n * currentOp.ansDen === currentOp.ansNum * d;
                setFeedback({
                  ok,
                  text: ok
                    ? isEn
                      ? `Excellent! Simplified answer: ${currentOp.ansNum}/${currentOp.ansDen}.`
                      : `¡Excelente! La respuesta simplificada es ${currentOp.ansNum}/${currentOp.ansDen}.`
                    : isEn
                      ? `Use a common denominator! The exact answer is ${currentOp.ansNum}/${currentOp.ansDen}.`
                      : `Usa un denominador común. La respuesta exacta es ${currentOp.ansNum}/${currentOp.ansDen}.`
                });
                advanceOrFinish(ok, OPERATE_CHALLENGES.length);
              }}
            >
              {isEn ? 'Check Result' : 'Comprobar Resultado'}
            </button>
          ) : (
            <div className={`feedback-banner ${feedback.ok ? 'ok' : 'err'}`}>
              <span style={{ fontWeight: 800 }}>{feedback.text}</span>
              {step + 1 < OPERATE_CHALLENGES.length && (
                <button className="btn btn-primary btn-sm" onClick={nextStep}>
                  {isEn ? 'Next' : 'Siguiente'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

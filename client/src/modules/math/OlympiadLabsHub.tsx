import { useMemo, useState } from 'react';
import { CheckCircle2, Compass, RotateCcw, Sparkles, Trophy, XCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { User } from '../../types';
import { FractionLab } from './FractionLab';
import { PercentagesLab } from './PercentagesLab';
import { AveragesLab } from './AveragesLab';

export type LabTopicId =
  | 'fractions'
  | 'percentages'
  | 'averages'
  | 'remainder'
  | 'shapes2d3d'
  | 'symmetry'
  | 'charts'
  | 'composite'
  | 'parity';

interface OlympiadLabsHubProps {
  moduleId: number;
  language: 'es' | 'en';
  onLanguageChange: (lang: 'es' | 'en') => void;
  initialTopic?: LabTopicId;
}

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

const LAB_TABS: Array<{ id: LabTopicId; icon: string; es: string; en: string }> = [
  { id: 'fractions', icon: '🥧', es: 'Fracciones Visuales', en: 'Visual Fractions' },
  { id: 'percentages', icon: '💯', es: 'Porcentajes', en: 'Percentages' },
  { id: 'averages', icon: '⚖️', es: 'Promedios', en: 'Averages' },
  { id: 'remainder', icon: '🧩', es: 'Fracción del Resto', en: 'Fraction of Remainder' },
  { id: 'shapes2d3d', icon: '🔷', es: 'Figuras 2D y 3D', en: '2D & 3D Shapes' },
  { id: 'symmetry', icon: '🪞', es: 'Simetría y Doblado', en: 'Symmetry & Folding' },
  { id: 'charts', icon: '📊', es: 'Lectura de Gráficos', en: 'Reading Charts' },
  { id: 'composite', icon: '📐', es: 'Áreas y Perímetros L', en: 'Composite Shapes' },
  { id: 'parity', icon: '🎡', es: 'Prob. Par / Impar', en: 'Even/Odd Probability' }
];

export function OlympiadLabsHub({
  moduleId,
  language,
  onLanguageChange,
  initialTopic = 'fractions'
}: OlympiadLabsHubProps) {
  const { updateUserLocal } = useAuth();
  const isEn = language === 'en';
  const [topic, setTopic] = useState<LabTopicId>(initialTopic);
  const [xpNotice, setXpNotice] = useState('');

  async function awardLabXp(labName: string, score: number, maxScore: number) {
    try {
      const res = await apiRequest<{ xpEarned: number; user: User }>('/api/progress/attempts', {
        method: 'POST',
        body: JSON.stringify({
          moduleId,
          unitId: null,
          mode: 'lab',
          language,
          score,
          maxScore,
          durationSec: 60,
          details: { labName }
        })
      });
      updateUserLocal(res.user);
      setXpNotice(
        isEn
          ? `Lab mastered! +${res.xpEarned} XP earned`
          : `¡Laboratorio completado! Ganaste +${res.xpEarned} XP`
      );
    } catch {
      setXpNotice(isEn ? 'Great job!' : '¡Excelente trabajo!');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="module-banner banner-sky" style={{ marginBottom: 0 }}>
        <div>
          <span className="badge-chip" style={{ background: 'rgba(255,255,255,0.22)', color: '#fff', marginBottom: 8 }}>
            <Compass size={14} /> {isEn ? '9 Interactive Olympiad Labs (Grades 3–8)' : 'Centro de 9 Laboratorios Interactivos (3°–8°)'}
          </span>
          <h2 style={{ fontSize: '1.75rem' }}>
            {isEn ? 'Visual Theory & Hands-On Practice' : 'Práctica Teórica Interactiva por Concepto'}
          </h2>
          <p style={{ opacity: 0.94, marginTop: 4 }}>
            {isEn
              ? 'Master fractions, percentages, averages, 2D/3D shapes, paper folding symmetry, charts, composite shapes, and even/odd probability.'
              : 'Domina fracciones, porcentajes, promedios, figuras 2D/3D, simetría y doblado de papel, gráficos, figuras compuestas y probabilidad par/impar.'}
          </p>
        </div>

        <div className="lang-toggle" style={{ background: 'rgba(255,255,255,0.22)', borderColor: 'rgba(255,255,255,0.35)' }}>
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

      {/* 9 Topic Lab Selector */}
      <div className="sub-tabs" style={{ marginBottom: 0 }}>
        {LAB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`sub-tab ${topic === t.id ? 'active' : ''}`}
            onClick={() => {
              setTopic(t.id);
              setXpNotice('');
            }}
          >
            {t.icon} {isEn ? t.en : t.es}
          </button>
        ))}
      </div>

      {xpNotice && (
        <div className="success-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={18} /> {xpNotice}
          </span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setXpNotice('')}>
            OK
          </button>
        </div>
      )}

      {topic === 'fractions' && (
        <FractionLab moduleId={moduleId} language={language} onLanguageChange={onLanguageChange} />
      )}
      {topic === 'percentages' && <PercentagesLab isEn={isEn} onComplete={(s, m) => awardLabXp('percentages', s, m)} />}
      {topic === 'averages' && <AveragesLab isEn={isEn} onComplete={(s, m) => awardLabXp('averages', s, m)} />}
      {topic === 'remainder' && <FractionRemainderLab isEn={isEn} onComplete={(s, m) => awardLabXp('remainder', s, m)} />}
      {topic === 'shapes2d3d' && <Shapes2D3DLab isEn={isEn} onComplete={(s, m) => awardLabXp('shapes2d3d', s, m)} />}
      {topic === 'symmetry' && <SymmetryFoldLab isEn={isEn} onComplete={(s, m) => awardLabXp('symmetry', s, m)} />}
      {topic === 'charts' && <ChartsReadingLab isEn={isEn} onComplete={(s, m) => awardLabXp('charts', s, m)} />}
      {topic === 'composite' && <CompositeAreaPerimeterLab isEn={isEn} onComplete={(s, m) => awardLabXp('composite', s, m)} />}
      {topic === 'parity' && <ParityProbabilityLab isEn={isEn} onComplete={(s, m) => awardLabXp('parity', s, m)} />}
    </div>
  );
}

/* ============================================================================
 * SHARED MINI MULTIPLE-CHOICE QUIZ HELPER FOR LABS
 * ============================================================================ */
interface MiniQuizItem {
  promptEs: string;
  promptEn: string;
  optionsEs: string[];
  optionsEn: string[];
  correctIdx: number;
  explainEs: string;
  explainEn: string;
}

function MiniLabQuiz({
  isEn,
  items,
  onComplete
}: {
  isEn: boolean;
  items: MiniQuizItem[];
  onComplete: (score: number, maxScore: number) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const q = items[idx];
  const opts = isEn ? q.optionsEn : q.optionsEs;

  function choose(optIdx: number) {
    if (picked !== null) return;
    setPicked(optIdx);
    const ok = optIdx === q.correctIdx;
    const nextScore = score + (ok ? 1 : 0);
    setScore(nextScore);
    if (idx + 1 >= items.length) {
      setDone(true);
      onComplete(nextScore, items.length);
    }
  }

  function reset() {
    setIdx(0);
    setScore(0);
    setPicked(null);
    setDone(false);
  }

  return (
    <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span className="badge-chip chip-amber">
          {isEn ? `Exercise ${idx + 1} / ${items.length}` : `Ejercicio ${idx + 1} / ${items.length}`}
        </span>
        <span className="badge-chip chip-green">
          {isEn ? `Score: ${score}` : `Aciertos: ${score}`}
        </span>
      </div>

      <h4 style={{ fontSize: '1.08rem' }}>{isEn ? q.promptEn : q.promptEs}</h4>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
        {opts.map((label, i) => {
          const cls =
            picked === null
              ? ''
              : i === q.correctIdx
                ? 'correct'
                : picked === i
                  ? 'wrong'
                  : '';
          return (
            <button
              key={i}
              type="button"
              className={`option-btn ${cls}`}
              style={{ padding: '10px 14px' }}
              disabled={picked !== null}
              onClick={() => choose(i)}
            >
              {label}
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div className={`feedback-banner ${picked === q.correctIdx ? 'ok' : 'err'}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
            {picked === q.correctIdx ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            {isEn ? q.explainEn : q.explainEs}
          </span>
          {!done ? (
            <button
              type="button"
              className="btn btn-sky btn-sm"
              onClick={() => {
                setIdx((v) => v + 1);
                setPicked(null);
              }}
            >
              {isEn ? 'Next →' : 'Siguiente →'}
            </button>
          ) : (
            <button type="button" className="btn btn-amber btn-sm" onClick={reset}>
              <RotateCcw size={14} /> {isEn ? 'Restart' : 'Repetir'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * LAB 2: FRACCIÓN DEL TOTAL Y DEL RESTO (MODELO DE BARRAS) — 7 ESCENARIOS
 * ============================================================================ */
const REMAINDER_SCENARIOS = [
  {
    titleEs: 'Caja de 48 cuentas (del resto)',
    titleEn: 'Box of 48 beads (of remaining)',
    total: 48,
    step1Den: 4,
    step1Num: 1,
    step1LabelEs: 'Azules (1/4 del total)',
    step1LabelEn: 'Blue (1/4 of total)',
    ofRemainder: true,
    step2Den: 3,
    step2Num: 1,
    step2LabelEs: 'Rojas (1/3 del RESTO)',
    step2LabelEn: 'Red (1/3 of REMAINING)',
    finalLabelEs: 'Verdes (sobrantes)',
    finalLabelEn: 'Green (left over)'
  },
  {
    titleEs: '60 galletas del panadero (del resto)',
    titleEn: 'Baker’s 60 cookies (of remaining)',
    total: 60,
    step1Den: 3,
    step1Num: 1,
    step1LabelEs: 'Mañana (1/3 del total)',
    step1LabelEn: 'Morning (1/3 of total)',
    ofRemainder: true,
    step2Den: 2,
    step2Num: 1,
    step2LabelEs: 'Tarde (1/2 del RESTO)',
    step2LabelEn: 'Afternoon (1/2 of REMAINING)',
    finalLabelEs: 'Sobraron',
    finalLabelEn: 'Left over'
  },
  {
    titleEs: '40 estampas (¡ambas del TOTAL!)',
    titleEn: '40 stickers (both of TOTAL!)',
    total: 40,
    step1Den: 4,
    step1Num: 1,
    step1LabelEs: 'Prima (1/4 del total)',
    step1LabelEn: 'Cousin (1/4 of total)',
    ofRemainder: false,
    step2Den: 5,
    step2Num: 1,
    step2LabelEs: 'Amigo (1/5 del TOTAL)',
    step2LabelEn: 'Friend (1/5 of TOTAL)',
    finalLabelEs: 'Le quedan',
    finalLabelEn: 'Left over'
  },
  {
    titleEs: '72 páginas de novela (del resto)',
    titleEn: '72 novel pages (of remaining)',
    total: 72,
    step1Den: 3,
    step1Num: 1,
    step1LabelEs: 'Lunes (1/3 del total)',
    step1LabelEn: 'Monday (1/3 of total)',
    ofRemainder: true,
    step2Den: 4,
    step2Num: 1,
    step2LabelEs: 'Martes (1/4 del RESTO)',
    step2LabelEn: 'Tuesday (1/4 of REMAINING)',
    finalLabelEs: 'Faltan por leer',
    finalLabelEn: 'Left to read'
  },
  {
    titleEs: '80 litros de tanque (del resto)',
    titleEn: '80-liter water tank (of remaining)',
    total: 80,
    step1Den: 4,
    step1Num: 1,
    step1LabelEs: 'Riego (1/4 del total)',
    step1LabelEn: 'Garden (1/4 of total)',
    ofRemainder: true,
    step2Den: 3,
    step2Num: 1,
    step2LabelEs: 'Cocina (1/3 del RESTO)',
    step2LabelEn: 'Kitchen (1/3 of REMAINING)',
    finalLabelEs: 'Quedan en tanque',
    finalLabelEn: 'Left in tank'
  },
  {
    titleEs: '90 lápices escolares (¡ambas del TOTAL!)',
    titleEn: '90 school pencils (both of TOTAL!)',
    total: 90,
    step1Den: 3,
    step1Num: 1,
    step1LabelEs: 'Grado 3° (1/3 del total)',
    step1LabelEn: 'Grade 3 (1/3 of total)',
    ofRemainder: false,
    step2Den: 5,
    step2Num: 1,
    step2LabelEs: 'Grado 4° (1/5 del TOTAL)',
    step2LabelEn: 'Grade 4 (1/5 of TOTAL)',
    finalLabelEs: 'Reserva en caja',
    finalLabelEn: 'Remaining in box'
  },
  {
    titleEs: '100 monedas del cofre (2/5 del resto)',
    titleEn: '100 treasure coins (2/5 of remaining)',
    total: 100,
    step1Den: 4,
    step1Num: 1,
    step1LabelEs: 'Mapa (1/4 del total)',
    step1LabelEn: 'Map (1/4 of total)',
    ofRemainder: true,
    step2Den: 5,
    step2Num: 2,
    step2LabelEs: 'Barco (2/5 del RESTO)',
    step2LabelEn: 'Ship (2/5 of REMAINING)',
    finalLabelEs: 'Quedan en cofre',
    finalLabelEn: 'Left in chest'
  }
];

function FractionRemainderLab({ isEn, onComplete }: { isEn: boolean; onComplete: (s: number, m: number) => void }) {
  const [idx, setIdx] = useState(0);
  const [revealStep, setRevealStep] = useState(0); // 0 -> 1 -> 2 -> 3
  const [guess, setGuess] = useState('');
  const [verdict, setVerdict] = useState<{ ok: boolean; msg: string } | null>(null);

  const sc = REMAINDER_SCENARIOS[idx];
  const part1 = (sc.total / sc.step1Den) * sc.step1Num;
  const remAfter1 = sc.total - part1;
  const baseFor2 = sc.ofRemainder ? remAfter1 : sc.total;
  const part2 = (baseFor2 / sc.step2Den) * sc.step2Num;
  const finalLeft = sc.total - part1 - part2;

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3>{isEn ? 'Bar Model: Fraction of Total vs. Remainder' : 'Modelo de Barras: Fracción del Total vs. del Resto'}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 2 }}>
            {isEn
              ? 'Practice 7 visual scenarios to master when a fraction applies to the TOTAL vs. the REMAINDER.'
              : 'Practica 7 escenarios visuales para dominar cuándo una fracción se aplica al TOTAL y cuándo al RESTO.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {REMAINDER_SCENARIOS.map((s, i) => (
            <button
              key={i}
              type="button"
              className={`btn btn-sm ${idx === i ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => {
                setIdx(i);
                setRevealStep(0);
                setGuess('');
                setVerdict(null);
              }}
            >
              #{i + 1} ({s.total})
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: 18, borderRadius: 16, background: '#F8FAFC', border: '2px solid var(--border-soft)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <strong>{isEn ? sc.titleEn : sc.titleEs}</strong>
          <span className={`badge-chip ${sc.ofRemainder ? 'chip-amber' : 'chip-sky'}`}>
            {sc.ofRemainder
              ? isEn
                ? '2nd fraction = OF REMAINDER'
                : '2ª fracción = DEL RESTO'
              : isEn
                ? '2nd fraction = OF TOTAL'
                : '2ª fracción = DEL TOTAL'}
          </span>
        </div>

        {/* Interactive Visual Tape Bar */}
        <div
          style={{
            display: 'flex',
            height: 54,
            borderRadius: 14,
            overflow: 'hidden',
            border: '2.5px solid var(--text-primary)',
            background: '#FFFFFF',
            fontWeight: 900,
            fontSize: '0.9rem'
          }}
        >
          <div
            style={{
              width: `${(part1 / sc.total) * 100}%`,
              background: revealStep >= 1 ? '#38BDF8' : '#E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRight: '2px solid #1E293B',
              transition: 'background 0.25s'
            }}
          >
            {revealStep >= 1 ? part1 : '?'}
          </div>
          <div
            style={{
              width: `${(part2 / sc.total) * 100}%`,
              background: revealStep >= 2 ? '#F87171' : '#F1F5F9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRight: '2px solid #1E293B',
              transition: 'background 0.25s'
            }}
          >
            {revealStep >= 2 ? part2 : '?'}
          </div>
          <div
            style={{
              flex: 1,
              background: revealStep >= 3 ? '#4ADE80' : '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.25s'
            }}
          >
            {revealStep >= 3 ? finalLeft : '?'}
          </div>
        </div>

        {/* Step controls */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginTop: 16 }}>
          <div className="card card-compact" style={{ boxShadow: 'none' }}>
            <span className="badge-chip chip-sky">Paso 1</span>
            <p style={{ fontWeight: 800, marginTop: 6 }}>{isEn ? sc.step1LabelEn : sc.step1LabelEs}</p>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              {revealStep >= 1
                ? `${sc.step1Num}/${sc.step1Den} × ${sc.total} = ${part1} · ${isEn ? 'Remaining' : 'Quedan'}: ${remAfter1}`
                : `${sc.step1Num}/${sc.step1Den} × ${sc.total} = ?`}
            </p>
            <button type="button" className="btn btn-sky btn-sm" style={{ marginTop: 8 }} onClick={() => setRevealStep(Math.max(revealStep, 1))}>
              {isEn ? 'Split Step 1' : 'Calcular Paso 1'}
            </button>
          </div>

          <div className="card card-compact" style={{ boxShadow: 'none' }}>
            <span className="badge-chip chip-coral">Paso 2</span>
            <p style={{ fontWeight: 800, marginTop: 6 }}>{isEn ? sc.step2LabelEn : sc.step2LabelEs}</p>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              {revealStep >= 2
                ? `${sc.step2Num}/${sc.step2Den} × ${baseFor2} = ${part2}`
                : `${sc.step2Num}/${sc.step2Den} × ${sc.ofRemainder ? (revealStep >= 1 ? remAfter1 : 'Resto') : sc.total} = ?`}
            </p>
            <button
              type="button"
              className="btn btn-amber btn-sm"
              style={{ marginTop: 8 }}
              disabled={revealStep < 1}
              onClick={() => setRevealStep(Math.max(revealStep, 2))}
            >
              {isEn ? 'Split Step 2' : 'Calcular Paso 2'}
            </button>
          </div>

          <div className="card card-compact" style={{ boxShadow: 'none' }}>
            <span className="badge-chip chip-green">Paso 3 · Meta</span>
            <p style={{ fontWeight: 800, marginTop: 6 }}>{isEn ? sc.finalLabelEn : sc.finalLabelEs}</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <input
                type="number"
                className="form-input"
                style={{ width: 90, padding: '6px 10px' }}
                placeholder="?"
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!guess}
                onClick={() => {
                  const ok = Number(guess) === finalLeft;
                  setRevealStep(3);
                  setVerdict({
                    ok,
                    msg: ok
                      ? isEn
                        ? `Correct! ${sc.total} − ${part1} − ${part2} = ${finalLeft}.`
                        : `¡Exacto! ${sc.total} − ${part1} − ${part2} = ${finalLeft}.`
                      : isEn
                        ? `Answer is ${finalLeft} (${sc.total} − ${part1} − ${part2}).`
                        : `La respuesta es ${finalLeft} (${sc.total} − ${part1} − ${part2}).`
                  });
                  if (ok) onComplete(1, 1);
                }}
              >
                {isEn ? 'Check' : 'Verificar'}
              </button>
            </div>
          </div>
        </div>

        {verdict && (
          <div className={`feedback-banner ${verdict.ok ? 'ok' : 'err'}`} style={{ marginTop: 14 }}>
            <span style={{ fontWeight: 800 }}>{verdict.msg}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * LAB 3: FIGURAS GEOMÉTRICAS 2D Y SÓLIDOS 3D + RETO INTERACTIVO (8 EJERCICIOS)
 * ============================================================================ */
const SHAPES_2D = [
  { id: 'square', es: 'Cuadrado', en: 'Square', sides: 4, equalSides: true, parallelPairs: 2, rightAngles: 4, symAxes: 4, pts: '55,20 145,20 145,110 55,110', descEs: '4 lados iguales, 2 pares paralelos y 4 ángulos rectos (90°).', descEn: '4 equal sides, 2 parallel pairs, and 4 right angles (90°).' },
  { id: 'rhombus', es: 'Rombo', en: 'Rhombus', sides: 4, equalSides: true, parallelPairs: 2, rightAngles: 0, symAxes: 2, pts: '75,20 165,20 125,110 35,110', descEs: '4 lados iguales y 2 pares paralelos, pero SIN ángulos rectos.', descEn: '4 equal sides and 2 parallel pairs, with NO right angles.' },
  { id: 'rect', es: 'Rectángulo', en: 'Rectangle', sides: 4, equalSides: false, parallelPairs: 2, rightAngles: 4, symAxes: 2, pts: '30,28 170,28 170,102 30,102', descEs: 'Lados opuestos iguales, 2 pares paralelos y 4 ángulos de 90°.', descEn: 'Opposite sides equal, 2 parallel pairs, and 4 right angles.' },
  { id: 'para', es: 'Paralelogramo', en: 'Parallelogram', sides: 4, equalSides: false, parallelPairs: 2, rightAngles: 0, symAxes: 0, pts: '52,26 172,26 148,104 28,104', descEs: 'Lados opuestos iguales y 2 pares paralelos, sin ángulos rectos ni ejes de simetría.', descEn: 'Opposite sides equal and 2 parallel pairs, with no right angles and 0 symmetry lines.' },
  { id: 'trap', es: 'Trapecio', en: 'Trapezoid', sides: 4, equalSides: false, parallelPairs: 1, rightAngles: 0, symAxes: 1, pts: '65,24 135,24 172,106 28,106', descEs: 'Exactamente UN solo par de lados paralelos (bases).', descEn: 'Exactly ONE pair of parallel sides (its bases).' },
  { id: 'pent', es: 'Pentágono Regular', en: 'Regular Pentagon', sides: 5, equalSides: true, parallelPairs: 0, rightAngles: 0, symAxes: 5, pts: '100,14 156,54 134,114 66,114 44,54', descEs: '5 lados iguales, 5 vértices y 5 ejes de simetría (sin lados paralelos).', descEn: '5 equal sides, 5 vertices, and 5 lines of symmetry (0 parallel pairs).' },
  { id: 'hex', es: 'Hexágono Regular', en: 'Regular Hexagon', sides: 6, equalSides: true, parallelPairs: 3, rightAngles: 0, symAxes: 6, pts: '70,18 130,18 164,65 130,112 70,112 36,65', descEs: '6 lados iguales, 6 vértices y 6 ejes de simetría.', descEn: '6 equal sides, 6 vertices, and 6 lines of symmetry.' }
];

const SOLIDS_3D = [
  { id: 'tri_prism', es: 'Prisma Triangular', en: 'Triangular Prism', faces: 5, edges: 9, vertices: 6, faceDetailEs: '2 triángulos + 3 rectángulos', faceDetailEn: '2 triangles + 3 rectangles' },
  { id: 'cube', es: 'Cubo', en: 'Cube', faces: 6, edges: 12, vertices: 8, faceDetailEs: '6 cuadrados iguales', faceDetailEn: '6 identical squares' },
  { id: 'sq_pyr', es: 'Pirámide Cuadrada', en: 'Square Pyramid', faces: 5, edges: 8, vertices: 5, faceDetailEs: '1 cuadrado + 4 triángulos', faceDetailEn: '1 square + 4 triangles' },
  { id: 'tetra', es: 'Tetraedro (Pirámide Triangular)', en: 'Triangular Pyramid', faces: 4, edges: 6, vertices: 4, faceDetailEs: '4 triángulos', faceDetailEn: '4 triangles' },
  { id: 'pent_prism', es: 'Prisma Pentagonal', en: 'Pentagonal Prism', faces: 7, edges: 15, vertices: 10, faceDetailEs: '2 pentágonos + 5 rectángulos', faceDetailEn: '2 pentagons + 5 rectangles' }
];

const SHAPES_QUIZ: MiniQuizItem[] = [
  {
    promptEs: '¿Qué cuadrilátero tiene 4 lados iguales pero NO tiene ángulos rectos?',
    promptEn: 'Which quadrilateral has 4 equal sides but NO right angles?',
    optionsEs: ['Rectángulo', 'Rombo', 'Trapecio', 'Cuadrado'],
    optionsEn: ['Rectangle', 'Rhombus', 'Trapezoid', 'Square'],
    correctIdx: 1,
    explainEs: 'El rombo tiene 4 lados iguales sin ángulos de 90°.',
    explainEn: 'A rhombus has 4 equal sides with no 90° angles.'
  },
  {
    promptEs: '¿Cuántas aristas tiene un prisma triangular?',
    promptEn: 'How many edges does a triangular prism have?',
    optionsEs: ['6', '8', '9', '12'],
    optionsEn: ['6', '8', '9', '12'],
    correctIdx: 2,
    explainEs: '3 arriba + 3 abajo + 3 laterales = 9 aristas.',
    explainEn: '3 top + 3 bottom + 3 vertical = 9 edges.'
  },
  {
    promptEs: '¿Cuántos vértices tiene una pirámide de base cuadrada?',
    promptEn: 'How many vertices does a square-based pyramid have?',
    optionsEs: ['4', '5', '6', '8'],
    optionsEn: ['4', '5', '6', '8'],
    correctIdx: 1,
    explainEs: '4 vértices en la base cuadrada + 1 cúspide = 5 vértices.',
    explainEn: '4 base vertices + 1 apex = 5 vertices.'
  },
  {
    promptEs: '¿Cuál polígono tiene exactamente 1 par de lados paralelos?',
    promptEn: 'Which polygon has exactly 1 pair of parallel sides?',
    optionsEs: ['Trapecio', 'Paralelogramo', 'Rombo', 'Pentágono regular'],
    optionsEn: ['Trapezoid', 'Parallelogram', 'Rhombus', 'Regular pentagon'],
    correctIdx: 0,
    explainEs: 'El trapecio tiene exactamente un par de lados paralelos.',
    explainEn: 'A trapezoid has exactly one pair of parallel sides.'
  },
  {
    promptEs: 'Un prisma pentagonal tiene 7 caras y 10 vértices. Usando V + C − A = 2, ¿cuántas aristas tiene?',
    promptEn: 'A pentagonal prism has 7 faces and 10 vertices. Using V + F − E = 2, how many edges does it have?',
    optionsEs: ['12', '14', '15', '17'],
    optionsEn: ['12', '14', '15', '17'],
    correctIdx: 2,
    explainEs: '10 + 7 − A = 2 → A = 15 aristas.',
    explainEn: '10 + 7 − E = 2 → E = 15 edges.'
  },
  {
    promptEs: '¿Cuántas caras triangulares tiene un tetraedro?',
    promptEn: 'How many triangular faces does a tetrahedron have?',
    optionsEs: ['3', '4', '5', '6'],
    optionsEn: ['3', '4', '5', '6'],
    correctIdx: 1,
    explainEs: 'Un tetraedro está formado por 4 caras triangulares.',
    explainEn: 'A tetrahedron is built from 4 triangular faces.'
  },
  {
    promptEs: '¿Cuántos pares de lados paralelos tiene un hexágono regular?',
    promptEn: 'How many pairs of parallel sides does a regular hexagon have?',
    optionsEs: ['0', '2', '3', '6'],
    optionsEn: ['0', '2', '3', '6'],
    correctIdx: 2,
    explainEs: 'Sus 6 lados forman 3 pares de lados opuestos paralelos.',
    explainEn: 'Its 6 sides form 3 opposite parallel pairs.'
  },
  {
    promptEs: '¿Qué sólido 3D tiene 6 caras cuadradas, 8 vértices y 12 aristas?',
    promptEn: 'Which 3D solid has 6 square faces, 8 vertices, and 12 edges?',
    optionsEs: ['Cubo', 'Prisma triangular', 'Pirámide cuadrada', 'Tetraedro'],
    optionsEn: ['Cube', 'Triangular prism', 'Square pyramid', 'Tetrahedron'],
    correctIdx: 0,
    explainEs: 'Es el cubo: 6 caras, 8 vértices y 12 aristas (8 + 6 − 12 = 2).',
    explainEn: 'That is the cube: 6 faces, 8 vertices, and 12 edges (8 + 6 − 12 = 2).'
  }
];

function Shapes2D3DLab({ isEn, onComplete }: { isEn: boolean; onComplete: (s: number, m: number) => void }) {
  const [sub, setSub] = useState<'2d' | '3d' | 'quiz'>('2d');
  const [shapeIdx, setShapeIdx] = useState(1);
  const [solidIdx, setSolidIdx] = useState(0);
  const [highlight, setHighlight] = useState<'faces' | 'edges' | 'vertices'>('edges');

  const s2 = SHAPES_2D[shapeIdx];
  const s3 = SOLIDS_3D[solidIdx];

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h3>{isEn ? '2D Polygons & 3D Solids Inspector' : 'Inspector Interactivo de Figuras 2D y Sólidos 3D'}</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className={`btn btn-sm ${sub === '2d' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSub('2d')}>
            {isEn ? '2D Properties' : 'Figuras 2D'}
          </button>
          <button type="button" className={`btn btn-sm ${sub === '3d' ? 'btn-sky' : 'btn-outline'}`} onClick={() => setSub('3d')}>
            {isEn ? '3D Solids' : 'Sólidos 3D'}
          </button>
          <button type="button" className={`btn btn-sm ${sub === 'quiz' ? 'btn-amber' : 'btn-outline'}`} onClick={() => setSub('quiz')}>
            🎯 {isEn ? `Practice (${SHAPES_QUIZ.length})` : `Retos (${SHAPES_QUIZ.length})`}
          </button>
        </div>
      </div>

      {sub === 'quiz' ? (
        <MiniLabQuiz isEn={isEn} items={SHAPES_QUIZ} onComplete={onComplete} />
      ) : sub === '2d' ? (
        <div className="fraction-grid">
          <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC', textAlign: 'center' }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 14 }}>
              {SHAPES_2D.map((sh, i) => (
                <button
                  key={sh.id}
                  type="button"
                  className={`btn btn-sm ${shapeIdx === i ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setShapeIdx(i)}
                >
                  {isEn ? sh.en : sh.es}
                </button>
              ))}
            </div>
            <svg width="200" height="130" viewBox="0 0 200 130">
              <polygon points={s2.pts} fill="#DCFCE7" stroke="#15803D" strokeWidth="3.5" />
            </svg>
            <p style={{ fontWeight: 700, marginTop: 8 }}>{isEn ? s2.descEn : s2.descEs}</p>
          </div>

          <div className="card card-compact" style={{ boxShadow: 'none' }}>
            <h4 style={{ marginBottom: 12 }}>{isEn ? s2.en : s2.es} — {isEn ? 'Checklist' : 'Propiedades'}</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="kpi-card" style={{ padding: 12 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)' }}>{isEn ? 'SIDES' : 'LADOS'}</div>
                <div className="kpi-value" style={{ fontSize: '1.5rem' }}>{s2.sides}</div>
              </div>
              <div className="kpi-card" style={{ padding: 12 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)' }}>{isEn ? 'PARALLEL PAIRS' : 'PARES PARALELOS'}</div>
                <div className="kpi-value" style={{ fontSize: '1.5rem', color: 'var(--sky-dark)' }}>{s2.parallelPairs}</div>
              </div>
              <div className="kpi-card" style={{ padding: 12 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)' }}>{isEn ? 'RIGHT ANGLES (90°)' : 'ÁNGULOS RECTOS'}</div>
                <div className="kpi-value" style={{ fontSize: '1.5rem', color: s2.rightAngles > 0 ? 'var(--green-dark)' : 'var(--amber-dark)' }}>{s2.rightAngles}</div>
              </div>
              <div className="kpi-card" style={{ padding: 12 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)' }}>{isEn ? 'SYMMETRY AXES' : 'EJES SIMETRÍA'}</div>
                <div className="kpi-value" style={{ fontSize: '1.5rem', color: 'var(--amber-dark)' }}>{s2.symAxes}</div>
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 14 }} onClick={() => onComplete(1, 1)}>
              <Sparkles size={14} /> {isEn ? 'Mark 2D Review Done (+XP)' : 'Completar Repaso 2D (+XP)'}
            </button>
          </div>
        </div>
      ) : (
        <div className="fraction-grid">
          <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC', textAlign: 'center' }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 14 }}>
              {SOLIDS_3D.map((so, i) => (
                <button
                  key={so.id}
                  type="button"
                  className={`btn btn-sm ${solidIdx === i ? 'btn-sky' : 'btn-outline'}`}
                  onClick={() => setSolidIdx(i)}
                >
                  {isEn ? so.en : so.es}
                </button>
              ))}
            </div>
            <SolidInteractiveSvg solid={s3.id} highlight={highlight} />
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 10 }}>
              <button type="button" className={`btn btn-sm ${highlight === 'faces' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setHighlight('faces')}>
                {isEn ? `Faces (${s3.faces})` : `Caras (${s3.faces})`}
              </button>
              <button type="button" className={`btn btn-sm ${highlight === 'edges' ? 'btn-amber' : 'btn-outline'}`} onClick={() => setHighlight('edges')}>
                {isEn ? `Edges (${s3.edges})` : `Aristas (${s3.edges})`}
              </button>
              <button type="button" className={`btn btn-sm ${highlight === 'vertices' ? 'btn-coral' : 'btn-outline'}`} onClick={() => setHighlight('vertices')}>
                {isEn ? `Vertices (${s3.vertices})` : `Vértices (${s3.vertices})`}
              </button>
            </div>
          </div>

          <div className="card card-compact" style={{ boxShadow: 'none' }}>
            <h4>{isEn ? s3.en : s3.es}</h4>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '6px 0 12px' }}>
              <strong>{isEn ? 'Faces:' : 'Composición de caras:'}</strong> {isEn ? s3.faceDetailEn : s3.faceDetailEs}
            </p>
            <div style={{ padding: 14, borderRadius: 14, background: '#FEF3C7', color: '#92400E', fontWeight: 800 }}>
              {isEn ? 'Euler’s Formula Check:' : 'Fórmula de Euler:'}
              <div style={{ fontSize: '1.15rem', marginTop: 4 }}>
                V ({s3.vertices}) + C ({s3.faces}) − A ({s3.edges}) = {s3.vertices + s3.faces - s3.edges} ✓
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 16 }} onClick={() => onComplete(1, 1)}>
              <Sparkles size={14} /> {isEn ? 'Complete 3D Review (+XP)' : 'Completar Repaso 3D (+XP)'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SolidInteractiveSvg({ solid, highlight }: { solid: string; highlight: 'faces' | 'edges' | 'vertices' }) {
  const faceFill = highlight === 'faces' ? '#86EFAC' : '#E0F2FE';
  const edgeColor = highlight === 'edges' ? '#EA580C' : '#0369A1';
  const edgeW = highlight === 'edges' ? 4 : 2.5;
  const showV = highlight === 'vertices';

  if (solid === 'cube') {
    const verts: Array<[number, number]> = [[56, 48], [128, 48], [128, 120], [56, 120], [86, 22], [158, 22], [158, 94], [86, 94]];
    return (
      <svg width="210" height="145" viewBox="0 0 210 145">
        <polygon points="56,48 128,48 128,120 56,120" fill={faceFill} stroke={edgeColor} strokeWidth={edgeW} />
        <polygon points="56,48 86,22 158,22 128,48" fill={faceFill} fillOpacity="0.8" stroke={edgeColor} strokeWidth={edgeW} />
        <polygon points="128,48 158,22 158,94 128,120" fill={faceFill} fillOpacity="0.65" stroke={edgeColor} strokeWidth={edgeW} />
        <line x1="86" y1="22" x2="86" y2="94" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        <line x1="56" y1="120" x2="86" y2="94" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        <line x1="86" y1="94" x2="158" y2="94" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        {showV && verts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill="#EF4444" stroke="#fff" strokeWidth="2" />)}
      </svg>
    );
  }
  if (solid === 'sq_pyr') {
    const verts: Array<[number, number]> = [[105, 16], [42, 108], [130, 122], [172, 90], [86, 78]];
    return (
      <svg width="210" height="145" viewBox="0 0 210 145">
        <polygon points="105,16 42,108 130,122" fill={faceFill} stroke={edgeColor} strokeWidth={edgeW} />
        <polygon points="105,16 130,122 172,90" fill={faceFill} fillOpacity="0.7" stroke={edgeColor} strokeWidth={edgeW} />
        <line x1="42" y1="108" x2="86" y2="78" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        <line x1="86" y1="78" x2="172" y2="90" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        <line x1="105" y1="16" x2="86" y2="78" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        {showV && verts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill="#EF4444" stroke="#fff" strokeWidth="2" />)}
      </svg>
    );
  }
  if (solid === 'tetra') {
    const verts: Array<[number, number]> = [[105, 18], [46, 114], [156, 118], [132, 68]];
    return (
      <svg width="210" height="145" viewBox="0 0 210 145">
        <polygon points="105,18 46,114 156,118" fill={faceFill} stroke={edgeColor} strokeWidth={edgeW} />
        <line x1="105" y1="18" x2="132" y2="68" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        <line x1="46" y1="114" x2="132" y2="68" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        <line x1="156" y1="118" x2="132" y2="68" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        {showV && verts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill="#EF4444" stroke="#fff" strokeWidth="2" />)}
      </svg>
    );
  }
  if (solid === 'pent_prism') {
    const top: Array<[number, number]> = [[105, 14], [154, 34], [136, 56], [74, 56], [56, 34]];
    const bot: Array<[number, number]> = [[105, 84], [154, 104], [136, 126], [74, 126], [56, 104]];
    const verts = [...top, ...bot];
    return (
      <svg width="210" height="145" viewBox="0 0 210 145">
        <polygon points={top.map((p) => p.join(',')).join(' ')} fill={faceFill} stroke={edgeColor} strokeWidth={edgeW} />
        <polygon points={`56,34 74,56 74,126 56,104`} fill={faceFill} fillOpacity="0.85" stroke={edgeColor} strokeWidth={edgeW} />
        <polygon points={`74,56 136,56 136,126 74,126`} fill={faceFill} fillOpacity="0.7" stroke={edgeColor} strokeWidth={edgeW} />
        <polygon points={`136,56 154,34 154,104 136,126`} fill={faceFill} fillOpacity="0.55" stroke={edgeColor} strokeWidth={edgeW} />
        <line x1="105" y1="14" x2="105" y2="84" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        <line x1="56" y1="104" x2="105" y2="84" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        <line x1="154" y1="104" x2="105" y2="84" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
        {showV && verts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.5" fill="#EF4444" stroke="#fff" strokeWidth="1.8" />)}
      </svg>
    );
  }
  // Triangular prism
  const verts: Array<[number, number]> = [[44, 108], [94, 34], [144, 108], [84, 80], [134, 16], [184, 80]];
  return (
    <svg width="210" height="145" viewBox="0 0 210 145">
      <polygon points="44,108 94,34 144,108" fill={faceFill} stroke={edgeColor} strokeWidth={edgeW} />
      <polygon points="94,34 144,108 184,80 134,16" fill={faceFill} fillOpacity="0.7" stroke={edgeColor} strokeWidth={edgeW} />
      <line x1="44" y1="108" x2="84" y2="80" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
      <line x1="84" y1="80" x2="184" y2="80" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
      <line x1="84" y1="80" x2="134" y2="16" stroke={edgeColor} strokeWidth="2" strokeDasharray="4 4" />
      {showV && verts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill="#EF4444" stroke="#fff" strokeWidth="2" />)}
    </svg>
  );
}

/* ============================================================================
 * LAB 4: SIMETRÍA AXIAL Y DOBLADO DE PAPEL (5 PATRONES + 6 RETOS)
 * ============================================================================ */
const MIRROR_PATTERNS: Array<{ labelEs: string; labelEn: string; cells: number[] }> = [
  { labelEs: 'Patrón #1 (Árbol)', labelEn: 'Pattern #1 (Tree)', cells: [1, 7, 13, 14, 19, 25] },
  { labelEs: 'Patrón #2 (Mariposa)', labelEn: 'Pattern #2 (Butterfly)', cells: [0, 6, 7, 14, 20, 24, 25, 30] },
  { labelEs: 'Patrón #3 (Corona)', labelEn: 'Pattern #3 (Crown)', cells: [2, 8, 12, 13, 14, 19, 20] },
  { labelEs: 'Patrón #4 (Cohete)', labelEn: 'Pattern #4 (Rocket)', cells: [2, 7, 8, 13, 14, 18, 19, 24] },
  { labelEs: 'Patrón #5 (Diamante)', labelEn: 'Pattern #5 (Diamond)', cells: [2, 7, 12, 18, 25, 32] }
];

const SYMMETRY_QUIZ: MiniQuizItem[] = [
  {
    promptEs: 'Una hoja se dobla 2 veces por la mitad (4 capas) y se hace 1 agujero en el centro de la esquina doblada. ¿Cuántos agujeros aparecen al desdoblarla?',
    promptEn: 'A sheet is folded twice in half (4 layers) and 1 hole is punched away from the edges. How many holes appear when unfolded?',
    optionsEs: ['2', '4', '6', '8'],
    optionsEn: ['2', '4', '6', '8'],
    correctIdx: 1,
    explainEs: 'Cada perforación atraviesa 4 capas → 1 × 4 = 4 agujeros simétricos.',
    explainEn: 'Each punch goes through 4 stacked layers → 1 × 4 = 4 symmetric holes.'
  },
  {
    promptEs: 'Si doblas una hoja 2 veces (4 capas) y haces 3 perforaciones separadas, ¿cuántos agujeros verás al abrirla?',
    promptEn: 'If you fold a sheet twice (4 layers) and punch 3 separate holes, how many holes will you see when unfolded?',
    optionsEs: ['6', '9', '12', '16'],
    optionsEn: ['6', '9', '12', '16'],
    correctIdx: 2,
    explainEs: '3 perforaciones × 4 capas = 12 agujeros.',
    explainEn: '3 punches × 4 layers = 12 holes.'
  },
  {
    promptEs: '¿Cuántos ejes de simetría tiene un rectángulo (que NO es cuadrado)?',
    promptEn: 'How many lines of symmetry does a non-square rectangle have?',
    optionsEs: ['1', '2', '4', '0'],
    optionsEn: ['1', '2', '4', '0'],
    correctIdx: 1,
    explainEs: 'Tiene exactamente 2 ejes: uno vertical por el centro y uno horizontal por el centro.',
    explainEn: 'It has exactly 2 lines of symmetry: vertical and horizontal through its center.'
  },
  {
    promptEs: 'Si en una cuadrícula de 6 columnas pintas la columna 1 (la segunda desde la izquierda), ¿en qué columna queda su reflejo respecto al eje central?',
    promptEn: 'On a 6-column grid, if you shade column 1 (second from the left), which column is its reflection across the center axis?',
    optionsEs: ['Columna 3', 'Columna 4', 'Columna 5', 'Columna 6'],
    optionsEn: ['Column 3', 'Column 4', 'Column 5', 'Column 6'],
    correctIdx: 1,
    explainEs: 'Usando índice 0..5: el reflejo de c=1 es 5 − 1 = 4 (la penúltima columna).',
    explainEn: 'Using 0..5 indexing: the reflection of c=1 is 5 − 1 = 4 (second from the right).'
  },
  {
    promptEs: '¿Cuántos ejes de simetría tiene un triángulo equilátero?',
    promptEn: 'How many lines of symmetry does an equilateral triangle have?',
    optionsEs: ['1', '2', '3', '6'],
    optionsEn: ['1', '2', '3', '6'],
    correctIdx: 2,
    explainEs: 'Un polígono regular de 3 lados tiene exactamente 3 ejes de simetría.',
    explainEn: 'A regular 3-sided polygon has exactly 3 lines of symmetry.'
  },
  {
    promptEs: 'Una hoja se dobla 3 veces por la mitad y se perfora 1 agujero lejos de los bordes. ¿Cuántos agujeros habrá al desdoblarla?',
    promptEn: 'A sheet is folded in half 3 times and 1 hole is punched away from the folds. How many holes appear when unfolded?',
    optionsEs: ['4', '6', '8', '12'],
    optionsEn: ['4', '6', '8', '12'],
    correctIdx: 2,
    explainEs: 'Cada doblez duplica las capas: 2 × 2 × 2 = 8 capas → 8 agujeros.',
    explainEn: 'Each fold doubles the layers: 2 × 2 × 2 = 8 layers → 8 holes.'
  }
];

function SymmetryFoldLab({ isEn, onComplete }: { isEn: boolean; onComplete: (s: number, m: number) => void }) {
  const [sub, setSub] = useState<'mirror' | 'fold' | 'quiz'>('mirror');
  const [patternIdx, setPatternIdx] = useState(0);
  const [rightPainted, setRightPainted] = useState<number[]>([]);
  const [mirrorVerdict, setMirrorVerdict] = useState<{ ok: boolean; msg: string } | null>(null);

  const [folds, setFolds] = useState<1 | 2>(2);
  const [punches, setPunches] = useState<number[]>([5]);
  const [unfolded, setUnfolded] = useState(false);

  const activePattern = MIRROR_PATTERNS[patternIdx];

  const expectedRight = useMemo(
    () =>
      activePattern.cells.map((idx) => {
        const r = Math.floor(idx / 6);
        const c = idx % 6;
        return r * 6 + (5 - c);
      }),
    [activePattern]
  );

  const unfoldedHoles = useMemo(() => {
    const out = new Set<number>();
    for (const idx of punches) {
      const r = Math.floor(idx / 4);
      const c = idx % 4;
      out.add(r * 4 + c);
      out.add(r * 4 + (3 - c));
      if (folds === 2) {
        out.add((3 - r) * 4 + c);
        out.add((3 - r) * 4 + (3 - c));
      }
    }
    return out;
  }, [punches, folds]);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h3>{isEn ? 'Axial Symmetry & Paper Folding Lab' : 'Laboratorio de Simetría Axial y Doblado de Papel'}</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className={`btn btn-sm ${sub === 'mirror' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSub('mirror')}>
            🪞 {isEn ? 'Mirror (5)' : 'Reflexión (5)'}
          </button>
          <button type="button" className={`btn btn-sm ${sub === 'fold' ? 'btn-sky' : 'btn-outline'}`} onClick={() => setSub('fold')}>
            📄 {isEn ? 'Paper Folding' : 'Doblado'}
          </button>
          <button type="button" className={`btn btn-sm ${sub === 'quiz' ? 'btn-amber' : 'btn-outline'}`} onClick={() => setSub('quiz')}>
            🎯 {isEn ? `Practice (${SYMMETRY_QUIZ.length})` : `Retos (${SYMMETRY_QUIZ.length})`}
          </button>
        </div>
      </div>

      {sub === 'quiz' ? (
        <MiniLabQuiz isEn={isEn} items={SYMMETRY_QUIZ} onComplete={onComplete} />
      ) : sub === 'mirror' ? (
        <div style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
            {MIRROR_PATTERNS.map((p, i) => (
              <button
                key={i}
                type="button"
                className={`btn btn-sm ${patternIdx === i ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  setPatternIdx(i);
                  setRightPainted([]);
                  setMirrorVerdict(null);
                }}
              >
                {isEn ? p.labelEn : p.labelEs}
              </button>
            ))}
          </div>

          <p style={{ color: 'var(--text-secondary)', marginBottom: 14 }}>
            {isEn
              ? 'Click squares on the RIGHT side of the red mirror axis to complete the exact axial reflection!'
              : 'Haz clic en las casillas de la DERECHA del eje rojo para pintar la reflexión simétrica exacta.'}
          </p>
          <div style={{ display: 'inline-grid', gridTemplateColumns: 'repeat(6, 40px)', gap: 4, position: 'relative', padding: 8, background: '#F8FAFC', borderRadius: 16, border: '2px solid var(--border-soft)' }}>
            <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 4, transform: 'translateX(-50%)', background: '#EF4444' }} />
            {Array.from({ length: 36 }).map((_, idx) => {
              const c = idx % 6;
              const isLeft = c < 3;
              const filled = isLeft ? activePattern.cells.includes(idx) : rightPainted.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isLeft}
                  onClick={() => {
                    setMirrorVerdict(null);
                    setRightPainted((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
                  }}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 8,
                    border: '2px solid #CBD5E1',
                    background: isLeft ? (filled ? '#0EA5E9' : '#FFFFFF') : filled ? '#22C55E' : '#FFFFFF',
                    cursor: isLeft ? 'default' : 'pointer'
                  }}
                />
              );
            })}
          </div>
          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const ok =
                  rightPainted.length === expectedRight.length &&
                  expectedRight.every((cell) => rightPainted.includes(cell));
                setMirrorVerdict({
                  ok,
                  msg: ok
                    ? isEn
                      ? 'Perfect axial symmetry! Try the next pattern!'
                      : '¡Simetría axial perfecta! ¡Prueba el siguiente patrón!'
                    : isEn
                      ? 'Not quite yet — check the distance of each green cell from the red center line!'
                      : 'Casi — revisa que cada cuadro verde esté a la misma distancia del eje rojo que su pareja azul.'
                });
                if (ok) onComplete(1, 1);
              }}
            >
              {isEn ? 'Verify Reflection' : 'Verificar Reflexión'}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => { setRightPainted([]); setMirrorVerdict(null); }}>
              <RotateCcw size={15} /> {isEn ? 'Clear' : 'Limpiar'}
            </button>
          </div>
          {mirrorVerdict && (
            <div className={`feedback-banner ${mirrorVerdict.ok ? 'ok' : 'err'}`} style={{ marginTop: 14, maxWidth: 520, marginInline: 'auto' }}>
              <span style={{ fontWeight: 800 }}>{mirrorVerdict.msg}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="fraction-grid">
          <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 12 }}>
              <button
                type="button"
                className={`btn btn-sm ${folds === 1 ? 'btn-amber' : 'btn-outline'}`}
                onClick={() => { setFolds(1); setPunches([0]); setUnfolded(false); }}
              >
                {isEn ? '1 Fold (2 layers)' : '1 Doblez (2 capas)'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${folds === 2 ? 'btn-amber' : 'btn-outline'}`}
                onClick={() => { setFolds(2); setPunches([5]); setUnfolded(false); }}
              >
                {isEn ? '2 Folds (4 layers)' : '2 Dobleces (4 capas)'}
              </button>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 10 }}>
              {isEn
                ? 'Click active cells on the folded paper to punch holes, then unfold!'
                : 'Haz clic en la zona doblada para perforar agujeros y luego desdobla la hoja.'}
            </p>
            <div style={{ display: 'inline-grid', gridTemplateColumns: 'repeat(4, 48px)', gap: 4, position: 'relative', padding: 8, background: '#FFFBEB', border: '2px solid #F59E0B', borderRadius: 14 }}>
              <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 3, transform: 'translateX(-50%)', background: '#EF4444' }} />
              {folds === 2 && <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 3, transform: 'translateY(-50%)', background: '#EF4444' }} />}
              {Array.from({ length: 16 }).map((_, idx) => {
                const r = Math.floor(idx / 4);
                const c = idx % 4;
                const activeFoldZone = folds === 1 ? c < 2 : r < 2 && c < 2;
                const hasHole = unfolded ? unfoldedHoles.has(idx) : punches.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={unfolded || !activeFoldZone}
                    onClick={() => setPunches((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]))}
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 8,
                      border: '2px solid #CBD5E1',
                      background: unfolded ? '#FFFFFF' : activeFoldZone ? '#FEF3C7' : '#E2E8F0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: !unfolded && activeFoldZone ? 'pointer' : 'default'
                    }}
                  >
                    {hasHole && <span style={{ width: 18, height: 18, borderRadius: '50%', background: '#1E293B', display: 'inline-block' }} />}
                  </button>
                );
              })}
            </div>
            <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center', gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setUnfolded((v) => !v);
                  if (!unfolded) onComplete(1, 1);
                }}
              >
                {unfolded ? (isEn ? 'Fold Back' : 'Volver a Doblar') : isEn ? 'Unfold Paper!' : '¡Desdoblar Hoja!'}
              </button>
            </div>
          </div>

          <div className="card card-compact" style={{ boxShadow: 'none' }}>
            <h4>{isEn ? 'Spatial Rule' : 'Regla del Doblado'}</h4>
            <p style={{ color: 'var(--text-secondary)', marginTop: 8, lineHeight: 1.6 }}>
              {isEn
                ? `You punched ${punches.length} hole(s) through ${folds === 1 ? 2 : 4} stacked layers → when unfolded you get ${unfoldedHoles.size} symmetric holes!`
                : `Perforaste ${punches.length} agujero(s) atravesando ${folds === 1 ? 2 : 4} capas dobladas → al desdoblar aparecen ${unfoldedHoles.size} agujeros simétricos.`}
            </p>
            <div className="kpi-card" style={{ marginTop: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                {isEn ? 'HOLES WHEN UNFOLDED' : 'AGUJEROS AL DESDOBLAR'}
              </div>
              <div className="kpi-value" style={{ color: 'var(--amber-dark)' }}>{unfoldedHoles.size}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * LAB 5: LECTURA DE GRÁFICOS (4 GRÁFICOS INTERACTIVOS + 4 PREGUNTAS)
 * ============================================================================ */
interface ChartDataset {
  nameEs: string;
  nameEn: string;
  unit: string;
  minY: number;
  maxY: number;
  points: Array<{ label: string; value: number }>;
  questionEs: string;
  questionEn: string;
  optionsEs: string[];
  optionsEn: string[];
  correctIdx: number;
  explainEs: string;
  explainEn: string;
}

const CHART_DATASETS: ChartDataset[] = [
  {
    nameEs: 'Temperatura (°C)',
    nameEn: 'Temperature (°C)',
    unit: '°C',
    minY: 10,
    maxY: 20,
    points: [
      { label: '9 a.m.', value: 12 },
      { label: '11 a.m.', value: 16 },
      { label: '1 p.m.', value: 18 },
      { label: '3 p.m.', value: 15 }
    ],
    questionEs: '¿Qué periodo tuvo el MAYOR cambio de temperatura (subida o bajada)?',
    questionEn: 'Which period had the GREATEST temperature change (rise or fall)?',
    optionsEs: ['9 a.m. → 11 a.m.', '11 a.m. → 1 p.m.', '1 p.m. → 3 p.m.'],
    optionsEn: ['9 a.m. → 11 a.m.', '11 a.m. → 1 p.m.', '1 p.m. → 3 p.m.'],
    correctIdx: 0,
    explainEs: 'De 9 a.m. a 11 a.m. cambió +4°C (frente a +2°C y −3°C).',
    explainEn: 'From 9 a.m. to 11 a.m. it changed by +4°C (vs +2°C and −3°C).'
  },
  {
    nameEs: 'Crecimiento Planta (cm)',
    nameEn: 'Plant Growth (cm)',
    unit: ' cm',
    minY: 0,
    maxY: 20,
    points: [
      { label: 'Sem 1', value: 4 },
      { label: 'Sem 2', value: 7 },
      { label: 'Sem 3', value: 14 },
      { label: 'Sem 4', value: 18 }
    ],
    questionEs: '¿Cuánto creció la planta en TOTAL desde la Semana 1 hasta la Semana 4?',
    questionEn: 'How much did the plant grow in TOTAL from Week 1 to Week 4?',
    optionsEs: ['11 cm', '14 cm', '18 cm'],
    optionsEn: ['11 cm', '14 cm', '18 cm'],
    correctIdx: 1,
    explainEs: '18 cm − 4 cm = 14 cm de crecimiento total.',
    explainEn: '18 cm − 4 cm = 14 cm of total growth.'
  },
  {
    nameEs: 'Libros Vendidos',
    nameEn: 'Books Sold',
    unit: '',
    minY: 0,
    maxY: 20,
    points: [
      { label: 'Lun', value: 10 },
      { label: 'Mar', value: 16 },
      { label: 'Mié', value: 8 },
      { label: 'Jue', value: 14 }
    ],
    questionEs: '¿En qué intervalo se produjo la MAYOR CAÍDA en ventas?',
    questionEn: 'During which interval did sales show the LARGEST DROP?',
    optionsEs: ['Lun → Mar', 'Mar → Mié', 'Mié → Jue'],
    optionsEn: ['Mon → Tue', 'Tue → Wed', 'Wed → Thu'],
    correctIdx: 1,
    explainEs: 'De Martes (16) a Miércoles (8) cayó 8 libros (−8).',
    explainEn: 'From Tuesday (16) to Wednesday (8) sales dropped by 8 books (−8).'
  },
  {
    nameEs: 'Puntajes Olimpiada',
    nameEn: 'Olympiad Scores',
    unit: ' pts',
    minY: 50,
    maxY: 100,
    points: [
      { label: 'R1', value: 65 },
      { label: 'R2', value: 75 },
      { label: 'R3', value: 95 },
      { label: 'R4', value: 85 }
    ],
    questionEs: '¿Cuál fue el aumento entre la Ronda 2 y la Ronda 3?',
    questionEn: 'What was the increase between Round 2 and Round 3?',
    optionsEs: ['+10 pts', '+15 pts', '+20 pts'],
    optionsEn: ['+10 pts', '+15 pts', '+20 pts'],
    correctIdx: 2,
    explainEs: '95 − 75 = +20 puntos de mejora en ese tramo.',
    explainEn: '95 − 75 = +20 points improvement in that segment.'
  }
];

function ChartsReadingLab({ isEn, onComplete }: { isEn: boolean; onComplete: (s: number, m: number) => void }) {
  const [chartIdx, setChartIdx] = useState(0);
  const [selectedPeriod, setSelectedPeriod] = useState<number>(0);
  const [quizAns, setQuizAns] = useState<number | null>(null);

  const ds = CHART_DATASETS[chartIdx];
  const pStart = ds.points[selectedPeriod];
  const pEnd = ds.points[selectedPeriod + 1];
  const delta = pEnd.value - pStart.value;
  const rangeY = ds.maxY - ds.minY;
  const ticks = Array.from({ length: 6 }, (_, i) => Math.round(ds.minY + (rangeY / 5) * i));

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3>{isEn ? 'Interactive Line Graph Analyzer (4 Datasets)' : 'Analizador Interactivo de Gráficos (4 Escenarios)'}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 2 }}>
            {isEn
              ? 'Switch between 4 olympiad charts, inspect each segment, and solve each question!'
              : 'Cambia entre 4 gráficos olímpicos, inspecciona cada tramo y responde cada pregunta.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {CHART_DATASETS.map((c, i) => (
            <button
              key={i}
              type="button"
              className={`btn btn-sm ${chartIdx === i ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => {
                setChartIdx(i);
                setSelectedPeriod(0);
                setQuizAns(null);
              }}
            >
              #{i + 1} {isEn ? c.nameEn : c.nameEs}
            </button>
          ))}
        </div>
      </div>

      <div className="fraction-grid">
        <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC', textAlign: 'center' }}>
          <svg width="320" height="190" viewBox="0 0 320 190">
            {ticks.map((v) => {
              const y = 154 - ((v - ds.minY) / rangeY) * 124;
              return (
                <g key={v}>
                  <line x1="42" y1={y} x2="296" y2={y} stroke="#E2E8F0" strokeWidth="1.5" />
                  <text x="34" y={y + 4} textAnchor="end" fontSize="10" fontWeight="800" fill="#64748B">{v}</text>
                </g>
              );
            })}
            <line x1="42" y1="24" x2="42" y2="154" stroke="#334155" strokeWidth="2" />
            <line x1="42" y1="154" x2="296" y2="154" stroke="#334155" strokeWidth="2" />
            {[0, 1, 2].map((seg) => {
              const x1 = 62 + seg * 76;
              const y1 = 154 - ((ds.points[seg].value - ds.minY) / rangeY) * 124;
              const x2 = 62 + (seg + 1) * 76;
              const y2 = 154 - ((ds.points[seg + 1].value - ds.minY) / rangeY) * 124;
              const active = seg === selectedPeriod;
              return (
                <line
                  key={seg}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={active ? '#F59E0B' : '#0EA5E9'}
                  strokeWidth={active ? 6 : 3}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedPeriod(seg)}
                />
              );
            })}
            {ds.points.map((d, i) => {
              const x = 62 + i * 76;
              const y = 154 - ((d.value - ds.minY) / rangeY) * 124;
              return (
                <g key={d.label}>
                  <circle cx={x} cy={y} r="6" fill="#0284C7" stroke="#fff" strokeWidth="2" />
                  <text x={x} y={y - 10} textAnchor="middle" fontSize="11" fontWeight="900" fill="#0F172A">
                    {d.value}{ds.unit}
                  </text>
                  <text x={x} y="174" textAnchor="middle" fontSize="11" fontWeight="800" fill="#334155">{d.label}</text>
                </g>
              );
            })}
          </svg>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
            {[0, 1, 2].map((seg) => (
              <button
                key={seg}
                type="button"
                className={`btn btn-sm ${selectedPeriod === seg ? 'btn-amber' : 'btn-outline'}`}
                onClick={() => setSelectedPeriod(seg)}
              >
                {ds.points[seg].label} → {ds.points[seg + 1].label}
              </button>
            ))}
          </div>
        </div>

        <div className="card card-compact" style={{ boxShadow: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ padding: 14, borderRadius: 14, background: '#E0F2FE' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0369A1' }}>
              {isEn ? 'SELECTED SEGMENT CHANGE' : 'CAMBIO EN EL TRAMO SELECCIONADO'}
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, marginTop: 4 }}>
              {pStart.value}{ds.unit} → {pEnd.value}{ds.unit} ({delta > 0 ? `+${delta}` : `${delta}`}{ds.unit} · |{Math.abs(delta)}{ds.unit}|)
            </div>
          </div>

          <strong>{isEn ? ds.questionEn : ds.questionEs}</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(isEn ? ds.optionsEn : ds.optionsEs).map((label, optIdx) => (
              <button
                key={optIdx}
                type="button"
                className={`option-btn ${quizAns === optIdx ? (optIdx === ds.correctIdx ? 'correct' : 'wrong') : ''}`}
                style={{ padding: '10px 14px' }}
                onClick={() => {
                  setQuizAns(optIdx);
                  if (optIdx === ds.correctIdx) onComplete(1, 1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {quizAns !== null && (
            <p style={{ fontSize: '0.88rem', fontWeight: 800, color: quizAns === ds.correctIdx ? 'var(--green-dark)' : 'var(--coral-dark)' }}>
              {isEn ? ds.explainEn : ds.explainEs}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAB 6: ÁREAS Y PERÍMETROS DE FIGURAS COMPUESTAS (L-SHAPE) + 6 RETOS
 * ============================================================================ */
const COMPOSITE_CHALLENGES = [
  { topW: 3, topH: 4, botW: 7, botH: 3, ask: 'area' as const, answer: 33 },
  { topW: 3, topH: 4, botW: 7, botH: 3, ask: 'perimeter' as const, answer: 28 },
  { topW: 4, topH: 4, botW: 6, botH: 4, ask: 'area' as const, answer: 40 },
  { topW: 4, topH: 4, botW: 6, botH: 4, ask: 'perimeter' as const, answer: 28 },
  { topW: 2, topH: 5, botW: 8, botH: 3, ask: 'area' as const, answer: 34 },
  { topW: 5, topH: 3, botW: 9, botH: 4, ask: 'perimeter' as const, answer: 32 }
];

function CompositeAreaPerimeterLab({ isEn, onComplete }: { isEn: boolean; onComplete: (s: number, m: number) => void }) {
  const [sub, setSub] = useState<'explorer' | 'quiz'>('explorer');
  const [topW, setTopW] = useState(4);
  const [topH, setTopH] = useState(4);
  const [botW, setBotW] = useState(6);
  const [botH, setBotH] = useState(4);
  const [showOuterOnly, setShowOuterOnly] = useState(true);

  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [ans, setAns] = useState('');
  const [fb, setFb] = useState<{ ok: boolean; text: string } | null>(null);
  const [done, setDone] = useState(false);

  const maxW = Math.max(topW, botW);
  const stepW = Math.abs(botW - topW);
  const perimeter = 2 * (maxW + topH + botH);
  const areaTop = topW * topH;
  const areaBot = botW * botH;
  const totalArea = areaTop + areaBot;

  const scale = 18;
  const x0 = 46;
  const y0 = 24;
  const tw = topW * scale;
  const th = topH * scale;
  const bw = botW * scale;
  const bh = botH * scale;

  const cq = COMPOSITE_CHALLENGES[step];

  function checkComposite() {
    if (!ans.trim() || fb) return;
    const ok = Number(ans) === cq.answer;
    const nextScore = score + (ok ? 1 : 0);
    setScore(nextScore);
    const explainEs =
      cq.ask === 'area'
        ? `Área = (${cq.topW}×${cq.topH}) + (${cq.botW}×${cq.botH}) = ${cq.topW * cq.topH} + ${cq.botW * cq.botH} = ${cq.answer} u².`
        : `Perímetro = 2 × (${Math.max(cq.topW, cq.botW)} + ${cq.topH + cq.botH}) = ${cq.answer} u.`;
    const explainEn =
      cq.ask === 'area'
        ? `Area = (${cq.topW}×${cq.topH}) + (${cq.botW}×${cq.botH}) = ${cq.topW * cq.topH} + ${cq.botW * cq.botH} = ${cq.answer} u².`
        : `Perimeter = 2 × (${Math.max(cq.topW, cq.botW)} + ${cq.topH + cq.botH}) = ${cq.answer} u.`;
    setFb({ ok, text: isEn ? explainEn : explainEs });
    if (step + 1 >= COMPOSITE_CHALLENGES.length) {
      setDone(true);
      onComplete(nextScore, COMPOSITE_CHALLENGES.length);
    }
  }

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3>{isEn ? 'Composite Shapes: Area vs. Perimeter Explorer' : 'Constructor de Figuras Compuestas: Área y Perímetro'}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 2 }}>
            {isEn
              ? 'Notice that the shared inner seam does NOT count toward the outer perimeter!'
              : 'Observa por qué la línea interior donde se unen el cuadrado y el rectángulo NO se suma al perímetro exterior.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className={`btn btn-sm ${sub === 'explorer' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSub('explorer')}>
            📐 {isEn ? 'Explorer' : 'Constructor'}
          </button>
          <button type="button" className={`btn btn-sm ${sub === 'quiz' ? 'btn-amber' : 'btn-outline'}`} onClick={() => setSub('quiz')}>
            🎯 {isEn ? `Challenges (${COMPOSITE_CHALLENGES.length})` : `Retos (${COMPOSITE_CHALLENGES.length})`}
          </button>
        </div>
      </div>

      {sub === 'quiz' ? (
        <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <span className="badge-chip chip-amber">
              {isEn ? `Challenge ${step + 1} / ${COMPOSITE_CHALLENGES.length}` : `Reto ${step + 1} / ${COMPOSITE_CHALLENGES.length}`}
            </span>
            <span className="badge-chip chip-green">
              {isEn ? `Score: ${score}` : `Aciertos: ${score}`}
            </span>
          </div>
          <div className="fraction-grid" style={{ alignItems: 'center' }}>
            <div style={{ textAlign: 'center' }}>
              <svg width={44 + Math.max(cq.topW, cq.botW) * 16 + 34} height={24 + (cq.topH + cq.botH) * 16 + 30}>
                <rect x={44} y={24} width={cq.topW * 16} height={cq.topH * 16} fill="#DCFCE7" stroke="#15803D" strokeWidth="2.5" />
                <rect x={44} y={24 + cq.topH * 16} width={cq.botW * 16} height={cq.botH * 16} fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
                <text x={36} y={24 + cq.topH * 8 + 4} textAnchor="end" fontSize="11" fontWeight="900">{cq.topH}</text>
                <text x={36} y={24 + cq.topH * 16 + cq.botH * 8 + 4} textAnchor="end" fontSize="11" fontWeight="900">{cq.botH}</text>
                <text x={44 + cq.topW * 8} y={16} textAnchor="middle" fontSize="11" fontWeight="900">{cq.topW}</text>
                <text x={44 + cq.botW * 8} y={24 + (cq.topH + cq.botH) * 16 + 16} textAnchor="middle" fontSize="11" fontWeight="900">{cq.botW}</text>
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h4>
                {cq.ask === 'area'
                  ? isEn
                    ? `Calculate the TOTAL AREA of this L-shape (top ${cq.topW}×${cq.topH}, bottom ${cq.botW}×${cq.botH}):`
                    : `Calcula el ÁREA TOTAL de esta figura en L (arriba ${cq.topW}×${cq.topH}, abajo ${cq.botW}×${cq.botH}):`
                  : isEn
                    ? `Calculate the OUTER PERIMETER of this L-shape (top ${cq.topW}×${cq.topH}, bottom ${cq.botW}×${cq.botH}):`
                    : `Calcula el PERÍMETRO EXTERIOR de esta figura en L (arriba ${cq.topW}×${cq.topH}, abajo ${cq.botW}×${cq.botH}):`}
              </h4>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="number"
                  className="form-input"
                  style={{ width: 120 }}
                  placeholder="?"
                  value={ans}
                  disabled={Boolean(fb)}
                  onChange={(e) => setAns(e.target.value)}
                />
                <strong>{cq.ask === 'area' ? 'u²' : 'u'}</strong>
                {!fb ? (
                  <button type="button" className="btn btn-primary" disabled={!ans.trim()} onClick={checkComposite}>
                    {isEn ? 'Check' : 'Verificar'}
                  </button>
                ) : !done ? (
                  <button
                    type="button"
                    className="btn btn-sky"
                    onClick={() => {
                      setStep((s) => s + 1);
                      setAns('');
                      setFb(null);
                    }}
                  >
                    {isEn ? 'Next →' : 'Siguiente →'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-amber"
                    onClick={() => {
                      setStep(0);
                      setScore(0);
                      setAns('');
                      setFb(null);
                      setDone(false);
                    }}
                  >
                    <RotateCcw size={14} /> {isEn ? 'Restart' : 'Repetir'}
                  </button>
                )}
              </div>
              {fb && (
                <div className={`feedback-banner ${fb.ok ? 'ok' : 'err'}`}>
                  <span style={{ fontWeight: 800 }}>{fb.text}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="fraction-grid">
          <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC', textAlign: 'center' }}>
            <svg width={x0 + maxW * scale + 50} height={y0 + th + bh + 38} viewBox={`0 0 ${x0 + maxW * scale + 50} ${y0 + th + bh + 38}`}>
              <rect x={x0} y={y0} width={tw} height={th} fill="#DCFCE7" stroke="#86EFAC" strokeWidth="1.5" />
              <rect x={x0} y={y0 + th} width={bw} height={bh} fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1.5" />
              <line
                x1={x0}
                y1={y0 + th}
                x2={x0 + Math.min(tw, bw)}
                y2={y0 + th}
                stroke="#94A3B8"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
              {showOuterOnly && (
                <polygon
                  points={`${x0},${y0} ${x0 + tw},${y0} ${x0 + tw},${y0 + th} ${x0 + bw},${y0 + th} ${x0 + bw},${y0 + th + bh} ${x0},${y0 + th + bh}`}
                  fill="none"
                  stroke="#EA580C"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
              )}
              <text x={x0 + tw / 2} y={y0 + th / 2 + 5} textAnchor="middle" fontSize="12" fontWeight="900" fill="#14532D">
                A = {areaTop}
              </text>
              <text x={x0 + bw / 2} y={y0 + th + bh / 2 + 5} textAnchor="middle" fontSize="12" fontWeight="900" fill="#0369A1">
                B = {areaBot}
              </text>
              <text x={x0 - 8} y={y0 + th / 2 + 4} textAnchor="end" fontSize="11" fontWeight="900">{topH}</text>
              <text x={x0 - 8} y={y0 + th + bh / 2 + 4} textAnchor="end" fontSize="11" fontWeight="900">{botH}</text>
              <text x={x0 + tw / 2} y={y0 - 6} textAnchor="middle" fontSize="11" fontWeight="900">{topW}</text>
              <text x={x0 + bw / 2} y={y0 + th + bh + 18} textAnchor="middle" fontSize="11" fontWeight="900">{botW}</text>
            </svg>
            <div>
              <button type="button" className="btn btn-amber btn-sm" onClick={() => setShowOuterOnly((v) => !v)}>
                {showOuterOnly
                  ? isEn
                    ? 'Outer Perimeter Highlighted (Orange)'
                    : 'Perímetro Exterior Resaltado (Naranja)'
                  : isEn
                    ? 'Highlight Outer Perimeter'
                    : 'Resaltar Perímetro Exterior'}
              </button>
            </div>
          </div>

          <div className="card card-compact" style={{ boxShadow: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label className="form-label">
                {isEn ? `Top width: ${topW}` : `Ancho arriba: ${topW}`}
                <input type="range" min={2} max={7} value={topW} onChange={(e) => setTopW(Number(e.target.value))} style={{ width: '100%' }} />
              </label>
              <label className="form-label">
                {isEn ? `Top height: ${topH}` : `Alto arriba: ${topH}`}
                <input type="range" min={2} max={6} value={topH} onChange={(e) => setTopH(Number(e.target.value))} style={{ width: '100%' }} />
              </label>
              <label className="form-label">
                {isEn ? `Bottom width: ${botW}` : `Ancho abajo: ${botW}`}
                <input type="range" min={3} max={9} value={botW} onChange={(e) => setBotW(Number(e.target.value))} style={{ width: '100%' }} />
              </label>
              <label className="form-label">
                {isEn ? `Bottom height: ${botH}` : `Alto abajo: ${botH}`}
                <input type="range" min={2} max={6} value={botH} onChange={(e) => setBotH(Number(e.target.value))} style={{ width: '100%' }} />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="kpi-card" style={{ padding: 12 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)' }}>{isEn ? 'OUTER PERIMETER' : 'PERÍMETRO EXTERIOR'}</div>
                <div className="kpi-value" style={{ fontSize: '1.6rem', color: '#EA580C' }}>{perimeter} u</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  {topH + botH} + {botW} + {botH} + {stepW} + {topH} + {topW}
                </div>
              </div>
              <div className="kpi-card" style={{ padding: 12 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)' }}>{isEn ? 'TOTAL AREA (A + B)' : 'ÁREA TOTAL (A + B)'}</div>
                <div className="kpi-value" style={{ fontSize: '1.6rem', color: 'var(--green-dark)' }}>{totalArea} u²</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  {areaTop} + {areaBot}
                </div>
              </div>
            </div>

            <button type="button" className="btn btn-primary btn-sm" onClick={() => onComplete(1, 1)}>
              <Sparkles size={14} /> {isEn ? 'Save Exploration (+XP)' : 'Registrar Práctica (+XP)'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * LAB 7: PROBABILIDAD DE SUMA PAR O IMPAR (6 RULETAS + 6 RETOS)
 * ============================================================================ */
const SPINNER_PRESETS = [
  { labelEs: 'A{1,2,3} × B{1,2}', labelEn: 'A{1,2,3} × B{1,2}', a: [1, 2, 3], b: [1, 2] },
  { labelEs: 'A{1,2,3} × B{1,2,3}', labelEn: 'A{1,2,3} × B{1,2,3}', a: [1, 2, 3], b: [1, 2, 3] },
  { labelEs: 'Impar: A{1,3,5} × B{2,4}', labelEn: 'Odd: A{1,3,5} × B{2,4}', a: [1, 3, 5], b: [2, 4] },
  { labelEs: 'Par: A{2,4,6} × B{2,4}', labelEn: 'Even: A{2,4,6} × B{2,4}', a: [2, 4, 6], b: [2, 4] },
  { labelEs: 'A{1,2,3,4} × B{1,2}', labelEn: 'A{1,2,3,4} × B{1,2}', a: [1, 2, 3, 4], b: [1, 2] },
  { labelEs: 'A{1,3,4} × B{1,3,5}', labelEn: 'A{1,3,4} × B{1,3,5}', a: [1, 3, 4], b: [1, 3, 5] }
];

const PARITY_QUIZ: MiniQuizItem[] = [
  {
    promptEs: 'Con Ruleta A {1, 2, 3} y Ruleta B {1, 2, 3}, ¿cuántas de las 9 sumas posibles son PARES?',
    promptEn: 'With Spinner A {1, 2, 3} and Spinner B {1, 2, 3}, how many of the 9 possible sums are EVEN?',
    optionsEs: ['4 de 9', '5 de 9', '6 de 9', '3 de 9'],
    optionsEn: ['4 out of 9', '5 out of 9', '6 out of 9', '3 out of 9'],
    correctIdx: 1,
    explainEs: 'Impar+Impar (2×2=4) + Par+Par (1×1=1) = 5 sumas pares de 9.',
    explainEn: 'Odd+Odd (2×2=4) + Even+Even (1×1=1) = 5 even sums out of 9.'
  },
  {
    promptEs: 'Si sumas un número IMPAR y otro número IMPAR, el resultado es SIEMPRE:',
    promptEn: 'If you add an ODD number and another ODD number, the sum is ALWAYS:',
    optionsEs: ['Par', 'Impar', 'Múltiplo de 3', 'Depende del tamaño'],
    optionsEn: ['Even', 'Odd', 'Multiple of 3', 'Depends on size'],
    correctIdx: 0,
    explainEs: 'Impar + Impar = Par siempre (por ejemplo, 3 + 5 = 8).',
    explainEn: 'Odd + Odd = Even always (for example, 3 + 5 = 8).'
  },
  {
    promptEs: 'Ruleta A tiene {2, 4, 6} y Ruleta B tiene {2, 4}. ¿Cuál es P(suma IMPAR)?',
    promptEn: 'Spinner A has {2, 4, 6} and Spinner B has {2, 4}. What is P(ODD sum)?',
    optionsEs: ['0 (Imposible)', '1/3', '1/2', '1 (Seguro)'],
    optionsEn: ['0 (Impossible)', '1/3', '1/2', '1 (Certain)'],
    correctIdx: 0,
    explainEs: 'Ambas ruletas solo tienen pares, y Par + Par siempre es Par → P(Impar) = 0.',
    explainEn: 'Both spinners only have even numbers, and Even + Even is always Even → P(Odd) = 0.'
  },
  {
    promptEs: 'Ruleta A {1, 3, 4} y Ruleta B {1, 3, 5}. ¿Cuál es la probabilidad de suma PAR?',
    promptEn: 'Spinner A {1, 3, 4} and Spinner B {1, 3, 5}. What is the probability of an EVEN sum?',
    optionsEs: ['1/3', '1/2', '2/3', '5/9'],
    optionsEn: ['1/3', '1/2', '2/3', '5/9'],
    correctIdx: 2,
    explainEs: 'B siempre es Impar, así que la suma es Par cuando A es Impar (1 o 3): 2 de 3 = 2/3.',
    explainEn: 'B is always Odd, so the sum is Even whenever A is Odd (1 or 3): 2 out of 3 = 2/3.'
  },
  {
    promptEs: 'Al girar A {1, 2, 3, 4} y B {1, 2}, ¿cuál es P(suma PAR)?',
    promptEn: 'When spinning A {1, 2, 3, 4} and B {1, 2}, what is P(EVEN sum)?',
    optionsEs: ['1/4', '3/8', '1/2', '5/8'],
    optionsEn: ['1/4', '3/8', '1/2', '5/8'],
    correctIdx: 2,
    explainEs: '4 de los 8 resultados dan suma par: 4/8 = 1/2.',
    explainEn: '4 out of 8 outcomes give an even sum: 4/8 = 1/2.'
  },
  {
    promptEs: 'Si multiplicas un número PAR por cualquier número entero, el producto es siempre:',
    promptEn: 'If you multiply an EVEN number by any integer, the product is always:',
    optionsEs: ['Par', 'Impar', 'Primo', 'Mayor que 10'],
    optionsEn: ['Even', 'Odd', 'Prime', 'Greater than 10'],
    correctIdx: 0,
    explainEs: 'Todo número par contiene un factor 2, por lo que el producto siempre es múltiplo de 2 (Par).',
    explainEn: 'Every even number has a factor of 2, so the product is always a multiple of 2 (Even).'
  }
];

function ParityProbabilityLab({ isEn, onComplete }: { isEn: boolean; onComplete: (s: number, m: number) => void }) {
  const [sub, setSub] = useState<'sim' | 'quiz'>('sim');
  const [presetIdx, setPresetIdx] = useState(0);
  const [lastSpin, setLastSpin] = useState<{ a: number; b: number; sum: number } | null>(null);
  const [trials, setTrials] = useState({ total: 0, even: 0 });

  const preset = SPINNER_PRESETS[presetIdx];
  const pairs = useMemo(() => {
    const out: Array<{ a: number; b: number; sum: number; isEven: boolean }> = [];
    for (const a of preset.a) {
      for (const b of preset.b) {
        const sum = a + b;
        out.push({ a, b, sum, isEven: sum % 2 === 0 });
      }
    }
    return out;
  }, [preset]);

  const evenCount = pairs.filter((p) => p.isEven).length;
  const oddCount = pairs.length - evenCount;
  const gEven = gcd(evenCount, pairs.length);
  const gOdd = gcd(oddCount, pairs.length);

  function spinOnce() {
    const a = preset.a[Math.floor(Math.random() * preset.a.length)];
    const b = preset.b[Math.floor(Math.random() * preset.b.length)];
    const sum = a + b;
    setLastSpin({ a, b, sum });
    setTrials((prev) => {
      const next = { total: prev.total + 1, even: prev.even + (sum % 2 === 0 ? 1 : 0) };
      if (next.total === 5) onComplete(1, 1);
      return next;
    });
  }

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3>{isEn ? 'Spinners Lab: Even vs. Odd Sum Probability' : 'Laboratorio de Ruletas: Probabilidad de Suma Par o Impar'}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 2 }}>
            {isEn
              ? 'Experiment with 6 spinner setups or solve 6 parity probability challenges!'
              : 'Experimenta con 6 configuraciones de ruletas o resuelve 6 retos de probabilidad.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className={`btn btn-sm ${sub === 'sim' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSub('sim')}>
            🎡 {isEn ? 'Simulator (6)' : 'Simulador (6)'}
          </button>
          <button type="button" className={`btn btn-sm ${sub === 'quiz' ? 'btn-amber' : 'btn-outline'}`} onClick={() => setSub('quiz')}>
            🎯 {isEn ? `Practice (${PARITY_QUIZ.length})` : `Retos (${PARITY_QUIZ.length})`}
          </button>
        </div>
      </div>

      {sub === 'quiz' ? (
        <MiniLabQuiz isEn={isEn} items={PARITY_QUIZ} onComplete={onComplete} />
      ) : (
        <>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {SPINNER_PRESETS.map((p, i) => (
              <button
                key={i}
                type="button"
                className={`btn btn-sm ${presetIdx === i ? 'btn-amber' : 'btn-outline'}`}
                onClick={() => {
                  setPresetIdx(i);
                  setLastSpin(null);
                  setTrials({ total: 0, even: 0 });
                }}
              >
                {isEn ? p.labelEn : p.labelEs}
              </button>
            ))}
          </div>

          <div className="fraction-grid">
            <div className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 18, flexWrap: 'wrap', marginBottom: 12 }}>
                <div>
                  <strong>Spinner A</strong>
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 6 }}>
                    {preset.a.map((v) => (
                      <span
                        key={v}
                        className={`badge-chip ${lastSpin?.a === v ? 'chip-green' : 'chip-sky'}`}
                        style={{ fontSize: '1.1rem', padding: '8px 14px' }}
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <strong>Spinner B</strong>
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 6 }}>
                    {preset.b.map((v) => (
                      <span
                        key={v}
                        className={`badge-chip ${lastSpin?.b === v ? 'chip-green' : 'chip-amber'}`}
                        style={{ fontSize: '1.1rem', padding: '8px 14px' }}
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <button type="button" className="btn btn-primary btn-lg" onClick={spinOnce}>
                🎡 {isEn ? 'Spin Both Spinners!' : '¡Girar Ambas Ruletas!'}
              </button>

              {lastSpin && (
                <div style={{ marginTop: 14, fontWeight: 900, fontSize: '1.15rem' }}>
                  {lastSpin.a} + {lastSpin.b} = {lastSpin.sum}{' '}
                  <span className={`badge-chip ${lastSpin.sum % 2 === 0 ? 'chip-green' : 'chip-amber'}`}>
                    {lastSpin.sum % 2 === 0 ? (isEn ? 'EVEN' : 'PAR') : isEn ? 'ODD' : 'IMPAR'}
                  </span>
                </div>
              )}

              {trials.total > 0 && (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 8 }}>
                  {isEn
                    ? `Your spins: ${trials.even}/${trials.total} even (${Math.round((trials.even / trials.total) * 100)}%) · Spin 5 times for +XP!`
                    : `Tus giros: ${trials.even}/${trials.total} pares (${Math.round((trials.even / trials.total) * 100)}%) · ¡Gira 5 veces para ganar +XP!`}
                </p>
              )}

              <div style={{ marginTop: 14, padding: 12, borderRadius: 12, background: '#FFFFFF', border: '1px solid var(--border-soft)', fontSize: '0.84rem', fontWeight: 800 }}>
                {isEn
                  ? 'Parity Rules: Even + Even = Even · Odd + Odd = Even · Even + Odd = Odd'
                  : 'Reglas de Paridad: Par + Par = Par · Impar + Impar = Par · Par + Impar = Impar'}
              </div>
            </div>

            {/* Sample Space Table */}
            <div className="card card-compact" style={{ boxShadow: 'none' }}>
              <h4 style={{ marginBottom: 10 }}>
                {isEn ? `All ${pairs.length} Equally Likely Sums` : `Todos los ${pairs.length} Resultados Posibles`}
              </h4>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>A \ B</th>
                    {preset.b.map((b) => (
                      <th key={b}>B = {b}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preset.a.map((a) => (
                    <tr key={a}>
                      <td>
                        <strong>A = {a}</strong>
                      </td>
                      {preset.b.map((b) => {
                        const sum = a + b;
                        const even = sum % 2 === 0;
                        return (
                          <td key={b}>
                            <span className={`badge-chip ${even ? 'chip-green' : 'chip-amber'}`}>
                              {a}+{b}={sum} ({even ? (isEn ? 'Even' : 'Par') : isEn ? 'Odd' : 'Impar'})
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
                <div className="kpi-card" style={{ padding: 12 }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--green-dark)' }}>
                    {isEn ? 'P(EVEN SUM)' : 'P(SUMA PAR)'}
                  </div>
                  <div className="kpi-value" style={{ fontSize: '1.5rem', color: 'var(--green-dark)' }}>
                    {evenCount}/{pairs.length} = {evenCount / gEven}/{pairs.length / gEven}
                  </div>
                </div>
                <div className="kpi-card" style={{ padding: 12 }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--amber-dark)' }}>
                    {isEn ? 'P(ODD SUM)' : 'P(SUMA IMPAR)'}
                  </div>
                  <div className="kpi-value" style={{ fontSize: '1.5rem', color: 'var(--amber-dark)' }}>
                    {oddCount}/{pairs.length} = {oddCount / gOdd}/{pairs.length / gOdd}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { BookOpen, Check, Compass, Crown, Play, Timer } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { LocalizedQuestion, OlympiadModule, UnitItem } from '../../types';
import { LessonPlayer } from '../../components/player/LessonPlayer';
import { OliMascot } from '../../components/common/OliMascot';

import type { LabTopicId } from './OlympiadLabsHub';

interface MathPathViewProps {
  module: OlympiadModule;
  grade: number;
  language: 'es' | 'en';
  onLanguageChange: (lang: 'es' | 'en') => void;
  onOpenLab: (topic?: LabTopicId) => void;
  onOpenMockExam: () => void;
}

function inferLabTopic(unit: UnitItem): LabTopicId {
  const t = `${unit.title} ${unit.title_en}`.toLowerCase();
  if (t.includes('porcentaj') || t.includes('percent')) return 'percentages';
  if (t.includes('promedi') || t.includes('averag')) return 'averages';
  if (t.includes('resto') || t.includes('remainder')) return 'remainder';
  if (t.includes('2d') || t.includes('3d') || t.includes('sólid')) return 'shapes2d3d';
  if (t.includes('simetr') || t.includes('symmetr') || t.includes('papel')) return 'symmetry';
  if (t.includes('gráfic') || t.includes('chart') || t.includes('graph')) return 'charts';
  if (t.includes('compuest') || t.includes('composite')) return 'composite';
  if (t.includes('par') || t.includes('probabil') || t.includes('even')) return 'parity';
  return 'fractions';
}

export function MathPathView({
  module,
  grade,
  language,
  onLanguageChange,
  onOpenLab,
  onOpenMockExam
}: MathPathViewProps) {
  const isEn = language === 'en';
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSession, setActiveSession] = useState<{
    unit: UnitItem;
    questions: LocalizedQuestion[];
  } | null>(null);

  async function loadUnits() {
    setLoading(true);
    try {
      const data = await apiRequest<{ units: UnitItem[] }>(
        `/api/modules/${module.slug}/units?grade=${grade}&track=general`
      );
      setUnits(data.units);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUnits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade, module.slug]);

  async function startUnit(unit: UnitItem) {
    const data = await apiRequest<{ questions: LocalizedQuestion[] }>(
      `/api/modules/units/${unit.id}/questions?lang=${language}`
    );
    setActiveSession({ unit, questions: data.questions });
  }

  if (activeSession) {
    return (
      <LessonPlayer
        title={isEn && activeSession.unit.title_en ? activeSession.unit.title_en : activeSession.unit.title}
        moduleId={module.id}
        unitId={activeSession.unit.id}
        language={language}
        questions={activeSession.questions}
        onExit={() => {
          setActiveSession(null);
          loadUnits();
        }}
      />
    );
  }

  const categoryName =
    grade <= 4 ? 'Ecolier (3°–4°)' : grade <= 6 ? 'Benjamin (5°–6°)' : 'Cadet (7°–8°)';

  return (
    <div>
      <div className="module-banner banner-math">
        <div>
          <span className="badge-chip" style={{ background: 'rgba(255,255,255,0.22)', color: '#fff', marginBottom: 8 }}>
            Canguro Matemático / Math Kangaroo · {categoryName}
          </span>
          <h2 style={{ fontSize: '1.85rem' }}>
            {isEn ? 'Math Olympiad Training Path' : 'Ruta de Olimpiada de Matemáticas'}
          </h2>
          <p style={{ opacity: 0.94, marginTop: 4 }}>
            {isEn
              ? 'Switch anytime between English and Spanish exams, use 9 interactive theory labs (including Percentages & Averages), and master 3–5 pt problems.'
              : 'Cambia entre Español e Inglés cuando quieras, usa 9 laboratorios interactivos (incluyendo Porcentajes y Promedios) y domina retos de 3 a 5 puntos.'}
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

      <div className="path-layout">
        <div>
          {loading ? (
            <div className="card" style={{ textAlign: 'center', padding: 40 }}>
              {isEn ? 'Loading your olympiad path...' : 'Cargando tu ruta olímpica...'}
            </div>
          ) : (
            <div className="sinuous-path">
              {units.map((unit, idx) => {
                const completed = unit.attempts_count > 0;
                const isLab = unit.unit_type === 'interactive_lab';
                const offsetClass = idx % 3 === 1 ? 'offset-right' : idx % 3 === 2 ? 'offset-left' : '';
                const unitTitle = isEn && unit.title_en ? unit.title_en : unit.title;
                const unitSub = isEn && unit.subtitle_en ? unit.subtitle_en : unit.subtitle;

                return (
                  <div key={unit.id} className={`path-node-row ${offsetClass}`}>
                    <button
                      type="button"
                      className={`path-circle-btn ${completed ? 'completed' : isLab ? 'lab' : 'math'}`}
                      onClick={() => startUnit(unit)}
                      title={unitTitle}
                    >
                      {completed ? <Crown size={28} /> : isLab ? <Compass size={28} /> : <BookOpen size={26} />}
                      <span style={{ fontSize: '0.72rem', marginTop: 2 }}>U{idx + 1}</span>
                    </button>

                    <div className="path-unit-card">
                      <div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                          <span className={`badge-chip ${isLab ? 'chip-sky' : 'chip-green'}`}>
                            {isLab
                              ? `${isEn ? 'Lab + ' : 'Lab + '}${unit.question_count} ${isEn ? 'problems' : 'retos'}`
                              : `${unit.question_count} ${isEn ? 'problems' : 'retos'}`}
                          </span>
                          {completed && (
                            <span className="badge-chip chip-amber">
                              <Check size={13} /> {Math.round((unit.best_ratio || 0) * 100)}%
                            </span>
                          )}
                        </div>
                        <h3 style={{ fontSize: '1.12rem' }}>{unitTitle}</h3>
                        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 2 }}>{unitSub}</p>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => startUnit(unit)}>
                          <Play size={14} /> {isEn ? 'Start' : 'Practicar'}
                        </button>
                        {isLab && (
                          <button type="button" className="btn btn-sky btn-sm" onClick={() => onOpenLab(inferLabTopic(unit))}>
                            <Compass size={14} /> {isEn ? 'Open Lab' : 'Abrir Lab'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Companion Panel */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card card-compact">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <OliMascot size={54} mood="happy" />
              <div>
                <strong style={{ fontSize: '1rem' }}>
                  {isEn ? '9 Interactive Math Labs' : '9 Laboratorios Interactivos'}
                </strong>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {isEn
                    ? 'Fractions, Percentages, Averages, 2D/3D, Symmetry, Charts, Area & Probability'
                    : 'Fracciones, Porcentajes, Promedios, 2D/3D, Simetría, Gráficos, Áreas y Par/Impar'}
                </p>
              </div>
            </div>
            <button type="button" className="btn btn-sky" style={{ width: '100%' }} onClick={() => onOpenLab('fractions')}>
              <Compass size={16} /> {isEn ? 'Open Interactive Labs' : 'Abrir Laboratorios'}
            </button>
          </div>

          <div className="card card-compact">
            <strong style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Timer size={18} color="#16A34A" />
              {isEn ? 'Timed Olympiad Mock' : 'Simulacro Oficial Canguro'}
            </strong>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: '8px 0 14px', lineHeight: 1.5 }}>
              {isEn
                ? `Test yourself with a real Grade ${grade} Math Kangaroo mock exam in English or Spanish.`
                : `Ponte a prueba con un simulacro cronometrado de ${grade}° grado en Español o Inglés.`}
            </p>
            <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={onOpenMockExam}>
              <Play size={16} /> {isEn ? 'Start Mock Exam' : 'Iniciar Simulacro'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

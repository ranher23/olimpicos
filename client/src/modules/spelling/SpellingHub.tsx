import { useEffect, useState } from 'react';
import { Award, Check, Crown, Mic, Play, Sparkles, Volume2 } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { LocalizedQuestion, OlympiadModule, UnitItem } from '../../types';
import { LessonPlayer } from '../../components/player/LessonPlayer';
import { OliMascot } from '../../components/common/OliMascot';

interface SpellingHubProps {
  module: OlympiadModule;
  grade: number;
  track: 'es' | 'en';
  onTrackChange: (track: 'es' | 'en') => void;
}

export function SpellingHub({ module, grade, track, onTrackChange }: SpellingHubProps) {
  const isEn = track === 'en';
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSession, setActiveSession] = useState<{
    title: string;
    unitId: number | null;
    mode: 'practice' | 'contest';
    questions: LocalizedQuestion[];
  } | null>(null);

  async function loadUnits() {
    setLoading(true);
    try {
      const data = await apiRequest<{ units: UnitItem[] }>(
        `/api/modules/${module.slug}/units?grade=${grade}&track=${track}`
      );
      setUnits(data.units);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUnits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade, track, module.slug]);

  async function startUnit(unit: UnitItem) {
    const data = await apiRequest<{ questions: LocalizedQuestion[] }>(
      `/api/modules/units/${unit.id}/questions?lang=${track}`
    );
    setActiveSession({
      title: isEn && unit.title_en ? unit.title_en : unit.title,
      unitId: unit.id,
      mode: 'practice',
      questions: data.questions
    });
  }

  async function startStageContest() {
    const data = await apiRequest<{
      contest: { tierName: string };
      questions: LocalizedQuestion[];
    }>(`/api/modules/spelling/contest?grade=${grade}&track=${track}&count=10`);
    setActiveSession({
      title: isEn
        ? `Spelling Bee Stage Contest — ${data.contest.tierName}`
        : `Concurso de Deletreo — ${data.contest.tierName}`,
      unitId: null,
      mode: 'contest',
      questions: data.questions
    });
  }

  if (activeSession) {
    return (
      <LessonPlayer
        title={activeSession.title}
        moduleId={module.id}
        unitId={activeSession.unitId}
        language={track}
        mode={activeSession.mode}
        questions={activeSession.questions}
        onExit={() => {
          setActiveSession(null);
          loadUnits();
        }}
      />
    );
  }

  const tierLabel = isEn
    ? grade <= 4
      ? 'Scripps One Bee (Grades 3–4)'
      : grade <= 6
        ? 'Scripps Two Bee (Grades 5–6)'
        : 'Scripps Three Bee (Grades 7–8)'
    : grade <= 4
      ? 'Concurso RAE · Nivel Inicial (3°–4°)'
      : grade <= 6
        ? 'Concurso RAE · Nivel Intermedio (5°–6°)'
        : 'Concurso RAE · Nivel Olímpico (7°–8°)';

  return (
    <div>
      <div className="module-banner banner-spelling">
        <div>
          <span className="badge-chip" style={{ background: 'rgba(255,255,255,0.24)', color: '#fff', marginBottom: 8 }}>
            <Volume2 size={14} /> {tierLabel}
          </span>
          <h2 style={{ fontSize: '1.85rem' }}>
            {isEn ? 'English Spelling Bee Arena' : 'Olimpiada de Deletreo en Español'}
          </h2>
          <p style={{ opacity: 0.94, marginTop: 4 }}>
            {isEn
              ? 'Train with voice pronunciation, definitions, etymology clues, and official stage rounds.'
              : 'Entrena tildes, diéresis (ü), b/v, c/s/z y h muda con audio, teclado ortográfico y rondas de concurso.'}
          </p>
        </div>

        <div className="lang-toggle" style={{ background: 'rgba(255,255,255,0.22)', borderColor: 'rgba(255,255,255,0.35)' }}>
          <button
            type="button"
            className={`lang-btn ${track === 'es' ? 'active' : ''}`}
            style={track !== 'es' ? { color: '#fff' } : undefined}
            onClick={() => onTrackChange('es')}
          >
            🇪🇸 Español
          </button>
          <button
            type="button"
            className={`lang-btn ${track === 'en' ? 'active' : ''}`}
            style={track !== 'en' ? { color: '#fff' } : undefined}
            onClick={() => onTrackChange('en')}
          >
            🇺🇸 English Bee
          </button>
        </div>
      </div>

      <div className="path-layout">
        <div>
          {loading ? (
            <div className="card" style={{ textAlign: 'center', padding: 40 }}>
              {isEn ? 'Loading spelling lists...' : 'Cargando listas de deletreo...'}
            </div>
          ) : (
            <div className="sinuous-path">
              {units.map((unit, idx) => {
                const completed = unit.attempts_count > 0;
                const offsetClass = idx % 2 === 1 ? 'offset-right' : 'offset-left';
                const unitTitle = isEn && unit.title_en ? unit.title_en : unit.title;
                const unitSub = isEn && unit.subtitle_en ? unit.subtitle_en : unit.subtitle;

                return (
                  <div key={unit.id} className={`path-node-row ${offsetClass}`}>
                    <button
                      type="button"
                      className={`path-circle-btn ${completed ? 'completed' : 'spelling'}`}
                      onClick={() => startUnit(unit)}
                    >
                      {completed ? <Crown size={28} /> : <Sparkles size={26} />}
                      <span style={{ fontSize: '0.72rem', marginTop: 2 }}>R{idx + 1}</span>
                    </button>

                    <div className="path-unit-card">
                      <div>
                        <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                          <span className="badge-chip chip-amber">
                            {unit.question_count} {isEn ? 'words' : 'palabras'}
                          </span>
                          {completed && (
                            <span className="badge-chip chip-green">
                              <Check size={13} /> {Math.round((unit.best_ratio || 0) * 100)}%
                            </span>
                          )}
                        </div>
                        <h3 style={{ fontSize: '1.12rem' }}>{unitTitle}</h3>
                        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 2 }}>{unitSub}</p>
                      </div>

                      <button type="button" className="btn btn-amber btn-sm" onClick={() => startUnit(unit)}>
                        <Play size={14} /> {isEn ? 'Practice' : 'Entrenar'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card card-compact">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <OliMascot size={54} mood="celebrate" />
              <div>
                <strong style={{ fontSize: '1rem' }}>
                  {isEn ? 'Stage Contest Mode' : 'Modo Concurso en Vivo'}
                </strong>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {isEn ? '10 progressive words · 3 lives' : '10 palabras progresivas · 3 vidas'}
                </p>
              </div>
            </div>
            <button type="button" className="btn btn-amber" style={{ width: '100%' }} onClick={startStageContest}>
              <Mic size={16} /> {isEn ? 'Enter Stage Bee' : 'Iniciar Concurso'}
            </button>
          </div>

          <div className="card card-compact">
            <strong style={{ fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Award size={18} color="#D97706" />
              {isEn ? 'Pro Spelling Tips' : 'Consejos de Campeón'}
            </strong>
            <ul style={{ margin: '10px 0 0', paddingLeft: 18, color: 'var(--text-secondary)', fontSize: '0.86rem', lineHeight: 1.6 }}>
              {isEn ? (
                <>
                  <li>Ask for the <strong>definition</strong> and <strong>origin</strong> before spelling.</li>
                  <li>Use Slow Speed (0.65x) to hear silent letters and double consonants.</li>
                  <li>Switch between Keyboard and Letter Tiles to memorize tricky roots.</li>
                </>
              ) : (
                <>
                  <li>Usa el teclado rápido de <strong>tildes y ñ/ü</strong> en pantalla.</li>
                  <li>Recuerda: todas las <strong>esdrújulas</strong> llevan tilde siempre.</li>
                  <li>Revisa las reglas de <em>b/v</em>, <em>h</em> intercalada y diéresis tras cada palabra.</li>
                </>
              )}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

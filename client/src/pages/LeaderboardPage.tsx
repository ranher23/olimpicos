import { useEffect, useState } from 'react';
import { Award, Flame, Medal, Trophy } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { LeaderboardEntry } from '../types';

export function LeaderboardPage() {
  const { user } = useAuth();
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [badgeCatalog, setBadgeCatalog] = useState<Record<string, { title: string; description: string }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{
      leaderboard: LeaderboardEntry[];
      badgeCatalog: Record<string, { title: string; description: string }>;
    }>(`/api/progress/leaderboard?grade=${gradeFilter}`)
      .then((data) => {
        setEntries(data.leaderboard);
        setBadgeCatalog(data.badgeCatalog);
      })
      .finally(() => setLoading(false));
  }, [gradeFilter]);

  const unlockedSet = new Set((user?.badges || []).map((b) => b.badge_code));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="module-banner banner-math" style={{ marginBottom: 0 }}>
        <div>
          <span className="badge-chip" style={{ background: 'rgba(255,255,255,0.22)', color: '#fff', marginBottom: 8 }}>
            <Trophy size={14} /> Ligas Semanales Olímpicos
          </span>
          <h2 style={{ fontSize: '1.85rem' }}>Tabla de Clasificación y Medallas</h2>
          <p style={{ opacity: 0.94, marginTop: 4 }}>
            Gana XP en lecciones, simulacros y laboratorios para ascender desde Bronce hasta Liga Olímpica.
          </p>
        </div>

        <select
          className="grade-select"
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          aria-label="Filtrar por grado"
        >
          <option value="all">Todos los grados (3°–8°)</option>
          {[3, 4, 5, 6, 7, 8].map((g) => (
            <option key={g} value={String(g)}>
              Solo {g}° Grado
            </option>
          ))}
        </select>
      </div>

      {/* Podium */}
      {!loading && entries.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          {entries.slice(0, 3).map((e, i) => (
            <div
              key={e.id}
              className="card card-compact"
              style={{
                textAlign: 'center',
                borderColor: i === 0 ? '#EAB308' : i === 1 ? '#94A3B8' : '#D97706',
                background: i === 0 ? '#FEFCE8' : '#FFFFFF'
              }}
            >
              <div style={{ fontSize: '2rem' }}>{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</div>
              <h3 style={{ marginTop: 4 }}>{e.name}</h3>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                {e.grade}° Grado · {e.league}
              </div>
              <div style={{ marginTop: 10, display: 'flex', justifyContent: 'center', gap: 10 }}>
                <span className="badge-chip chip-amber">⚡ {e.xp} XP</span>
                <span className="badge-chip chip-coral">
                  <Flame size={13} /> {e.streak_days}d
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Table */}
      <div className="card">
        <h3 style={{ marginBottom: 14 }}>Ranking de Estudiantes</h3>
        {loading ? (
          <p>Cargando clasificación...</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Estudiante</th>
                <th>Grado</th>
                <th>Liga</th>
                <th>Racha</th>
                <th>Medallas</th>
                <th>XP</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr
                  key={e.id}
                  style={e.id === user?.id ? { background: 'var(--green-soft)', fontWeight: 800 } : undefined}
                >
                  <td>
                    <strong>#{e.rank}</strong>
                  </td>
                  <td>
                    {e.name} {e.id === user?.id && <span className="badge-chip chip-green">Tú</span>}
                  </td>
                  <td>{e.grade}°</td>
                  <td>
                    <span className="badge-chip chip-sky">{e.league}</span>
                  </td>
                  <td>🔥 {e.streak_days} días</td>
                  <td>🏅 {e.badge_count}</td>
                  <td>
                    <strong>{e.xp} XP</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Badges Showcase */}
      <div className="card">
        <h3 style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Medal size={20} color="#D97706" /> Mis Medallas y Logros ({unlockedSet.size}/{Object.keys(badgeCatalog).length})
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
          {Object.entries(badgeCatalog).map(([code, meta]) => {
            const earned = unlockedSet.has(code);
            return (
              <div
                key={code}
                className="card card-compact"
                style={{
                  boxShadow: 'none',
                  opacity: earned ? 1 : 0.55,
                  background: earned ? '#FEFCE8' : '#F8FAFC',
                  borderColor: earned ? '#FDE047' : 'var(--border-soft)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Award size={20} color={earned ? '#CA8A04' : '#94A3B8'} />
                  <strong style={{ fontSize: '0.94rem' }}>{meta.title}</strong>
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 6 }}>{meta.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

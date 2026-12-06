import React, { useEffect, useState } from 'react';
import { Database, Layers, PlusCircle, Shield, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { OlympiadModule, User, UserRole } from '../types';

interface AdminDashboardProps {
  onModulesChanged: () => void;
}

export function AdminDashboard({ onModulesChanged }: AdminDashboardProps) {
  const [tab, setTab] = useState<'overview' | 'users' | 'modules' | 'bank'>('overview');
  const [stats, setStats] = useState<{
    usersByRole: Array<{ role: string; count: number }>;
    moduleCount: number;
    activeModules: number;
    questionCount: number;
    attemptCount: number;
    classroomCount: number;
  } | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [modules, setModules] = useState<OlympiadModule[]>([]);
  const [questions, setQuestions] = useState<Array<Record<string, unknown>>>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Create module form (demonstrating modular extensibility)
  const [modSlug, setModSlug] = useState('');
  const [modName, setModName] = useState('');
  const [modDesc, setModDesc] = useState('');
  const [modColor, setModColor] = useState('#0EA5E9');
  const [modStatus, setModStatus] = useState<'active' | 'coming_soon'>('active');

  // Create user form
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPass, setUPass] = useState('olimpicos123');
  const [uRole, setURole] = useState<UserRole>('student');
  const [uGrade, setUGrade] = useState(5);

  async function loadAll() {
    const [ov, us, md, qs] = await Promise.all([
      apiRequest<{ stats: typeof stats }>('/api/admin/overview'),
      apiRequest<{ users: User[] }>('/api/admin/users'),
      apiRequest<{ modules: OlympiadModule[] }>('/api/admin/modules'),
      apiRequest<{ questions: Array<Record<string, unknown>> }>('/api/admin/questions')
    ]);
    setStats(ov.stats);
    setUsers(us.users);
    setModules(md.modules);
    setQuestions(qs.questions);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleRoleChange(userId: number, role: UserRole) {
    await apiRequest(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ role })
    });
    setNotice('Rol actualizado correctamente');
    loadAll();
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ name: uName, email: uEmail, password: uPass, role: uRole, grade: uGrade })
      });
      setUName('');
      setUEmail('');
      setNotice('Usuario creado exitosamente');
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear usuario');
    }
  }

  async function handleModuleStatus(id: number, status: 'active' | 'coming_soon' | 'disabled') {
    await apiRequest(`/api/admin/modules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    setNotice('Estado del módulo actualizado');
    await loadAll();
    onModulesChanged();
  }

  async function handleCreateModule(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/admin/modules', {
        method: 'POST',
        body: JSON.stringify({
          slug: modSlug.trim().toLowerCase(),
          name: modName,
          description: modDesc,
          accentColor: modColor,
          status: modStatus
        })
      });
      setModSlug('');
      setModName('');
      setModDesc('');
      setNotice('Nuevo módulo de olimpiada registrado en la plataforma');
      await loadAll();
      onModulesChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear módulo');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="module-banner" style={{ background: 'linear-gradient(135deg, #1E293B, #334155)', marginBottom: 0 }}>
        <div>
          <span className="badge-chip" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', marginBottom: 8 }}>
            <Shield size={14} /> Administración Global
          </span>
          <h2 style={{ fontSize: '1.8rem' }}>Panel de Administrador — Olímpicos</h2>
          <p style={{ opacity: 0.9, marginTop: 4 }}>
            Controla usuarios y roles, activa o agrega módulos de nuevas olimpiadas y supervisa el banco global.
          </p>
        </div>
      </div>

      <div className="sub-tabs" style={{ marginBottom: 0 }}>
        <button className={`sub-tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
          Resumen
        </button>
        <button className={`sub-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
          <Users size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Usuarios ({users.length})
        </button>
        <button className={`sub-tab ${tab === 'modules' ? 'active' : ''}`} onClick={() => setTab('modules')}>
          <Layers size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Módulos ({modules.length})
        </button>
        <button className={`sub-tab ${tab === 'bank' ? 'active' : ''}`} onClick={() => setTab('bank')}>
          <Database size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Banco Global ({questions.length}+)
        </button>
      </div>

      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice}</div>}

      {tab === 'overview' && stats && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>USUARIOS TOTALES</div>
            <div className="kpi-value" style={{ color: 'var(--sky-dark)' }}>
              {users.length}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              {stats.usersByRole.map((r) => `${r.role}: ${r.count}`).join(' · ')}
            </div>
          </div>
          <div className="kpi-card">
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>MÓDULOS ACTIVOS</div>
            <div className="kpi-value" style={{ color: 'var(--green-dark)' }}>
              {stats.activeModules} / {stats.moduleCount}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>Arquitectura extensible</div>
          </div>
          <div className="kpi-card">
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>BANCO DE RETOS</div>
            <div className="kpi-value" style={{ color: 'var(--amber-dark)' }}>
              {stats.questionCount}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>Bilingüe ES / EN</div>
          </div>
          <div className="kpi-card">
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>SESIONES Y AULAS</div>
            <div className="kpi-value">{stats.attemptCount}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              {stats.classroomCount} aulas registradas
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>Crear Nuevo Usuario</h3>
            <form
              onSubmit={handleCreateUser}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}
            >
              <input className="form-input" value={uName} onChange={(e) => setUName(e.target.value)} placeholder="Nombre" required />
              <input className="form-input" type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="Correo" required />
              <input className="form-input" value={uPass} onChange={(e) => setUPass(e.target.value)} placeholder="Contraseña" required />
              <select className="form-select" value={uRole} onChange={(e) => setURole(e.target.value as UserRole)}>
                <option value="student">Estudiante</option>
                <option value="teacher">Profesor</option>
                <option value="admin">Administrador</option>
              </select>
              <select className="form-select" value={uGrade} onChange={(e) => setUGrade(Number(e.target.value))}>
                {[3, 4, 5, 6, 7, 8].map((g) => (
                  <option key={g} value={g}>
                    {g}° Grado
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-primary">
                <PlusCircle size={15} /> Crear
              </button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12 }}>Gestión de Usuarios y Roles</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Grado</th>
                  <th>XP</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <select
                        className="form-select"
                        style={{ padding: '5px 8px', width: 'auto' }}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                      >
                        <option value="student">student</option>
                        <option value="teacher">teacher</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td>{u.grade}°</td>
                    <td>{u.xp} XP</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={async () => {
                          try {
                            await apiRequest(`/api/admin/users/${u.id}`, { method: 'DELETE' });
                            loadAll();
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'Error');
                          }
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'modules' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <h3 style={{ marginBottom: 14 }}>Módulos de Olimpiadas Registrados</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
              {modules.map((m) => (
                <div key={m.id} className="card card-compact" style={{ boxShadow: 'none', background: '#F8FAFC' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong>{m.name}</strong>
                    <span
                      className={`badge-chip ${
                        m.status === 'active' ? 'chip-green' : m.status === 'coming_soon' ? 'chip-amber' : 'chip-neutral'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '8px 0 12px' }}>{m.description}</p>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                    slug: <code>{m.slug}</code> · {m.unit_count} unidades · {m.question_count} retos
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${m.status === 'active' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => handleModuleStatus(m.id, 'active')}
                    >
                      Activar
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${m.status === 'coming_soon' ? 'btn-amber' : 'btn-outline'}`}
                      onClick={() => handleModuleStatus(m.id, 'coming_soon')}
                    >
                      Pronto
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${m.status === 'disabled' ? 'btn-coral' : 'btn-outline'}`}
                      onClick={() => handleModuleStatus(m.id, 'disabled')}
                    >
                      Ocultar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12 }}>Registrar Nuevo Módulo de Olimpiada (Extensible)</h3>
            <form
              onSubmit={handleCreateModule}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}
            >
              <input
                className="form-input"
                value={modSlug}
                onChange={(e) => setModSlug(e.target.value)}
                placeholder="slug (ej. physics, biology)"
                required
              />
              <input
                className="form-input"
                value={modName}
                onChange={(e) => setModName(e.target.value)}
                placeholder="Nombre (ej. Olimpiada de Física)"
                required
              />
              <input
                className="form-input"
                value={modDesc}
                onChange={(e) => setModDesc(e.target.value)}
                placeholder="Descripción breve"
                required
              />
              <input type="color" className="form-input" style={{ height: 44, padding: 4 }} value={modColor} onChange={(e) => setModColor(e.target.value)} />
              <select className="form-select" value={modStatus} onChange={(e) => setModStatus(e.target.value as 'active' | 'coming_soon')}>
                <option value="active">Activo</option>
                <option value="coming_soon">Próximamente</option>
              </select>
              <button type="submit" className="btn btn-primary">
                <PlusCircle size={15} /> Registrar Módulo
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'bank' && (
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Banco Global de Preguntas y Palabras (Últimas {questions.length})</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Módulo</th>
                <th>Grados</th>
                <th>Pts</th>
                <th>Tema</th>
                <th>Enunciado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {questions.slice(0, 40).map((q) => (
                <tr key={String(q.id)}>
                  <td>#{String(q.id)}</td>
                  <td>{String(q.module_slug)}</td>
                  <td>
                    {String(q.min_grade)}°–{String(q.max_grade)}°
                  </td>
                  <td>{String(q.points)}</td>
                  <td>{String(q.topic)}</td>
                  <td>{String(q.prompt).slice(0, 75)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={async () => {
                        await apiRequest(`/api/admin/questions/${q.id}`, { method: 'DELETE' });
                        loadAll();
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

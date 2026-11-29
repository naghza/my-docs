import React, { useState, useEffect, useMemo } from 'react';
import type { Application, Status, JobApplication } from './types';
import { defaultData, defaultJobs } from './data';

// ─── Statuts ──────────────────────────────────────────────────────────────────
const STATUS_ORDER: Status[] = ['Non déposée', 'Dossier déposé', 'Acceptée', 'Refusée'];

const getRowStyle = (status: Status, isExpired: boolean): React.CSSProperties => {
  if (isExpired) return { backgroundColor: '#f5f5f5', color: '#999', opacity: 0.6, transition: 'background-color 0.2s' };
  switch (status) {
    case 'Non déposée': return { backgroundColor: '#FFFFFF', color: '#111', transition: 'background-color 0.2s' };
    case 'Dossier déposé': return { backgroundColor: '#FACC15', color: '#111', transition: 'background-color 0.2s' };
    case 'Acceptée': return { backgroundColor: '#22C55E', color: '#FFF', transition: 'background-color 0.2s' };
    case 'Refusée': return { backgroundColor: '#DC2626', color: '#FFF', transition: 'background-color 0.2s' };
    default: return { backgroundColor: '#FFFFFF', color: '#111', transition: 'background-color 0.2s' };
  }
};

// ─── Jours restants ───────────────────────────────────────────────────────────
const getDaysLeft = (deadline: string): string => {
  if (!deadline) return '';
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(deadline); d.setHours(0, 0, 0, 0);
  const diff = Math.ceil((d.getTime() - today.getTime()) / 86400000);
  if (diff < 0) return 'Expirée';
  if (diff === 0) return "Aujourd'hui";
  if (diff === 1) return 'Demain';
  return `${diff} jours`;
};

const isExpiredRow = (deadline: string): boolean => {
  if (!deadline) return false;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(deadline); d.setHours(0, 0, 0, 0);
  return d < today;
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const ST: { [k: string]: React.CSSProperties } = {
  th: {
    padding: '12px 10px', textAlign: 'left', fontWeight: 700, fontSize: 13,
    borderBottom: '2px solid #cfcfcf', borderRight: '1px solid rgba(255,255,255,0.2)',
    whiteSpace: 'nowrap', userSelect: 'none', color: '#ffffff', background: '#166534',
  },
  td: {
    borderBottom: '1px solid #cfcfcf', borderRight: '1px solid #cfcfcf',
    padding: 0, verticalAlign: 'middle',
  },
  input: {
    width: '100%', height: 46, padding: '0 8px', border: 'none',
    background: 'transparent', fontWeight: 600, fontSize: 13,
    fontFamily: 'Inter, sans-serif', color: 'inherit', outline: 'none', boxSizing: 'border-box',
  },
  btnGreen: {
    padding: '0 14px', height: 38, background: '#166534', color: '#fff',
    border: 'none', borderRadius: 6, fontWeight: 700, fontSize: 13,
    cursor: 'pointer', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap',
  },
  btnRed: {
    padding: '4px 10px', background: '#dc2626', color: '#fff',
    border: 'none', borderRadius: 6, fontWeight: 700, fontSize: 12, cursor: 'pointer',
  },
};

// ─── Fusion intelligente ─────────────────────────────────────────────────────
const mergeWithDefaults = (stored: Application[]): Application[] => {
  const result = [...stored];
  for (const def of defaultData) {
    if (!result.find(a => a.id === def.id)) {
      result.push(def);
    }
  }
  return result;
};

const mergeJobsWithDefaults = (stored: JobApplication[]): JobApplication[] => {
  const result = [...stored];
  for (const def of defaultJobs) {
    if (!result.find(j => j.id === def.id)) {
      result.push(def);
    }
  }
  return result;
};

// ─── Composant principal ──────────────────────────────────────────────────────
export default function App() {
  const [apps, setApps] = useState<Application[]>(() => {
    try {
      const saved = localStorage.getItem('licenceTrackerData');
      if (saved) {
        let parsed = JSON.parse(saved) as Application[];
        parsed = parsed.filter(a =>
          !a.faculty.toLowerCase().includes('horticole') &&
          !a.university.toLowerCase().includes('horticole') &&
          !a.city.toLowerCase().includes('agadir') &&
          !a.faculty.toLowerCase().includes('tétouan') &&
          !a.faculty.toLowerCase().includes('tetouan')
        );
        return mergeWithDefaults(parsed);
      }
    } catch { /* ignore */ }
    return defaultData;
  });

  const [activeTab, setActiveTab] = useState<'licences' | 'jobs'>('licences');

  const [jobs, setJobs] = useState<JobApplication[]>(() => {
    try {
      const saved = localStorage.getItem('jobTrackerData');
      if (saved) {
        const parsed = JSON.parse(saved) as JobApplication[];
        return mergeJobsWithDefaults(parsed);
      }
    } catch { /* ignore */ }
    return defaultJobs;
  });

  useEffect(() => {
    localStorage.setItem('jobTrackerData', JSON.stringify(jobs));
  }, [jobs]);

  const [search, setSearch] = useState('');
  const [hideExpired, setHideExpired] = useState(true);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Application | null; dir: 'asc' | 'desc' }>({ key: null, dir: 'asc' });

  // Persist to localStorage whenever apps change
  useEffect(() => {
    localStorage.setItem('licenceTrackerData', JSON.stringify(apps));
  }, [apps]);

  // ─── Tri ──────────────────────────────────────────────────────────────────
  const handleSort = (key: keyof Application) => {
    setSortConfig(prev => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }));
  };
  const sortArrow = (key: keyof Application) =>
    sortConfig.key !== key ? ' ↕' : sortConfig.dir === 'asc' ? ' ↑' : ' ↓';

  // ─── Liste filtrée + triée ─────────────────────────────────────────────────
  const visibleApps = useMemo(() => {
    let list = [...apps];
    if (hideExpired) list = list.filter(a => !isExpiredRow(a.deadline));
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(a =>
        a.university.toLowerCase().includes(q) ||
        a.faculty.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.licence.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q)
      );
    }
    if (sortConfig.key) {
      const k = sortConfig.key;
      list.sort((a, b) => {
        const av = String(a[k] ?? '');
        const bv = String(b[k] ?? '');
        return sortConfig.dir === 'asc' ? av.localeCompare(bv, 'fr') : bv.localeCompare(av, 'fr');
      });
    }
    return list;
  }, [apps, hideExpired, search, sortConfig]);

  // ─── Actions ──────────────────────────────────────────────────────────────
  const toggleStatus = (id: string) => {
    setApps(prev => prev.map(a => {
      if (a.id !== id) return a;
      const next = (STATUS_ORDER.indexOf(a.status) + 1) % STATUS_ORDER.length;
      return { ...a, status: STATUS_ORDER[next] };
    }));
  };

  const updateField = (id: string, field: keyof Application, value: string) => {
    setApps(prev => prev.map(a => a.id === id ? { ...a, [field]: value } : a));
  };

  const addRow = () => {
    const blank: Application = {
      id: Date.now().toString(),
      university: '', faculty: '', city: '', licence: '',
      academicYear: '2026/2027', openingDate: '', deadline: '',
      officialLink: '', status: 'Non déposée', notes: ''
    };
    setApps(prev => [blank, ...prev]);
  };

  const deleteRow = (id: string) => {
    if (confirm('Supprimer cette ligne définitivement ?')) {
      setApps(prev => prev.filter(a => a.id !== id));
    }
  };

  // ─── Actions Jobs ─────────────────────────────────────────────────────────
  const visibleJobs = useMemo(() => {
    let list = [...jobs];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(j =>
        j.company.toLowerCase().includes(q) ||
        j.role.toLowerCase().includes(q) ||
        j.city.toLowerCase().includes(q) ||
        j.notes.toLowerCase().includes(q)
      );
    }
    return list;
  }, [jobs, search]);

  const toggleJobStatus = (id: string) => {
    setJobs(prev => prev.map(j => {
      if (j.id !== id) return j;
      const next = (STATUS_ORDER.indexOf(j.status) + 1) % STATUS_ORDER.length;
      return { ...j, status: STATUS_ORDER[next] };
    }));
  };

  const updateJobField = (id: string, field: keyof JobApplication, value: string) => {
    setJobs(prev => prev.map(j => j.id === id ? { ...j, [field]: value } : j));
  };

  const addJobRow = () => {
    const blank: JobApplication = {
      id: Date.now().toString(),
      company: '', role: '', speciality: '', city: '', postCount: '',
      applyDate: '', examDate: '', link: '',
      status: 'Non déposée', notes: ''
    };
    setJobs(prev => [blank, ...prev]);
  };

  const deleteJobRow = (id: string) => {
    if (confirm('Supprimer cette candidature définitivement ?')) {
      setJobs(prev => prev.filter(j => j.id !== id));
    }
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(apps, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `suivi_licences_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (Array.isArray(data)) {
          setApps(data);
          alert(`${data.length} candidatures importées avec succès.`);
        } else {
          alert('Format JSON invalide — le fichier doit contenir un tableau.');
        }
      } catch {
        alert('Erreur de lecture du fichier JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };



  // ─── Colonnes ──────────────────────────────────────────────────────────────
  const COLS: { label: string; key?: keyof Application }[] = [
    { label: 'Université', key: 'university' },
    { label: 'Établissement', key: 'faculty' },
    { label: 'Ville', key: 'city' },
    { label: 'Licence / Formation', key: 'licence' },
    { label: 'Année univ.', key: 'academicYear' },
    { label: "Date d'ouverture", key: 'openingDate' },
    { label: 'Date limite', key: 'deadline' },
    { label: 'Jours restants' },
    { label: 'Lien officiel' },
    { label: 'Statut', key: 'status' },
    { label: 'Notes' },
    { label: 'Actions' },
  ];

  // ─── Rendu ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: '#fff', color: '#111', fontFamily: 'Inter, sans-serif', fontSize: 15, fontWeight: 600 }}>

      {/* ── Barre supérieure ────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderBottom: '2px solid #cfcfcf', background: '#fff', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveTab('licences')}
            style={{ fontSize: 17, fontWeight: 700, margin: 0, background: 'none', border: 'none', cursor: 'pointer', color: activeTab === 'licences' ? '#111' : '#888', padding: 0 }}
          >
            🎓 Licences
          </button>
          <button
            onClick={() => setActiveTab('jobs')}
            style={{ fontSize: 17, fontWeight: 700, margin: 0, background: 'none', border: 'none', cursor: 'pointer', color: activeTab === 'jobs' ? '#111' : '#888', padding: 0 }}
          >
            💼 Jobs
          </button>
          <span style={{ color: '#555', fontSize: 12, fontWeight: 600 }}>
            {activeTab === 'licences' ? visibleApps.length : visibleJobs.length} {activeTab === 'licences' ? 'formation(s)' : 'candidature(s)'} affichée(s)
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Rechercher..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ border: '1px solid #111', padding: '0 10px', height: 36, width: 200, fontWeight: 600, fontSize: 13, outline: 'none', fontFamily: 'Inter, sans-serif' }}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, cursor: 'pointer', userSelect: 'none' }}>
            <input type="checkbox" checked={hideExpired} onChange={e => setHideExpired(e.target.checked)} style={{ width: 14, height: 14 }} />
            Masquer expirées
          </label>
          <button onClick={activeTab === 'licences' ? addRow : addJobRow} style={ST.btnGreen}>+ Ajouter</button>
          <label style={{ ...ST.btnGreen, cursor: 'pointer' }}>
            📂 Importer JSON
            <input type="file" accept=".json" style={{ display: 'none' }} onChange={importJSON} />
          </label>
          <button onClick={exportJSON} style={ST.btnGreen}>💾 Exporter JSON</button>
        </div>
      </div>

      {/* ── Légende statuts ─────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 12, padding: '6px 14px', background: '#f9fafb', borderBottom: '1px solid #cfcfcf', fontSize: 12, flexWrap: 'wrap' }}>
        {[
          { label: 'Non déposée', bg: '#fff', color: '#111', border: '1px solid #ccc' },
          { label: 'Dossier déposé', bg: '#FACC15', color: '#111' },
          { label: 'Acceptée', bg: '#22C55E', color: '#fff' },
          { label: 'Refusée', bg: '#DC2626', color: '#fff' },
        ].map(s => (
          <span key={s.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 14, height: 14, borderRadius: 3, background: s.bg, border: s.border ?? 'none', display: 'inline-block' }} />
            {s.label}
          </span>
        ))}
        <span style={{ color: '#888', marginLeft: 8 }}>— Cliquez sur le statut pour le changer</span>
      </div>

      {/* ── Tableau ──────────────────────────────────────────────────────────── */}
      <div style={{ overflowX: 'auto', height: 'calc(100vh - 100px)' }}>
        {activeTab === 'licences' ? (
          <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap', fontSize: 13 }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
              <tr>
                {COLS.map(col => (
                  <th
                    key={col.label}
                    style={{ ...ST.th, cursor: col.key ? 'pointer' : 'default' }}
                    onClick={() => col.key && handleSort(col.key)}
                  >
                    {col.label}{col.key ? sortArrow(col.key) : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleApps.map(app => {
                const expired = isExpiredRow(app.deadline);
                const rowStyle = getRowStyle(app.status, expired);
                return (
                  <tr
                    key={app.id}
                    style={{ height: 46, ...rowStyle }}
                    onMouseEnter={e => { if (!expired && app.status === 'Non déposée') (e.currentTarget as HTMLElement).style.backgroundColor = '#f9fafb'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = rowStyle.backgroundColor as string; }}
                  >
                    <td style={ST.td}><input style={ST.input} value={app.university} onChange={e => updateField(app.id, 'university', e.target.value)} /></td>
                    <td style={ST.td}><input style={ST.input} value={app.faculty} onChange={e => updateField(app.id, 'faculty', e.target.value)} /></td>
                    <td style={ST.td}><input style={{ ...ST.input, width: 100 }} value={app.city} onChange={e => updateField(app.id, 'city', e.target.value)} /></td>
                    <td style={{ ...ST.td, minWidth: 200 }}><input style={ST.input} value={app.licence} onChange={e => updateField(app.id, 'licence', e.target.value)} /></td>
                    <td style={ST.td}><input style={{ ...ST.input, width: 95 }} value={app.academicYear} onChange={e => updateField(app.id, 'academicYear', e.target.value)} /></td>
                    <td style={ST.td}><input type="date" style={{ ...ST.input, width: 140 }} value={app.openingDate} onChange={e => updateField(app.id, 'openingDate', e.target.value)} /></td>
                    <td style={ST.td}><input type="date" style={{ ...ST.input, width: 140, fontWeight: 700 }} value={app.deadline} onChange={e => updateField(app.id, 'deadline', e.target.value)} /></td>
                    <td style={{ ...ST.td, padding: '0 10px', fontWeight: 700, color: expired ? '#999' : 'inherit', minWidth: 100 }}>
                      {getDaysLeft(app.deadline)}
                    </td>
                    <td style={{ ...ST.td, minWidth: 180 }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <input style={ST.input} value={app.officialLink} onChange={e => updateField(app.id, 'officialLink', e.target.value)} placeholder="https://..." />
                        {app.officialLink && (
                          <a href={app.officialLink} target="_blank" rel="noreferrer"
                            style={{ marginRight: 8, color: (app.status === 'Acceptée' || app.status === 'Refusée') && !expired ? '#FFF' : '#166534', fontWeight: 700, textDecoration: 'none', fontSize: 12, whiteSpace: 'nowrap' }}>
                            Ouvrir ↗
                          </a>
                        )}
                      </div>
                    </td>
                    <td style={{ ...ST.td, padding: 0, minWidth: 130 }}>
                      <button
                        onClick={() => toggleStatus(app.id)}
                        style={{ background: 'transparent', border: 'none', width: '100%', height: 46, padding: '0 10px', fontWeight: 700, fontSize: 12, cursor: 'pointer', textAlign: 'left', color: 'inherit' }}
                      >
                        {app.status}
                      </button>
                    </td>
                    <td style={{ ...ST.td, minWidth: 150 }}>
                      <input style={ST.input} value={app.notes} onChange={e => updateField(app.id, 'notes', e.target.value)} placeholder="Notes..." />
                    </td>
                    <td style={{ ...ST.td, padding: '0 8px', minWidth: 90 }}>
                      <button onClick={() => deleteRow(app.id)} style={ST.btnRed}>Supprimer</button>
                    </td>
                  </tr>
                );
              })}

              {visibleApps.length === 0 && (
                <tr>
                  <td colSpan={12} style={{ padding: 40, textAlign: 'center', color: '#666', fontWeight: 600 }}>
                    Aucune formation trouvée. Cliquez sur "+ Ajouter" pour créer une entrée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap', fontSize: 13 }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
              <tr>
                <th style={ST.th}>Administration</th>
                <th style={ST.th}>Poste / Grade</th>
                <th style={ST.th}>Spécialité</th>
                <th style={ST.th}>Ville</th>
                <th style={ST.th}>Nb postes</th>
                <th style={ST.th}>Date limite</th>
                <th style={ST.th}>Date concours</th>
                <th style={ST.th}>Jours restants</th>
                <th style={ST.th}>Lien de dépôt</th>
                <th style={ST.th}>Statut</th>
                <th style={ST.th}>Notes</th>
                <th style={ST.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleJobs.map(job => {
                const expired = job.applyDate ? isExpiredRow(job.applyDate) : false;
                const rowStyle = getRowStyle(job.status, expired);
                return (
                  <tr
                    key={job.id}
                    style={{ height: 46, ...rowStyle }}
                    onMouseEnter={e => { if (!expired && job.status === 'Non déposée') (e.currentTarget as HTMLElement).style.backgroundColor = '#f9fafb'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = rowStyle.backgroundColor as string; }}
                  >
                    <td style={ST.td}><input style={ST.input} value={job.company} onChange={e => updateJobField(job.id, 'company', e.target.value)} placeholder="Ministère / Entreprise" /></td>
                    <td style={ST.td}><input style={ST.input} value={job.role} onChange={e => updateJobField(job.id, 'role', e.target.value)} placeholder="Grade / Poste" /></td>
                    <td style={{ ...ST.td, minWidth: 200 }}><input style={ST.input} value={job.speciality || ''} onChange={e => updateJobField(job.id, 'speciality', e.target.value)} placeholder="Spécialités..." /></td>
                    <td style={ST.td}><input style={{ ...ST.input, width: 100 }} value={job.city} onChange={e => updateJobField(job.id, 'city', e.target.value)} placeholder="Ville" /></td>
                    <td style={ST.td}><input style={{ ...ST.input, width: 70, textAlign: 'center' }} value={job.postCount || ''} onChange={e => updateJobField(job.id, 'postCount', e.target.value)} placeholder="—" /></td>
                    <td style={ST.td}><input type="date" style={{ ...ST.input, width: 140, fontWeight: 700 }} value={job.applyDate} onChange={e => updateJobField(job.id, 'applyDate', e.target.value)} /></td>
                    <td style={ST.td}><input type="date" style={{ ...ST.input, width: 140 }} value={job.examDate || ''} onChange={e => updateJobField(job.id, 'examDate', e.target.value)} /></td>
                    <td style={{ ...ST.td, padding: '0 10px', fontWeight: 700, color: expired ? '#999' : 'inherit', minWidth: 100 }}>
                      {getDaysLeft(job.applyDate)}
                    </td>
                    <td style={{ ...ST.td, minWidth: 180 }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <input style={ST.input} value={job.link} onChange={e => updateJobField(job.id, 'link', e.target.value)} placeholder="https://..." />
                        {job.link && (
                          <a href={job.link} target="_blank" rel="noreferrer"
                            style={{ marginRight: 8, color: (job.status === 'Acceptée' || job.status === 'Refusée') && !expired ? '#FFF' : '#166534', fontWeight: 700, textDecoration: 'none', fontSize: 12, whiteSpace: 'nowrap' }}>
                            Ouvrir ↗
                          </a>
                        )}
                      </div>
                    </td>
                    <td style={{ ...ST.td, padding: 0, minWidth: 130 }}>
                      <button
                        onClick={() => toggleJobStatus(job.id)}
                        style={{ background: 'transparent', border: 'none', width: '100%', height: 46, padding: '0 10px', fontWeight: 700, fontSize: 12, cursor: 'pointer', textAlign: 'left', color: 'inherit' }}
                      >
                        {job.status}
                      </button>
                    </td>
                    <td style={{ ...ST.td, minWidth: 150 }}>
                      <input style={ST.input} value={job.notes} onChange={e => updateJobField(job.id, 'notes', e.target.value)} placeholder="Notes..." />
                    </td>
                    <td style={{ ...ST.td, padding: '0 8px', minWidth: 90 }}>
                      <button onClick={() => deleteJobRow(job.id)} style={ST.btnRed}>Supprimer</button>
                    </td>
                  </tr>
                );
              })}

              {visibleJobs.length === 0 && (
                <tr>
                  <td colSpan={12} style={{ padding: 40, textAlign: 'center', color: '#666', fontWeight: 600 }}>
                    Aucune candidature trouvée. Cliquez sur "+ Ajouter" pour créer une entrée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

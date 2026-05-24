import { useState, useEffect } from 'react';
import { getLogs, getMedications } from '../db/db';

export const AnalyticsReport = ({ refreshTrigger }) => {
  const [stats, setStats] = useState({
    taken: 0,
    skip: 0,
    missed: 0,
    snoozed: 0,
    total: 0,
    adherenceRate: 100
  });

  const [medBreakdown, setMedBreakdown] = useState([]);
  const [incidents, setIncidents] = useState([]);

  useEffect(() => {
    const logs = getLogs();
    const meds = getMedications();

    // Counts
    let takenCount = 0;
    let skipCount = 0;
    let missedCount = 0;
    let snoozedCount = 0;

    // Med group mapping
    const medStatsMap = {};
    meds.forEach(m => {
      medStatsMap[m.id] = { name: m.name, dosage: m.dosage, taken: 0, total: 0 };
    });

    logs.forEach(log => {
      if (log.status === 'Taken') takenCount++;
      else if (log.status === 'Skip') skipCount++;
      else if (log.status === 'Missed') missedCount++;
      else if (log.status === 'Snoozed') snoozedCount++;

      // Track individual stats (even if med was deleted, fall back to log.medName)
      if (log.status !== 'Snoozed') {
        const id = log.medId;
        if (!medStatsMap[id]) {
          medStatsMap[id] = { name: log.medName, dosage: '', taken: 0, total: 0 };
        }
        medStatsMap[id].total++;
        if (log.status === 'Taken') {
          medStatsMap[id].taken++;
        }
      }
    });

    const totalOutcomes = takenCount + skipCount + missedCount;
    const rate = totalOutcomes > 0 ? Math.round((takenCount / totalOutcomes) * 100) : 100;

    setStats({
      taken: takenCount,
      skip: skipCount,
      missed: missedCount,
      snoozed: snoozedCount,
      total: totalOutcomes,
      adherenceRate: rate
    });

    // Format breakdown array
    const breakdownArray = Object.keys(medStatsMap).map(key => {
      const item = medStatsMap[key];
      const medRate = item.total > 0 ? Math.round((item.taken / item.total) * 100) : 100;
      return { id: key, ...item, rate: medRate };
    });
    setMedBreakdown(breakdownArray);

    // Incidents (Skipped or Missed logs)
    const incidentLogs = logs.filter(log => log.status === 'Missed' || log.status === 'Skip').slice(0, 5);
    setIncidents(incidentLogs);

  }, [refreshTrigger]);

  // SVG Circular Settings
  const radius = 50;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stats.adherenceRate / 100) * circumference;

  return (
    <div className="glass-panel animate-slide-in" style={{ animationDelay: '0.25s' }}>
      <h2 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}>Adherence & Analytics</h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* Ring Chart and Summary */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '2rem',
          background: 'white',
          padding: '1.25rem',
          borderRadius: '12px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
        }}>
          {/* SVG Circular Ring */}
          <div style={{ position: 'relative', width: '120px', height: '120px' }}>
            <svg width="120" height="120" style={{ transform: 'rotate(-90deg)' }}>
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="transparent"
                stroke="#e2e8f0"
                strokeWidth={strokeWidth}
              />
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="transparent"
                stroke={stats.adherenceRate >= 80 ? 'var(--success)' : stats.adherenceRate >= 50 ? 'var(--warning)' : 'var(--danger)'}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.5s ease-out' }}
              />
            </svg>
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center'
            }}>
              <span style={{ fontSize: '1.5rem', fontWeight: '800', display: 'block' }}>
                {stats.adherenceRate}%
              </span>
              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Adherence
              </span>
            </div>
          </div>

          <div>
            <h4 style={{ margin: '0 0 0.5rem 0' }}>Overall Compliance</h4>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
              {stats.total === 0 
                ? 'No medication records have been logged yet. Start tracking to generate a score.'
                : `Out of ${stats.total} total doses, you successfully took ${stats.taken}. Keep it up!`}
            </p>
          </div>
        </div>

        {/* Counter Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '1rem'
        }}>
          <div style={{ background: 'white', padding: '0.75rem', borderRadius: '8px', borderBottom: '3px solid var(--success)', textAlign: 'center' }}>
            <span style={{ fontSize: '1.25rem', display: 'block' }}>✅</span>
            <strong style={{ fontSize: '1.1rem', color: 'var(--success)' }}>{stats.taken}</strong>
            <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)' }}>Taken</span>
          </div>
          
          <div style={{ background: 'white', padding: '0.75rem', borderRadius: '8px', borderBottom: '3px solid var(--warning)', textAlign: 'center' }}>
            <span style={{ fontSize: '1.25rem', display: 'block' }}>⚠️</span>
            <strong style={{ fontSize: '1.1rem', color: 'var(--warning)' }}>{stats.skip}</strong>
            <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)' }}>Skipped</span>
          </div>

          <div style={{ background: 'white', padding: '0.75rem', borderRadius: '8px', borderBottom: '3px solid var(--danger)', textAlign: 'center' }}>
            <span style={{ fontSize: '1.25rem', display: 'block' }}>🚨</span>
            <strong style={{ fontSize: '1.1rem', color: 'var(--danger)' }}>{stats.missed}</strong>
            <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)' }}>Missed</span>
          </div>
        </div>

        {/* Breakdown by Medication */}
        {medBreakdown.length > 0 && (
          <div>
            <h3 style={{ fontSize: '1rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>Dose Breakdown</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {medBreakdown.map(item => (
                <div key={item.id} style={{
                  background: 'white',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>{item.name}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>{item.dosage}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{item.taken}/{item.total} taken</span>
                    <span className={`badge ${item.rate >= 80 ? 'badge-success' : item.rate >= 50 ? 'badge-warning' : 'badge-danger'}`} style={{ minWidth: '45px', textAlign: 'center' }}>
                      {item.rate}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Caregiver Warnings List */}
        {incidents.length > 0 && (
          <div>
            <h3 style={{ fontSize: '1rem', color: 'var(--danger)', marginBottom: '0.75rem' }}>⚠️ Critical Alerts History</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {incidents.map(inc => (
                <div key={inc.id} style={{
                  background: 'rgba(239, 68, 68, 0.05)',
                  border: '1px solid rgba(239, 68, 68, 0.1)',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <strong style={{ fontSize: '0.85rem', color: 'var(--text-main)', display: 'block' }}>
                      {inc.status === 'Missed' ? '🚨 Dose Missed' : '⚠️ Dose Skipped'}: {inc.medName}
                    </strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(inc.timestamp).toLocaleTimeString()} - Caregiver Warned
                    </span>
                  </div>
                  <span className={`badge badge-danger`} style={{ fontSize: '0.7rem' }}>
                    Escalated
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

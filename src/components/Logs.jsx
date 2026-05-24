import { useState, useEffect } from 'react';
import { getLogs, clearData } from '../db/db';

export const Logs = ({ refreshTrigger }) => {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    setLogs(getLogs());
  }, [refreshTrigger]);

  const handleReset = () => {
    if(confirm('Warning: This will clear all local storage medication schedules, logs, caregiver profiles, and Firebase credentials. Proceed?')) {
      clearData();
      window.location.reload();
    }
  };

  const getBorderColor = (status) => {
    switch (status) {
      case 'Taken': return 'var(--success)';
      case 'Missed': return 'var(--danger)';
      case 'Skip':
      case 'Skipped': return 'var(--warning)';
      case 'Snoozed': return 'var(--primary)';
      default: return 'var(--secondary)';
    }
  };

  const getBadgeClass = (status) => {
    switch (status) {
      case 'Taken': return 'badge-success';
      case 'Missed': return 'badge-danger';
      case 'Skip':
      case 'Skipped': return 'badge-warning';
      case 'Snoozed': return 'badge-primary';
      default: return 'badge-primary';
    }
  };

  return (
    <div className="glass-panel animate-slide-in" style={{ animationDelay: '0.3s', marginTop: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ color: 'var(--primary)', margin: 0 }}>Adherence Logs</h2>
        <button 
          onClick={handleReset} 
          className="btn btn-secondary" 
          style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', borderColor: 'var(--danger)', color: 'var(--danger)' }}
        >
          Reset Application Data
        </button>
      </div>
      
      {logs.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No history available yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '400px', overflowY: 'auto', paddingRight: '0.25rem' }}>
          {logs.map(log => (
            <div key={log.id} style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.9rem 1.15rem',
              background: 'rgba(255, 255, 255, 0.02)',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderLeft: `4px solid ${getBorderColor(log.status)}`,
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
            }}>
              <div>
                <strong style={{ display: 'block', color: 'white', fontSize: '1rem' }}>{log.medName}</strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
              <span className={`badge ${getBadgeClass(log.status)}`}>
                {log.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

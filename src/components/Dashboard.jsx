import { useState, useEffect } from 'react';
import { getMedications, deleteMedication } from '../db/db';

export const Dashboard = ({ refreshTrigger }) => {
  const [meds, setMeds] = useState([]);

  useEffect(() => {
    setMeds(getMedications().sort((a, b) => a.time.localeCompare(b.time)));
  }, [refreshTrigger]);

  const handleDelete = async (id) => {
    if (confirm('Remove this scheduled medication?')) {
      await deleteMedication(id);
      setMeds(getMedications().sort((a, b) => a.time.localeCompare(b.time)));
    }
  };

  return (
    <div className="glass-panel animate-slide-in" style={{ animationDelay: '0.2s' }}>
      <h2 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}>Today's Schedule</h2>
      {meds.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No medications scheduled.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {meds.map(med => (
            <div key={med.id} style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              padding: '1.15rem 1.25rem',
              background: 'rgba(255, 255, 255, 0.03)',
              borderRadius: '12px',
              borderLeft: '4px solid var(--primary)',
              borderTop: '1px solid rgba(255, 255, 255, 0.02)',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'white' }}>{med.name}</h3>
                <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Dosage: {med.dosage}
                </p>
                {med.caregiver && med.caregiver !== 'Not provided' && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--primary)', display: 'block', marginTop: '0.25rem' }}>
                    📞 Caregiver: {med.caregiver}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span className="badge badge-primary" style={{ fontSize: '0.95rem', padding: '0.35rem 0.85rem' }}>
                  {med.time}
                </span>
                <button 
                  onClick={() => handleDelete(med.id)}
                  style={{ 
                    background: 'none', 
                    color: 'var(--danger)', 
                    border: 'none', 
                    cursor: 'pointer',
                    fontSize: '1.75rem',
                    lineHeight: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0.25rem'
                  }}
                  title="Remove Schedule"
                >
                  &times;
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

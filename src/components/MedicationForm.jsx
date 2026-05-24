import { useState } from 'react';
import { addMedication } from '../db/db';

export const MedicationForm = ({ onAdd }) => {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [time, setTime] = useState('');
  const [caregiver, setCaregiver] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !dosage || !time) return;

    const newMed = {
      name,
      dosage,
      time,
      caregiver: caregiver || 'Not provided'
    };

    await addMedication(newMed);
    onAdd();
    
    setName('');
    setDosage('');
    setTime('');
    setCaregiver('');
  };

  return (
    <div className="glass-panel animate-slide-in" style={{ animationDelay: '0.1s' }}>
      <h2 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}>Add Medication</h2>
      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label className="input-label">Medicine Name</label>
          <input 
            type="text" 
            className="input-field" 
            placeholder="e.g. Paracetamol" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            required 
          />
        </div>
        <div className="input-group">
          <label className="input-label">Dosage</label>
          <input 
            type="text" 
            className="input-field" 
            placeholder="e.g. 500mg" 
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
            required 
          />
        </div>
        <div className="input-group">
          <label className="input-label">Scheduled Time</label>
          <input 
            type="time" 
            className="input-field" 
            value={time}
            onChange={(e) => setTime(e.target.value)}
            required 
          />
        </div>
        <div className="input-group">
          <label className="input-label">Caregiver Contact (Optional)</label>
          <input 
            type="tel" 
            className="input-field" 
            placeholder="e.g. +1 234 567 8900" 
            value={caregiver}
            onChange={(e) => setCaregiver(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
          Schedule Medication
        </button>
      </form>
    </div>
  );
};

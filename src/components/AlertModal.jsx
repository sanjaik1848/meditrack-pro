import { useEffect, useState } from 'react';
import { addLog, getSettings } from '../db/db';

export const AlertModal = ({ alert, snoozeAlert, resolveAlert, onDismiss }) => {
  const [timeLeft, setTimeLeft] = useState(60);
  const [voiceSettings, setVoiceSettings] = useState({ voiceEnabled: true });

  useEffect(() => {
    if (alert) {
      const settings = getSettings();
      setVoiceSettings(settings);

      // Web Speech Synthesis (TTS) Module
      if (settings.voiceEnabled && 'speechSynthesis' in window) {
        // Cancel any ongoing speech first
        window.speechSynthesis.cancel();
        const speechMsg = new SpeechSynthesisUtterance(
          `Attention. Medication Alert. It is time to take ${alert.dosage} of ${alert.name}.`
        );
        window.speechSynthesis.speak(speechMsg);
      }

      // Start countdown timer for escalation
      setTimeLeft(60);
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        clearInterval(timer);
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      };
    }
  }, [alert]);

  const speakDose = () => {
    if ('speechSynthesis' in window && alert) {
      window.speechSynthesis.cancel();
      const speechMsg = new SpeechSynthesisUtterance(
        `Reminder. Take ${alert.dosage} of ${alert.name} now.`
      );
      window.speechSynthesis.speak(speechMsg);
    }
  };

  const handleStatus = async (status) => {
    if (!alert) return;

    if (status === 'Taken' || status === 'Skip') {
      await addLog({
        medId: alert.id,
        medName: alert.name,
        status: status
      });

      // If skipped, trigger caregiver escalation immediately
      if (status === 'Skip') {
        const settings = getSettings();
        const caregiverStr = settings.caregiverName 
          ? `${settings.caregiverName} (${settings.caregiverContact})`
          : alert.caregiver || 'Not configured';

        const event = new CustomEvent('caregiver-emergency', {
          detail: {
            message: `Caregiver Warning: Patient skipped dose of ${alert.name} (${alert.dosage})!`,
            caregiver: caregiverStr
          }
        });
        window.dispatchEvent(event);
      }

      resolveAlert(status);
    }

    onDismiss();
  };

  const handleSnooze = (minutes) => {
    if (!alert) return;
    snoozeAlert(minutes);
    onDismiss();
  };

  if (!alert) return null;

  return (
    <div className={`modal-overlay open`}>
      <div className="modal-content" style={{ position: 'relative', overflow: 'hidden' }}>
        
        {/* Visual Countdown Bar (Time-to-Escalation Monitoring) */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          height: '6px',
          background: timeLeft <= 15 ? 'var(--danger)' : 'var(--primary)',
          width: `${(timeLeft / 60) * 100}%`,
          transition: 'width 1s linear, background-color 0.5s ease'
        }} />

        <div className="modal-icon animate-ring" style={{ position: 'relative' }}>
          🔔
          {voiceSettings.voiceEnabled && (
            <button 
              onClick={speakDose}
              title="Repeat Audio"
              style={{
                position: 'absolute',
                bottom: '-5px',
                right: '35%',
                background: 'var(--primary)',
                color: 'white',
                border: 'none',
                borderRadius: '50%',
                width: '28px',
                height: '28px',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
                cursor: 'pointer'
              }}
            >
              🔊
            </button>
          )}
        </div>
        
        <h2 className="modal-title">Medication Reminder</h2>
        <p className="modal-text">
          It's time to take <strong>{alert.dosage}</strong> of <strong style={{color: 'var(--primary)', fontSize: '1.2rem'}}>{alert.name}</strong>.
        </p>

        {/* Escalation Alert Timer Display */}
        <p style={{ 
          fontSize: '0.85rem', 
          color: timeLeft <= 15 ? 'var(--danger)' : 'var(--text-muted)',
          fontWeight: '600',
          marginBottom: '1.5rem',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0.25rem'
        }}>
          ⚠️ Caregiver alert in <span style={{ fontSize: '1.1rem', color: timeLeft <= 15 ? 'var(--danger)' : 'var(--primary)' }}>{timeLeft}s</span> if unanswered.
        </p>

        {/* Action Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="modal-actions">
            <button className="btn btn-success" onClick={() => handleStatus('Taken')}>
              Taken ✅
            </button>
            <button className="btn btn-danger" onClick={() => handleStatus('Skip')}>
              Skip ❌
            </button>
          </div>
          
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: '600' }}>
              Snooze Reminder ⏰
            </p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => handleSnooze(1)}
                style={{ flex: 1, padding: '0.5rem', fontSize: '0.85rem' }}
              >
                1 min (Test)
              </button>
              <button 
                className="btn btn-secondary" 
                onClick={() => handleSnooze(5)}
                style={{ flex: 1, padding: '0.5rem', fontSize: '0.85rem' }}
              >
                5 mins
              </button>
              <button 
                className="btn btn-secondary" 
                onClick={() => handleSnooze(10)}
                style={{ flex: 1, padding: '0.5rem', fontSize: '0.85rem' }}
              >
                10 mins
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

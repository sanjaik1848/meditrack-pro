import { useState, useEffect } from 'react';
import { 
  getSettings, 
  updateSettings, 
  getFirebaseConfig, 
  saveFirebaseConfig, 
  getDbStatus 
} from '../db/db';

export const SettingsPanel = ({ onUpdate }) => {
  const [settings, setSettingsState] = useState({
    caregiverName: '',
    caregiverContact: '',
    voiceEnabled: true,
    snoozeDuration: 1
  });
  
  const [fbConfig, setFbConfig] = useState({
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  });

  const [dbStatus, setDbStatus] = useState({ isFirebaseActive: false, hasConfig: false });
  const [message, setMessage] = useState('');

  useEffect(() => {
    setSettingsState(getSettings());
    setDbStatus(getDbStatus());
    const config = getFirebaseConfig();
    if (config) {
      setFbConfig(config);
    }
  }, []);

  const handleSettingsSubmit = (e) => {
    e.preventDefault();
    updateSettings(settings);
    setMessage('Settings updated successfully! ✅');
    if (onUpdate) onUpdate();
    setTimeout(() => setMessage(''), 3000);
  };

  const handleFbConfigSubmit = (e) => {
    e.preventDefault();
    if (!fbConfig.apiKey || !fbConfig.projectId) {
      alert('API Key and Project ID are required for Firebase configuration.');
      return;
    }
    saveFirebaseConfig(fbConfig);
    setDbStatus(getDbStatus());
    setMessage('Firebase configuration saved! Syncing... ☁️');
    if (onUpdate) onUpdate();
    setTimeout(() => setMessage(''), 3000);
  };

  const handleDisconnect = () => {
    if (confirm('Are you sure you want to disconnect Firebase and switch back to Local Simulated Storage?')) {
      saveFirebaseConfig(null);
      setFbConfig({
        apiKey: '',
        authDomain: '',
        projectId: '',
        storageBucket: '',
        messagingSenderId: '',
        appId: ''
      });
      setDbStatus(getDbStatus());
      setMessage('Disconnected from Firebase. Reverted to Local DB. 💻');
      if (onUpdate) onUpdate();
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleLoadDemo = () => {
    const demo = {
      apiKey: 'AIzaSyDemoKey-Placeholder-Only',
      authDomain: 'meditrack-pro-demo.firebaseapp.com',
      projectId: 'meditrack-pro-demo',
      storageBucket: 'meditrack-pro-demo.appspot.com',
      messagingSenderId: '123456789012',
      appId: '1:123456789012:web:demoapp1234567'
    };
    setFbConfig(demo);
  };

  return (
    <div className="glass-panel animate-slide-in" style={{ animationDelay: '0.1s' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ color: 'var(--primary)', margin: 0 }}>System Settings</h2>
        {message && <span style={{ color: 'var(--success)', fontWeight: '600', fontSize: '0.9rem' }}>{message}</span>}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* Connection Status Banner */}
        <div style={{
          padding: '1rem',
          borderRadius: '12px',
          background: dbStatus.isFirebaseActive ? 'rgba(16, 185, 129, 0.1)' : 'rgba(59, 130, 246, 0.1)',
          border: `1px solid ${dbStatus.isFirebaseActive ? 'var(--success)' : 'var(--primary)'}`,
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem'
        }}>
          <span style={{ fontSize: '1.5rem' }}>{dbStatus.isFirebaseActive ? '☁️' : '💻'}</span>
          <div>
            <h4 style={{ margin: 0, color: dbStatus.isFirebaseActive ? 'var(--success)' : 'var(--primary)' }}>
              Database: {dbStatus.isFirebaseActive ? 'Firebase Firestore Cloud' : 'Local Sandbox Mode'}
            </h4>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {dbStatus.isFirebaseActive 
                ? 'Your schedules are securely synchronized to the cloud in real-time.' 
                : 'Data is securely stored in this browser session. Enter credentials below to link Firebase.'}
            </p>
          </div>
        </div>

        {/* User Preferences Form */}
        <form onSubmit={handleSettingsSubmit} className="settings-form">
          <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
            🔔 Caregiver & Preferences
          </h3>
          
          <div className="grid-2" style={{ gap: '1rem', marginBottom: '1rem' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">Caregiver Name</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="e.g. Nurse Sarah" 
                value={settings.caregiverName}
                onChange={(e) => setSettingsState({ ...settings, caregiverName: e.target.value })}
              />
            </div>
            
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">Caregiver Contact (SMS/Call)</label>
              <input 
                type="tel" 
                className="input-field" 
                placeholder="e.g. +1 555 123 4567" 
                value={settings.caregiverContact}
                onChange={(e) => setSettingsState({ ...settings, caregiverContact: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '1.5rem 0' }}>
            <div>
              <strong style={{ display: 'block' }}>Voice Reminders (TTS) 🔊</strong>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Read medication alerts out loud</span>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={settings.voiceEnabled} 
                onChange={(e) => setSettingsState({ ...settings, voiceEnabled: e.target.checked })}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="input-group">
            <label className="input-label">Default Snooze Duration</label>
            <select 
              className="input-field" 
              value={settings.snoozeDuration}
              onChange={(e) => setSettingsState({ ...settings, snoozeDuration: Number(e.target.value) })}
            >
              <option value={1}>1 Minute (Testing)</option>
              <option value={5}>5 Minutes</option>
              <option value={10}>10 Minutes</option>
              <option value={15}>15 Minutes</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Save Preferences
          </button>
        </form>

        {/* Firebase Config Form */}
        <form onSubmit={handleFbConfigSubmit} className="settings-form">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            <h3 style={{ margin: 0 }}>☁️ Firebase Firestore Credentials</h3>
            {!dbStatus.hasConfig && (
              <button 
                type="button" 
                onClick={handleLoadDemo}
                style={{ background: 'none', color: 'var(--primary)', fontWeight: '600', fontSize: '0.8rem', border: 'none', padding: 0 }}
              >
                Autofill Mock Credentials
              </button>
            )}
          </div>

          <div className="grid-2" style={{ gap: '0.75rem', marginBottom: '1rem' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">API Key</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="AIzaSy..." 
                value={fbConfig.apiKey}
                onChange={(e) => setFbConfig({ ...fbConfig, apiKey: e.target.value })}
                required
              />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">Project ID</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="my-project-123" 
                value={fbConfig.projectId}
                onChange={(e) => setFbConfig({ ...fbConfig, projectId: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid-2" style={{ gap: '0.75rem', marginBottom: '1.5rem' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">Auth Domain (Optional)</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="project.firebaseapp.com" 
                value={fbConfig.authDomain}
                onChange={(e) => setFbConfig({ ...fbConfig, authDomain: e.target.value })}
              />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">App ID (Optional)</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="1:12345:web:abcd" 
                value={fbConfig.appId}
                onChange={(e) => setFbConfig({ ...fbConfig, appId: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>
              {dbStatus.hasConfig ? 'Update Cloud Config' : 'Connect Cloud Database'}
            </button>
            {dbStatus.hasConfig && (
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={handleDisconnect}
                style={{ flex: 1, borderColor: 'var(--danger)', color: 'var(--danger)' }}
              >
                Disconnect
              </button>
            )}
          </div>
        </form>

      </div>
    </div>
  );
};

import { useState, useEffect } from 'react';
import { MedicationForm } from './components/MedicationForm';
import { Dashboard } from './components/Dashboard';
import { Logs } from './components/Logs';
import { AlertModal } from './components/AlertModal';
import { SettingsPanel } from './components/SettingsPanel';
import { AnalyticsReport } from './components/AnalyticsReport';
import { useScheduler } from './hooks/useScheduler';
import { initDB, getDbStatus } from './db/db';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const { currentAlert, snoozeAlert, resolveAlert } = useScheduler();
  const [emergencyToast, setEmergencyToast] = useState(null);
  const [dbInfo, setDbInfo] = useState({ isFirebaseActive: false, hasConfig: false });

  useEffect(() => {
    // Initialize database with a callback that refreshes UI on Firestore push notifications
    initDB((collectionName) => {
      console.log(`Database real-time sync triggered by: ${collectionName}`);
      setRefreshTrigger(prev => prev + 1);
      setDbInfo(getDbStatus());
    });
    
    setRefreshTrigger(prev => prev + 1);
    setDbInfo(getDbStatus());

    // Listener for caregiver emergency escalation alerts (missed/skipped doses)
    const handleEmergency = (e) => {
      const { message, caregiver } = e.detail;
      setEmergencyToast({ message, caregiver });
      
      // Keep it up for 8 seconds, then fade
      const timeout = setTimeout(() => {
        setEmergencyToast(null);
      }, 8000);
      
      return () => clearTimeout(timeout);
    };

    window.addEventListener('caregiver-emergency', handleEmergency);
    return () => {
      window.removeEventListener('caregiver-emergency', handleEmergency);
    };
  }, []);

  const triggerRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
    setDbInfo(getDbStatus());
  };

  return (
    <div className="container">
      <header className="app-header">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <h1 className="app-title">
            <span style={{ fontSize: '2rem' }}>💊</span> MediTrack Pro
          </h1>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600' }}>
            Smart Medication Adherence & Escalation Suite
          </span>
        </div>
        
        {/* Dynamic Database Sync Indicator */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.5rem 0.75rem',
          borderRadius: '9999px',
          background: dbInfo.isFirebaseActive ? 'rgba(16, 185, 129, 0.1)' : 'rgba(59, 130, 246, 0.1)',
          color: dbInfo.isFirebaseActive ? 'var(--success)' : 'var(--primary)',
          fontSize: '0.75rem',
          fontWeight: '700',
          border: `1px solid ${dbInfo.isFirebaseActive ? 'rgba(16, 185, 129, 0.2)' : 'rgba(59, 130, 246, 0.2)'}`
        }}>
          <span className={dbInfo.isFirebaseActive ? 'sync-dot active' : 'sync-dot'}>●</span>
          <span>{dbInfo.isFirebaseActive ? 'Cloud Synced (Firestore)' : 'Local Sandbox'}</span>
        </div>
      </header>

      {/* Tab Navigation Menu */}
      <nav className="tab-navigation">
        <button 
          className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          📅 Scheduler Dashboard
        </button>
        <button 
          className={`tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
          onClick={() => setActiveTab('analytics')}
        >
          📊 Adherence Analytics
        </button>
        <button 
          className={`tab-btn ${activeTab === 'logs' ? 'active' : ''}`}
          onClick={() => setActiveTab('logs')}
        >
          📋 System Logs
        </button>
        <button 
          className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          ⚙️ Settings Panel
        </button>
      </nav>

      {/* Active Tab Panel */}
      <main className="main-content">
        {activeTab === 'dashboard' && (
          <div className="grid-2">
            <div>
              <MedicationForm onAdd={triggerRefresh} />
            </div>
            <div>
              <Dashboard refreshTrigger={refreshTrigger} />
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <AnalyticsReport refreshTrigger={refreshTrigger} />
        )}

        {activeTab === 'logs' && (
          <Logs refreshTrigger={refreshTrigger} />
        )}

        {activeTab === 'settings' && (
          <SettingsPanel onUpdate={triggerRefresh} />
        )}
      </main>

      {/* Scheduler Alert Trigger Modal */}
      <AlertModal 
        alert={currentAlert} 
        snoozeAlert={snoozeAlert}
        resolveAlert={resolveAlert}
        onDismiss={triggerRefresh}
      />

      {/* Caregiver Escalation Toast Alert */}
      {emergencyToast && (
        <div className="emergency-toast">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
            <span style={{ fontSize: '1.75rem', lineHeight: '1' }}>🚨</span>
            <div style={{ flex: 1 }}>
              <strong style={{ display: 'block', fontSize: '1rem', marginBottom: '0.25rem' }}>
                {emergencyToast.message}
              </strong>
              <span style={{ fontSize: '0.85rem', opacity: '0.9', display: 'block' }}>
                Caregiver Escalation Sent To: <strong>{emergencyToast.caregiver}</strong>
              </span>
              <span style={{ fontSize: '0.75rem', opacity: '0.7', display: 'block', marginTop: '0.25rem' }}>
                Logging incident to system database.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

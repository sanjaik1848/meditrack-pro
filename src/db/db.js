import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  setDoc
} from 'firebase/firestore';

let dbInstance = null;
let isFirebaseActive = false;
let unsubscribers = [];
let globalSyncCallback = null;

export const initDB = (onSyncCallback) => {
  if (onSyncCallback) {
    globalSyncCallback = onSyncCallback;
  }

  // Initialize localStorage defaults
  if (!localStorage.getItem('medications')) {
    localStorage.setItem('medications', JSON.stringify([]));
  }
  if (!localStorage.getItem('logs')) {
    localStorage.setItem('logs', JSON.stringify([]));
  }
  if (!localStorage.getItem('settings')) {
    localStorage.setItem('settings', JSON.stringify({
      caregiverName: '',
      caregiverContact: '',
      voiceEnabled: true,
      snoozeDuration: 1 // in minutes
    }));
  }

  // Clean up previous listeners
  unsubscribers.forEach(unsub => unsub());
  unsubscribers = [];

  const fbConfigStr = localStorage.getItem('firebase_config');
  if (fbConfigStr) {
    try {
      const config = JSON.parse(fbConfigStr);
      if (config && config.apiKey && config.projectId) {
        const app = getApps().length === 0 ? initializeApp(config) : getApp();
        dbInstance = getFirestore(app);
        isFirebaseActive = true;
        console.log('Firebase initialized successfully!');

        // Setup real-time listener for medications
        const medsRef = collection(dbInstance, 'medications');
        const unsubMeds = onSnapshot(medsRef, (snapshot) => {
          const meds = [];
          snapshot.forEach((doc) => {
            meds.push({ id: doc.id, ...doc.data() });
          });
          localStorage.setItem('medications', JSON.stringify(meds));
          if (globalSyncCallback) globalSyncCallback('medications');
        }, (error) => {
          console.error('Meds sync error:', error);
        });
        unsubscribers.push(unsubMeds);

        // Setup real-time listener for logs
        const logsRef = collection(dbInstance, 'logs');
        const unsubLogs = onSnapshot(logsRef, (snapshot) => {
          const logs = [];
          snapshot.forEach((doc) => {
            logs.push({ id: doc.id, ...doc.data() });
          });
          // Sort logs by timestamp descending
          logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
          localStorage.setItem('logs', JSON.stringify(logs));
          if (globalSyncCallback) globalSyncCallback('logs');
        }, (error) => {
          console.error('Logs sync error:', error);
        });
        unsubscribers.push(unsubLogs);

        // Setup real-time listener for settings
        const settingsDocRef = doc(dbInstance, 'settings', 'user_settings');
        const unsubSettings = onSnapshot(settingsDocRef, (docSnap) => {
          if (docSnap.exists()) {
            localStorage.setItem('settings', JSON.stringify(docSnap.data()));
            if (globalSyncCallback) globalSyncCallback('settings');
          } else {
            // Write default settings to Firestore if not present
            const defaultSettings = getSettings();
            setDoc(settingsDocRef, defaultSettings);
          }
        }, (error) => {
          console.error('Settings sync error:', error);
        });
        unsubscribers.push(unsubSettings);

      } else {
        isFirebaseActive = false;
      }
    } catch (e) {
      console.error('Failed to initialize Firebase:', e);
      isFirebaseActive = false;
    }
  } else {
    isFirebaseActive = false;
  }
};

export const getMedications = () => {
  const meds = localStorage.getItem('medications');
  return meds ? JSON.parse(meds) : [];
};

export const addMedication = async (medication) => {
  const newMed = {
    ...medication,
    createdAt: new Date().toISOString()
  };

  if (isFirebaseActive && dbInstance) {
    try {
      const medsRef = collection(dbInstance, 'medications');
      await addDoc(medsRef, newMed);
    } catch (e) {
      console.error('Firebase addMedication failed, saving locally:', e);
      saveLocalMedication(newMed);
    }
  } else {
    saveLocalMedication(newMed);
  }
};

const saveLocalMedication = (newMed) => {
  const meds = getMedications();
  const medWithId = { ...newMed, id: Date.now().toString() };
  localStorage.setItem('medications', JSON.stringify([...meds, medWithId]));
  if (globalSyncCallback) globalSyncCallback('medications');
  return medWithId;
};

export const deleteMedication = async (id) => {
  if (isFirebaseActive && dbInstance) {
    try {
      const docRef = doc(dbInstance, 'medications', id);
      await deleteDoc(docRef);
    } catch (e) {
      console.error('Firebase deleteMedication failed, deleting locally:', e);
      deleteLocalMedication(id);
    }
  } else {
    deleteLocalMedication(id);
  }
};

const deleteLocalMedication = (id) => {
  const meds = getMedications();
  localStorage.setItem('medications', JSON.stringify(meds.filter(m => m.id !== id)));
  if (globalSyncCallback) globalSyncCallback('medications');
};

export const getLogs = () => {
  const logs = localStorage.getItem('logs');
  return logs ? JSON.parse(logs) : [];
};

export const addLog = async (log) => {
  const newLog = {
    ...log,
    timestamp: new Date().toISOString()
  };

  if (isFirebaseActive && dbInstance) {
    try {
      const logsRef = collection(dbInstance, 'logs');
      await addDoc(logsRef, newLog);
    } catch (e) {
      console.error('Firebase addLog failed, saving locally:', e);
      saveLocalLog(newLog);
    }
  } else {
    saveLocalLog(newLog);
  }
};

const saveLocalLog = (newLog) => {
  const logs = getLogs();
  const logWithId = { ...newLog, id: Date.now().toString() };
  localStorage.setItem('logs', JSON.stringify([logWithId, ...logs]));
  if (globalSyncCallback) globalSyncCallback('logs');
  return logWithId;
};

export const getSettings = () => {
  const settings = localStorage.getItem('settings');
  return settings ? JSON.parse(settings) : {
    caregiverName: '',
    caregiverContact: '',
    voiceEnabled: true,
    snoozeDuration: 1
  };
};

export const updateSettings = async (settings) => {
  const current = getSettings();
  const updated = { ...current, ...settings };
  localStorage.setItem('settings', JSON.stringify(updated));
  if (globalSyncCallback) globalSyncCallback('settings');

  if (isFirebaseActive && dbInstance) {
    try {
      const docRef = doc(dbInstance, 'settings', 'user_settings');
      await setDoc(docRef, updated);
    } catch (e) {
      console.error('Firebase updateSettings failed:', e);
    }
  }
};

export const getFirebaseConfig = () => {
  const config = localStorage.getItem('firebase_config');
  return config ? JSON.parse(config) : null;
};

export const saveFirebaseConfig = (config) => {
  if (config) {
    localStorage.setItem('firebase_config', JSON.stringify(config));
  } else {
    localStorage.removeItem('firebase_config');
  }
  initDB();
  if (globalSyncCallback) globalSyncCallback('config');
};

export const getDbStatus = () => {
  return {
    isFirebaseActive,
    hasConfig: !!localStorage.getItem('firebase_config')
  };
};

export const clearData = () => {
  localStorage.removeItem('medications');
  localStorage.removeItem('logs');
  localStorage.removeItem('settings');
  localStorage.removeItem('firebase_config');
  isFirebaseActive = false;
  dbInstance = null;
  unsubscribers.forEach(unsub => unsub());
  unsubscribers = [];
  initDB();
};

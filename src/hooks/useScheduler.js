import { useState, useEffect } from 'react';
import { getMedications, addLog, getSettings } from '../db/db';

export const useScheduler = () => {
  const [currentAlert, setCurrentAlert] = useState(null);
  const [currentAlertTime, setCurrentAlertTime] = useState(null); // The scheduled slot this was triggered for

  useEffect(() => {
    const checkSchedule = () => {
      const now = new Date();
      const currentHours = now.getHours().toString().padStart(2, '0');
      const currentMinutes = now.getMinutes().toString().padStart(2, '0');
      const currentTimeString = `${currentHours}:${currentMinutes}`;
      const todayString = now.toDateString();

      // If an alert is active, check for the 60-second auto-miss timeout
      if (currentAlert) {
        const triggerTimeStr = sessionStorage.getItem('alert_trigger_time');
        if (triggerTimeStr) {
          const triggerTime = Number(triggerTimeStr);
          if (now.getTime() - triggerTime >= 60000) {
            handleAutoMiss(currentAlert, currentAlertTime);
          }
        }
        return;
      }

      const meds = getMedications();

      for (const med of meds) {
        const resolvedKey = `resolved_${med.id}_${todayString}_${med.time}`;
        const isResolved = sessionStorage.getItem(resolvedKey);

        if (isResolved) continue;

        // Check if snooze is active for this med
        const snoozeKey = `snooze_until_${med.id}`;
        const snoozeUntilStr = sessionStorage.getItem(snoozeKey);

        if (snoozeUntilStr) {
          const snoozeUntil = Number(snoozeUntilStr);
          if (now.getTime() >= snoozeUntil) {
            // Snooze expired! Trigger the alert again
            sessionStorage.removeItem(snoozeKey);
            triggerAlert(med, med.time);
            break;
          }
        } else if (currentTimeString === med.time) {
          // Match scheduled time! Ensure we only trigger once per minute
          const initialTriggerKey = `initial_trigger_${med.id}_${todayString}_${med.time}`;
          if (!sessionStorage.getItem(initialTriggerKey)) {
            sessionStorage.setItem(initialTriggerKey, 'true');
            triggerAlert(med, med.time);
            break;
          }
        }
      }
    };

    const triggerAlert = (med, scheduledTime) => {
      setCurrentAlert(med);
      setCurrentAlertTime(scheduledTime);
      sessionStorage.setItem('alert_trigger_time', Date.now().toString());
    };

    // Check immediately, then every second
    checkSchedule();
    const intervalId = setInterval(checkSchedule, 1000);

    return () => clearInterval(intervalId);
  }, [currentAlert, currentAlertTime]);

  const handleAutoMiss = async (med, scheduledTime) => {
    // Record in history log
    await addLog({
      medId: med.id,
      medName: med.name,
      status: 'Missed'
    });

    // Mark as resolved for today's slot
    const todayString = new Date().toDateString();
    sessionStorage.setItem(`resolved_${med.id}_${todayString}_${scheduledTime}`, 'true');

    // Trigger caregiver escalation alert
    const settings = getSettings();
    const caregiverStr = settings.caregiverName 
      ? `${settings.caregiverName} (${settings.caregiverContact})`
      : med.caregiver || 'Not configured';

    // Dispatch global event for the App components to react
    const event = new CustomEvent('caregiver-emergency', {
      detail: {
        message: `Emergency Alert: Missed dose of ${med.name} (${med.dosage})!`,
        caregiver: caregiverStr
      }
    });
    window.dispatchEvent(event);

    setCurrentAlert(null);
    setCurrentAlertTime(null);
    sessionStorage.removeItem('alert_trigger_time');
  };

  const snoozeAlert = (minutes) => {
    if (currentAlert) {
      const snoozeUntil = Date.now() + minutes * 60 * 1000;
      sessionStorage.setItem(`snooze_until_${currentAlert.id}`, snoozeUntil.toString());

      // Log snooze action
      addLog({
        medId: currentAlert.id,
        medName: currentAlert.name,
        status: 'Snoozed'
      });

      setCurrentAlert(null);
      setCurrentAlertTime(null);
      sessionStorage.removeItem('alert_trigger_time');
    }
  };

  const resolveAlert = (status) => {
    if (currentAlert && currentAlertTime) {
      const todayString = new Date().toDateString();
      sessionStorage.setItem(`resolved_${currentAlert.id}_${todayString}_${currentAlertTime}`, 'true');

      setCurrentAlert(null);
      setCurrentAlertTime(null);
      sessionStorage.removeItem('alert_trigger_time');
    }
  };

  return { currentAlert, currentAlertTime, snoozeAlert, resolveAlert };
};

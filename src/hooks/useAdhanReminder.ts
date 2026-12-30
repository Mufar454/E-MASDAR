import { useEffect, useRef, useState } from 'react';
import type { PrayerTimesResult } from '@/services/prayerTimes';
import {
  playAdhanAudio, stopAdhanAudio, getSelectedAdhanSound, getDownloadStatus,
  type AdhanSoundId,
} from '@/services/adhanAudio';
import { requestAdhanPermission } from '@/services/adhanNotifications';

const KEY = 'masdar-adhan-enabled';
const LAST_KEY = 'masdar-adhan-last';
const ADHAN_KEYS: Array<keyof PrayerTimesResult['timings']> = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export function useAdhanReminder(timings: PrayerTimesResult['timings'] | null) {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
  });
  const [lastPlayed, setLastPlayed] = useState<string | null>(null);
  const [notifPerm, setNotifPerm] = useState<boolean | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const firedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LAST_KEY);
      if (raw) firedRef.current = new Set(JSON.parse(raw) as string[]);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (enabled) requestAdhanPermission().then((p) => { if (!cancelled) setNotifPerm(p); });
    return () => { cancelled = true; };
  }, [enabled]);

  const toggle = () => {
    setEnabled((v) => {
      const next = !v;
      try { localStorage.setItem(KEY, next ? '1' : '0'); } catch { /* ignore */ }
      if (next) {
        const id = getSelectedAdhanSound() as AdhanSoundId;
        void playAdhanAudio(id).then(() => setIsPlaying(false)).catch(() => setIsPlaying(false));
      }
      return next;
    });
  };

  const playSelected = () => {
    const id = getSelectedAdhanSound() as AdhanSoundId;
    if (getDownloadStatus(id) !== 'terunduh' && id !== 'beep') return;
    setIsPlaying(true);
    void playAdhanAudio(id)
      .then(() => setIsPlaying(false))
      .catch(() => setIsPlaying(false));
  };

  const stopSelected = () => {
    stopAdhanAudio();
    setIsPlaying(false);
  };

  useEffect(() => {
    if (!enabled || !timings) return;
    const tick = () => {
      const now = new Date();
      const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const day = now.toISOString().slice(0, 10);
      for (const k of ADHAN_KEYS) {
        const t = timings[k];
        if (!t || t === '-') continue;
        const id = `${day}:${k}:${t}`;
        if (t === hm && !firedRef.current.has(id)) {
          firedRef.current.add(id);
          try { localStorage.setItem(LAST_KEY, JSON.stringify([...firedRef.current].slice(-20))); } catch { /* ignore */ }
          setLastPlayed(k);
          const soundId = getSelectedAdhanSound() as AdhanSoundId;
          setIsPlaying(true);
          void playAdhanAudio(soundId)
            .then(() => setIsPlaying(false))
            .catch(() => setIsPlaying(false));
        }
      }
    };
    tick();
    const iv = window.setInterval(tick, 15000);
    return () => window.clearInterval(iv);
  }, [enabled, timings]);

  return { enabled, toggle, lastPlayed, notifPerm, isPlaying, playSelected, stopSelected };
}

export type { AdhanSoundId };

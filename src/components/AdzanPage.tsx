import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Bell, BellOff, Download, Play, Square, Trash2, Volume2 } from 'lucide-react';
import PrayerWidget from '@/components/PrayerWidget';
import { fetchPrayerTimesByCity, fetchPrayerTimesByCoords, type PrayerTimesResult } from '@/services/prayerTimes';
import { useAdhanReminder } from '@/hooks/useAdhanReminder';
import {
  ADHAN_SOUNDS, ADHAN_SOUND_KEY, getSelectedAdhanSound, getDownloadStatus,
  getDownloadError, clearDownloadError,
  downloadAdhanAudio, deleteAdhanAudio, playAdhanAudio,
  type AdhanSoundId,
} from '@/services/adhanAudio';

interface Props {
  darkMode: boolean;
  onBack: () => void;
}

export default function AdzanPage({ darkMode, onBack }: Props) {
  const [timings, setTimings] = useState<PrayerTimesResult['timings'] | null>(null);
  const [soundId, setSoundId] = useState<AdhanSoundId>(getSelectedAdhanSound());
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const apply = (r: PrayerTimesResult) => { if (!cancelled) setTimings(r.timings); };
    const fallback = () => fetchPrayerTimesByCity('Pontianak', 'Indonesia').then(apply).catch(() => {});
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchPrayerTimesByCoords(pos.coords.latitude, pos.coords.longitude).then(apply).catch(fallback),
        fallback,
        { timeout: 5000, maximumAge: 600000 }
      );
    } else fallback();
    return () => { cancelled = true; };
  }, []);

  const { enabled, toggle, lastPlayed, isPlaying, stopSelected } = useAdhanReminder(timings);

  const changeSound = (id: AdhanSoundId) => {
    setSoundId(id);
    try { localStorage.setItem(ADHAN_SOUND_KEY, id); } catch { /* ignore */ }
  };

  const handleDownload = async (id: AdhanSoundId) => {
    if (id === 'beep') return;
    clearDownloadError(id);
    try {
      await downloadAdhanAudio(id);
    } catch { /* error handled in service & shown in UI */ }
  };

  const handleDelete = async (id: AdhanSoundId) => {
    if (id === 'beep') return;
    await deleteAdhanAudio(id);
  };

  const status = getDownloadStatus(soundId);
  const isDownloaded = soundId === 'beep' || status === 'terunduh';

  const preview = useCallback(() => {
    if (!isDownloaded) {
      setPreviewing(false);
      return;
    }
    setPreviewing(true);
    void playAdhanAudio(soundId)
      .then(() => setPreviewing(false))
      .catch(() => setPreviewing(false));
  }, [soundId, isDownloaded]);

  return (
    <div className={`min-h-screen ${darkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'} pb-24`}>
      <header className="bg-gradient-to-br from-emerald-800 via-emerald-900 to-slate-950 text-white border-b border-amber-400/30 px-4 pt-6 pb-6">
        <div className="max-w-2xl mx-auto">
          <button onClick={onBack} className="flex items-center gap-1 text-xs text-amber-300 mb-3 hover:text-amber-200">
            <ArrowLeft size={14} /> Kembali
          </button>
          <p className="font-arabic text-amber-300" dir="rtl">مَوَاقِيْتُ الصَّلَاةِ</p>
          <h1 className="text-xl font-bold">Jadwal Sholat & Adzan</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto">
        <PrayerWidget darkMode={darkMode} compact={false} />

        <section className={`mx-4 mt-4 rounded-2xl border p-4 ${darkMode ? 'bg-slate-900/90 border-slate-700' : 'bg-white border-emerald-100'}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2 min-w-0">
              <Volume2 size={18} className="text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className={`text-sm font-semibold ${darkMode ? 'text-emerald-200' : 'text-emerald-800'}`}>Pengingat Adzan Otomatis</p>
                <p className={`text-[11px] mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Memutar nada pengingat saat waktu Subuh, Dzuhur, Ashar, Maghrib, dan Isya (saat aplikasi aktif). Aktifkan setelah interaksi agar audio diizinkan perangkat.
                </p>
                {lastPlayed && (
                  <p className="text-[11px] text-amber-400 mt-1">Terakhir: {lastPlayed}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={toggle}
              className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                enabled
                  ? 'bg-amber-400/20 text-amber-200 border-amber-400/40'
                  : darkMode ? 'bg-slate-800 text-slate-300 border-slate-600' : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
              aria-pressed={enabled}
            >
              {enabled ? <Bell size={14} /> : <BellOff size={14} />}
              {enabled ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-700/40">
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className={`text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>Suara / Muazin</p>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={preview} disabled={!isDownloaded}
                  className={`flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg transition-all ${!isDownloaded ? 'opacity-50 cursor-not-allowed' : 'bg-amber-400/15 text-amber-300 border border-amber-400/30'}`}>
                  <Play size={12} /> {previewing ? 'Memutar...' : 'Uji suara'}
                </button>
                {isPlaying && (
                  <button type="button" onClick={stopSelected}
                    className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-red-50/60 text-red-600 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-500/30">
                    <Square size={12} /> Stop
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {ADHAN_SOUNDS.map((s) => {
                const st = getDownloadStatus(s.id);
                const isSel = soundId === s.id;
                const isBeep = s.id === 'beep';
                const ready = isBeep || st === 'terunduh';
                const downloading = st === 'mengunduh';
                const error = st === 'error';
                return (
                  <div key={s.id} role="button" tabIndex={0} onClick={() => changeSound(s.id)}
                    className={`flex flex-col items-start gap-0.5 px-3 py-2.5 rounded-lg border transition-all cursor-pointer ${isSel ? 'bg-amber-400/20 border-amber-400/40' : darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex items-center gap-1.5 w-full">
                      <span className={`text-sm font-semibold ${isSel ? 'text-amber-400' : darkMode ? 'text-slate-300' : 'text-slate-700'}`}>{s.label}</span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded border ${error ? 'bg-red-50/60 text-red-500 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-500/30' : downloading ? 'bg-amber-50/60 text-amber-600 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-500/30' : ready ? 'bg-emerald-50/60 text-emerald-600 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-500/30' : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'}`}>
                        {error ? 'Gagal' : downloading ? 'Mengunduh...' : ready ? 'Terunduh' : 'Belum'}
                      </span>
                    </div>
                    <span className={`text-[10px] ${darkMode ? 'text-slate-500' : 'text-slate-600'}`}>{s.name}</span>
                    {!isBeep && (
                      <div className="flex items-center gap-1 w-full mt-1">
                        {downloading ? (
                          <button type="button" onClick={() => handleDownload(s.id)} disabled
                            className="flex items-center gap-1 text-[10px] text-slate-400 dark:text-slate-500">
                            <Download size={12} className="animate-spin" /> Unduh
                          </button>
                        ) : error ? (
                          <button type="button" onClick={() => handleDownload(s.id)}
                            className="flex items-center gap-1 text-[10px] text-red-500 dark:text-red-400 hover:text-red-400 dark:hover:text-red-300">
                            <Download size={12} /> Coba Lagi
                          </button>
                        ) : ready ? (
                          <button type="button" onClick={() => handleDelete(s.id)}
                            className="flex items-center gap-1 text-[10px] text-slate-400 dark:text-slate-500 hover:text-slate-300 dark:hover:text-slate-200">
                            <Trash2 size={12} /> Hapus
                          </button>
                        ) : (
                          <button type="button" onClick={() => handleDownload(s.id)}
                            className="flex items-center gap-1 text-[10px] text-amber-500 dark:text-amber-400 hover:text-amber-400 dark:hover:text-amber-300">
                            <Download size={12} /> Unduh
                          </button>
                        )}
                      </div>
                    )}
                    {error && (
                      <p className={`mt-1 text-[9px] ${darkMode ? 'text-red-400' : 'text-red-500'}`}>
                        {getDownloadError(s.id) ?? 'Gagal mengunduh.'}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

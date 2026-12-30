export type AdhanSoundId = 'makkah' | 'madinah' | 'afasy' | 'basit' | 'qatami' | 'beep';

export interface AdhanSoundOption {
  id: AdhanSoundId;
  label: string;
  name: string;
  url?: string;        // URL eksternal (mp3) untuk unduhan offline
  localUrl?: string;   // fallback aset lokal di public/audio/ (mp3 atau wav)
}

export type DownloadStatus = 'belum' | 'mengunduh' | 'terunduh' | 'error';

const CACHE_NAME = 'masdar-adhan-audio-v1';
const STATUS_PREFIX = 'masdar-adhan-status:';
const ERROR_PREFIX = 'masdar-adhan-error:';
const SELECTED_KEY = 'masdar-adhan-sound';
const DOWNLOAD_TIMEOUT_MS = 15000;

export const ADHAN_SOUNDS: AdhanSoundOption[] = [
  { id: 'makkah', label: 'Adzan Makkah', name: 'Muazin Makkah', url: 'https://praytimes.org/audio/sunni/Adhan-Makkah.mp3', localUrl: '/audio/adzan-makkah.mp3' },
  { id: 'madinah', label: 'Adzan Madinah', name: 'Muazin Madinah', url: 'https://praytimes.org/audio/sunni/Adhan-Madinah.mp3', localUrl: '/audio/adzan-madinah.mp3' },
  { id: 'afasy', label: 'Mishary Rashid Alafasy', name: 'Mishary Rashid Alafasy', url: 'https://cdn.aladhan.com/audio/adhans/a9.mp3', localUrl: '/audio/adzan-afasy.mp3' },
  { id: 'basit', label: 'Abdul Basit', name: 'Abdul Basit Abdul Samad', url: 'https://praytimes.org/audio/sunni/Abdul-Basit.mp3', localUrl: '/audio/adzan-basit.mp3' },
  { id: 'qatami', label: 'Nasser Al Qatami', name: 'Nasser Al Qatami', url: 'https://download.media.islamway.net/lessons/scho1033/510_NaserElQetami_Azan_Call_To_Prayer.mp3', localUrl: '/audio/adzan-qatami.mp3' },
  { id: 'beep', label: 'Nada Lokal', name: 'Beep lokal (offline)', url: undefined },
];

export const ADHAN_SOUND_KEY = SELECTED_KEY;

export function getSelectedAdhanSound(): AdhanSoundId {
  try { return localStorage.getItem(SELECTED_KEY) as AdhanSoundId || 'afasy'; } catch { return 'afasy'; }
}

export function setSelectedAdhanSound(id: AdhanSoundId): void {
  try { localStorage.setItem(SELECTED_KEY, id); } catch { /* ignore */ }
}

export function getDownloadStatus(id: AdhanSoundId): DownloadStatus {
  if (id === 'beep') return 'terunduh';
  try {
    const raw = localStorage.getItem(STATUS_PREFIX + id);
    return (raw as DownloadStatus) ?? 'belum';
  } catch { return 'belum'; }
}

export function getDownloadError(id: AdhanSoundId): string | null {
  if (id === 'beep') return null;
  try {
    return localStorage.getItem(ERROR_PREFIX + id) ?? null;
  } catch { return null; }
}

function setDownloadStatus(id: AdhanSoundId, status: DownloadStatus): void {
  if (id === 'beep') return;
  try { localStorage.setItem(STATUS_PREFIX + id, status); } catch { /* ignore */ }
}

function setDownloadError(id: AdhanSoundId, message: string | null): void {
  if (id === 'beep') return;
  try {
    if (message) localStorage.setItem(ERROR_PREFIX + id, message);
    else localStorage.removeItem(ERROR_PREFIX + id);
  } catch { /* ignore */ }
}

export function clearDownloadError(id: AdhanSoundId): void {
  setDownloadError(id, null);
}

const cacheAvailable = typeof window !== 'undefined' && 'caches' in window;

async function openCache() {
  if (!cacheAvailable) throw new Error('Cache Storage tidak tersedia di platform ini');
  return caches.open(CACHE_NAME);
}

function classifyError(e: unknown, status?: number): string {
  if (status !== undefined) {
    if (status === 404) return 'File audio tidak ditemukan di server (404).';
    if (status === 403) return 'Akses audio ditolak server (403).';
    if (status === 429) return 'Terlalu banyak permintaan, coba lagi nanti (429).';
    if (status >= 500) return 'Server audio mengalami gangguan (' + status + ').';
    return 'Gagal mengunduh audio (HTTP ' + status + ').';
  }
  if (e instanceof TypeError) {
    const msg = String(e);
    if (/cors|cross.origin|cross origin/i.test(msg)) return 'Unduhan diblokir kebijakan CORS server. Gunakan Nada Lokal atau unduh ulang nanti.';
    return 'Jaringan tidak terjangkau atau CORS diblokir. Periksa koneksi internet.';
  }
  if (e instanceof DOMException && e.name === 'AbortError') {
    return 'Unduhan terlalu lama (timeout). Coba kembali atau gunakan Nada Lokal.';
  }
  if (e instanceof Error) return e.message;
  return 'Terjadi kesalahan saat mengunduh audio.';
}

export async function isAudioDownloaded(id: AdhanSoundId): Promise<boolean> {
  if (id === 'beep') return true;
  if (!cacheAvailable) return false;
  const opt = ADHAN_SOUNDS.find((s) => s.id === id);
  if (!opt?.url) return false;
  try {
    const cache = await openCache();
    return !!(await cache.match(opt.url));
  } catch {
    return false;
  }
}

export async function downloadAdhanAudio(id: AdhanSoundId): Promise<void> {
  if (id === 'beep') { setDownloadStatus(id, 'terunduh'); setDownloadError(id, null); return; }
  const opt = ADHAN_SOUNDS.find((s) => s.id === id);
  if (!opt?.url) { setDownloadStatus(id, 'error'); setDownloadError(id, 'URL audio tidak dikonfigurasi'); throw new Error('URL audio tidak dikonfigurasi'); }

  const attempt = async (audioUrl: string): Promise<void> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
    try {
      const res = await fetch(audioUrl, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const cache = await openCache();
      await cache.put(audioUrl, res.clone());
      setDownloadStatus(id, 'terunduh');
      setDownloadError(id, null);
    } catch (e) {
      clearTimeout(timeoutId);
      throw e;
    }
  };

  setDownloadStatus(id, 'mengunduh');
  setDownloadError(id, null);

  try {
    await attempt(opt.url);
    return;
  } catch (extErr) {
    // Fallback ke aset lokal (public/audio/) agar tidak macet di WebView/APK atau PWA saat CORS/timeout.
    if (opt.localUrl) {
      try {
        await attempt(opt.localUrl);
        return;
      } catch (localErr) {
        const msg = classifyError(localErr);
        setDownloadStatus(id, 'error');
        setDownloadError(id, msg + ' (fallback lokal juga gagal: ' + String(localErr) + ')');
        throw new Error(msg);
      }
    }
    const msg = classifyError(extErr);
    setDownloadStatus(id, 'error');
    setDownloadError(id, msg);
    throw new Error(msg);
  }
}

export async function deleteAdhanAudio(id: AdhanSoundId): Promise<void> {
  if (id === 'beep') { setDownloadStatus(id, 'belum'); setDownloadError(id, null); return; }
  const opt = ADHAN_SOUNDS.find((s) => s.id === id);
  if (opt?.url && cacheAvailable) {
    try {
      const cache = await openCache();
      await cache.delete(opt.url);
    } catch { /* ignore */ }
  }
  setDownloadStatus(id, 'belum');
  setDownloadError(id, null);
}

function playBeep(): void {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 880;
    o.connect(g);
    g.connect(ctx.destination);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    o.start();
    o.stop(ctx.currentTime + 0.65);
    window.setTimeout(() => { void ctx.close(); }, 1000);
  } catch {
    // audio unavailable
  }
}

let currentAudio: HTMLAudioElement | null = null;

export function stopAdhanAudio(): void {
  try {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.src = '';
      currentAudio = null;
    }
  } catch { /* ignore */ }
}

export async function playAdhanAudio(id: AdhanSoundId = 'afasy'): Promise<void> {
  stopAdhanAudio();

  if (id === 'beep') { playBeep(); return; }

  const opt = ADHAN_SOUNDS.find((s) => s.id === id);
  if (!opt?.url) throw new Error('Audio tidak dikonfigurasi');

  let played = false;
  try {
    if (cacheAvailable) {
      const cache = await openCache();
      const res = await cache.match(opt.url);
      if (res) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.volume = 0.7;
        currentAudio = audio;
        await audio.play();
        played = true;
        audio.onended = () => { if (currentAudio === audio) currentAudio = null; URL.revokeObjectURL(url); };
      }
    }
  } catch { /* fall through to error */ }

  if (!played) {
    playBeep();
    return;
  }
}

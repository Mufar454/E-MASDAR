import { cacheGet, cacheSet } from '@/services/cache';

export interface PrayerTimings {
  Imsak: string;
  Fajr: string;
  Sunrise: string;
  Dhuha: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface PrayerTimesResult {
  timings: PrayerTimings;
  date: string;
  hijri: string;
  location: string;
  cached?: boolean;
}

interface AladhanResponse {
  code: number;
  data?: {
    timings: Record<string, string>;
    date: { readable: string; hijri: { day: string; month: { en: string }; year: string } };
  };
}

function cleanTime(value: string): string {
  return (value ?? '-').split(' ')[0] ?? value;
}

function normalize(json: AladhanResponse, location: string): PrayerTimesResult {
  if (json.code !== 200 || !json.data) throw new Error('Data jadwal sholat tidak valid');
  const t = json.data.timings;
  const sunrise = cleanTime(t.Sunrise);
  return {
    timings: {
      Imsak: cleanTime(t.Imsak),
      Fajr: cleanTime(t.Fajr),
      Sunrise: sunrise,
      Dhuha: cleanTime(t.Dhuha ?? sunrise),
      Dhuhr: cleanTime(t.Dhuhr),
      Asr: cleanTime(t.Asr),
      Maghrib: cleanTime(t.Maghrib),
      Isha: cleanTime(t.Isha),
    },
    date: json.data.date.readable,
    hijri: `${json.data.date.hijri.day} ${json.data.date.hijri.month.en} ${json.data.date.hijri.year} H`,
    location,
  };
}

function makeKey(scope: string, lat: number | null, lon: number | null, day: string): string {
  const pos = lat !== null && lon !== null ? `${lat.toFixed(2)}:${lon.toFixed(2)}` : 'city';
  return `prayer:${scope}:${pos}:${day}`;
}

async function fetchAndCache(url: string, key: string, location: string): Promise<PrayerTimesResult> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Gagal memuat jadwal sholat');
    const result = normalize((await res.json()) as AladhanResponse, location);
    cacheSet(key, result, 365 * 24 * 60 * 60 * 1000);
    return result;
  } catch {
    const cached = cacheGet<PrayerTimesResult>(key);
    if (cached) return { ...cached, cached: true };
    throw new Error('Gagal memuat jadwal sholat');
  }
}

export async function fetchPrayerTimesByCoords(lat: number, lon: number): Promise<PrayerTimesResult> {
  const day = new Date().toISOString().slice(0, 10);
  const key = makeKey('coords', lat, lon, day);
  return fetchAndCache(`https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=20`, key, 'Lokasi Anda');
}

export function getCachedPrayerTimesByCoords(lat: number, lon: number): PrayerTimesResult | null {
  const day = new Date().toISOString().slice(0, 10);
  return cacheGet<PrayerTimesResult>(makeKey('coords', lat, lon, day));
}

export function getCachedPrayerTimesByCity(): PrayerTimesResult | null {
  const day = new Date().toISOString().slice(0, 10);
  const key = makeKey('city', null, null, day);
  return cacheGet<PrayerTimesResult>(key);
}

export async function fetchPrayerTimesByCity(city = 'Pontianak', country = 'Indonesia'): Promise<PrayerTimesResult> {
  const day = new Date().toISOString().slice(0, 10);
  const key = makeKey('city', null, null, day);
  return fetchAndCache(`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=20`, key, city);
}

export function getCachedPrayerTimes(scope: 'coords' | 'city', day: string, lat: number | null = null, lon: number | null = null): PrayerTimesResult | null {
  return cacheGet<PrayerTimesResult>(makeKey(scope, lat, lon, day));
}

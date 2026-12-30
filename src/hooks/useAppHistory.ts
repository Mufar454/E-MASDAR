import { useCallback, useEffect, useState } from 'react';
import type { PageId } from '@/types';

const HASH_MAP: Record<string, PageId> = {
  '': 'home',
  quran: 'quran',
  kiblat: 'kiblat',
  hijri: 'kalender-hijriyah',
  adzan: 'adzan-sholat',
};

const toHash = (p: PageId): string => {
  if (p === 'home') return '';
  if (p === 'quran') return '#quran';
  if (p === 'kiblat') return '#kiblat';
  if (p === 'kalender-hijriyah') return '#hijri';
  if (p === 'adzan-sholat') return '#adzan';
  return `#${p}`;
};

const fromHash = (hash: string): PageId => HASH_MAP[hash.replace(/^#/, '')] ?? 'home';

export function useAppHistory() {
  const [page, setPage] = useState<PageId>(() => fromHash(window.location.hash));

  const push = useCallback((next: PageId, opts?: { replace?: boolean }) => {
    setPage(next);
    const url = toHash(next);
    if (opts?.replace) window.history.replaceState({ page: next }, '', url || `${location.pathname}${location.search}`);
    else window.history.pushState({ page: next }, '', url || `${location.pathname}${location.search}`);
  }, []);

  useEffect(() => {
    if (window.location.hash === '') {
      window.history.replaceState({ page }, '', `${location.pathname}${location.search}`);
    }
  }, [page]);

  useEffect(() => {
    const onPop = () => setPage(fromHash(window.location.hash));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return { page, push };
}

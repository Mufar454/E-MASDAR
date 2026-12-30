import { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import type { PageId } from '@/types';

interface NavEntry {
  id: string;
  page: PageId;
  label?: string;
  scrollY?: number;
  activeTab?: string;
  params?: Record<string, string>;
  timestamp: number;
}

interface NavContextType {
  stack: NavEntry[];
  current: NavEntry | null;
  canGoBack: boolean;
  navigate: (page: PageId, opts?: {
    label?: string;
    replace?: boolean;
    scrollY?: number;
    activeTab?: string;
    params?: Record<string, string>;
  }) => void;
  goBack: () => boolean;
  goHome: () => void;
  reset: () => void;
  updateCurrent: (updates: Partial<Pick<NavEntry, 'scrollY' | 'activeTab' | 'label' | 'params'>>) => void;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
}

const NavContext = createContext<NavContextType | null>(null);

const makeId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

const pageToUrl = (page: PageId): string => (page === 'home' ? '' : `#${page}`);

// Halaman yang valid untuk inisialisasi dari hash saat reload langsung.
const HASH_PAGES: PageId[] = [
  'home', 'adzan-sholat', 'quran', 'kiblat', 'kalender-hijriyah', 'about',
  'surah-pilihan', 'ratib-hizib', 'maulid-qashidah', 'kumpulan-doa',
  'tahlil-jenazah', 'khutbah-acara',
];

function isHashPage(hash: string): hash is PageId {
  return HASH_PAGES.includes(hash as PageId);
}

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [stack, setStack] = useState<NavEntry[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const initialized = useRef(false);

  const current = stack[stack.length - 1] ?? null;
  const canGoBack = stack.length > 1;

  const navigate = useCallback(
    (page: PageId, opts: {
      label?: string;
      replace?: boolean;
      scrollY?: number;
      activeTab?: string;
      params?: Record<string, string>;
    } = {}) => {
      const entry: NavEntry = {
        id: makeId(),
        page,
        label: opts.label,
        scrollY: opts.scrollY,
        activeTab: opts.activeTab,
        params: opts.params,
        timestamp: Date.now(),
      };

      const currentLen = stack.length;

      if (opts.replace && currentLen > 0) {
        setStack((prev) => [...prev.slice(0, -1), entry]);
        window.history.replaceState(
          { stackLength: currentLen, entryId: entry.id },
          '',
          pageToUrl(page) || window.location.pathname
        );
      } else {
        setStack((prev) => [...prev, entry]);
        window.history.pushState(
          { stackLength: currentLen + 1, entryId: entry.id },
          '',
          pageToUrl(page) || window.location.pathname
        );
      }
    },
    [stack]
  );

  const goBack = useCallback(() => {
    if (modalOpen) {
      setModalOpen(false);
      return true;
    }
    if (stack.length <= 1) {
      // Fallback ke home saat stack kosong atau hanya satu entri.
      const entry: NavEntry = { id: makeId(), page: 'home', timestamp: Date.now() };
      setStack([entry]);
      window.history.replaceState({ stackLength: 1, entryId: entry.id }, '', pageToUrl('home'));
      return true;
    }

    setStack((prev) => {
      const next = prev.slice(0, -1);
      const prevEntry = next[next.length - 1];
      if (prevEntry) {
        window.history.replaceState(
          { stackLength: next.length, entryId: prevEntry.id },
          '',
          pageToUrl(prevEntry.page) || window.location.pathname
        );
      }
      return next;
    });
    return true;
  }, [stack.length, modalOpen]);

  const goHome = useCallback(() => {
    const entry: NavEntry = { id: makeId(), page: 'home', timestamp: Date.now() };
    setStack([entry]);
    window.history.replaceState({ stackLength: 1 }, '', window.location.pathname);
  }, []);

  const reset = useCallback(() => {
    setStack([]);
  }, []);

  const updateCurrent = useCallback(
    (updates: Partial<Pick<NavEntry, 'scrollY' | 'activeTab' | 'label' | 'params'>>) => {
      setStack((prev) => {
        if (prev.length === 0) return prev;
        const last = { ...prev[prev.length - 1], ...updates };
        return [...prev.slice(0, -1), last];
      });
    },
    []
  );

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      if (stack.length === 0) {
        const hash = window.location.hash.replace(/^#/, '');
        if (hash && isHashPage(hash)) {
          navigate(hash, { replace: true });
        } else {
          navigate('home', { replace: true });
        }
      }
    }
  }, [stack.length, navigate]);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const state = e.state as { stackLength?: number; entryId?: string } | null;
      const targetLen = state?.stackLength;
      if (targetLen !== undefined && Number.isInteger(targetLen)) {
        setStack((prev) => {
          const len = Math.max(1, targetLen);
          if (len >= prev.length) return prev;
          return prev.slice(0, len);
        });
      }
      // state tanpa stackLength (bukan navigasi internal): abaikan agar tidak bentrok
      // dengan pushState/replaceState yang dilakukan goBack/navigate.
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const value: NavContextType = {
    stack,
    current,
    canGoBack,
    navigate,
    goBack,
    goHome,
    reset,
    updateCurrent,
    modalOpen,
    setModalOpen,
  };

  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNavigation() {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error('useNavigation must be used within NavigationProvider');
  return ctx;
}

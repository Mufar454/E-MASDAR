import { useCallback, useEffect, useMemo } from 'react';
import { App as CapacitorApp } from '@capacitor/app';

import { usePreferences } from '@/hooks/usePreferences';
import { useNavigation } from '@/contexts/NavigationContext';

// Data Bacaan
import { yasinData } from '@/data/yasin';
import { waqiahData } from '@/data/waqiah';
import { mulkData } from '@/data/alMulk';
import { sajdahData } from '@/data/asSajdah';
import { kahfData } from '@/data/alkahfi';
import { arRahmanData } from './data/arRahmanData';
import { arRoDuData } from "@/data/ar-ro'du";
import { ratibHaddad } from '@/data/ratibHaddad';
import { ratibAlAthasData } from '@/data/ratibatthas';
import { kumpulanZikirData as ratibSyaikhonaData } from '@/data/ratibsyaikhonakholil';
import { simtudduror } from '@/data/simtuddurar';
import { dhiyaulLami } from '@/data/dhiyaulLami';
import { burdahData } from '@/data/burdah';
import { fiiHubbiData } from '@/data/fiiHubbiData';
import { syarobutthohurData } from '@/data/syarobutthohur';
import { hizibSakronData } from '@/data/hizibsakron';
import { hizibBahrData } from '@/data/hizibbahr';
import { hizibNawawiData } from '@/data/hizibnawawi';
import { tahlilData } from '@/data/tahlilData';
import { talqinData } from '@/data/talqinData';
import { doaJenazahAnak } from './data/doaJenazahAnak';
import { tawassulData } from '@/data/tawassulData';
import { doakhotmilquran } from './data/doakhotmilquran';
import { doaParaNabiData } from './data/doaParaNabiData';
import { doaKiaiSuadiData } from './data/doakiaisuadi';
import { doatahajjud } from './data/doatahajjud';
import { doadhuha } from './data/doadhuha';
import { doasyaban } from './data/doasyaban';
import { doatarawih } from './data/doatarawih';
import { doawitir } from './data/doawitir';
import { doaakhirtahunawaltahun } from './data/doaakhirtahunawaltahun';
import { doaSetelahBelajarData } from './data/doasetelahbelajar';
import { doatolakbalatahun } from './data/doaTolakBala';
import { doaHamilData } from '@/data/doaHamilData';
import { doaKesehatanData } from './data/doa-kesehatan';
import { khutbahNikah1Data } from './data/khutbahNikah1';
import { khutbahNikah2Data } from './data/khutbahNikah2';
import { khutbahNikah3Data } from './data/khutbahNikah3';
import { doaAkadNikahData } from '@/data/doaAkadNikahData';
import { doaNikahSyaikhonaKholilData } from './data/doaNikahSyaikhonaKholil';
import { shighotNikahData } from './data/shighot';

// Komponen Tampilan
import Dashboard from '@/components/Dashboard';
import SubMenuPage from '@/components/SubMenuPage';
import ReaderView from '@/components/ReaderView';
import AboutPage from '@/components/AboutPage';
import QuranPage from '@/components/QuranPage';
import QiblaPage from '@/components/QiblaPage';
import HijriCalendarPage from '@/components/HijriCalendarPage';
import AdzanPage from '@/components/AdzanPage';
import FloatingNavbar from '@/components/FloatingNavbar';

import type { PageId } from '@/types';

const SUBMENU_IDS: PageId[] = [
  'surah-pilihan',
  'ratib-hizib',
  'maulid-qashidah',
  'kumpulan-doa',
  'tahlil-jenazah',
  'khutbah-acara',
];

function resolveBook(pageId: PageId) {
  const pid = pageId as string;
  if (pid === 'yasin' || pid === 'doa') return yasinData;
  if (pid === 'waqiah') return waqiahData;
  if (pid === 'mulk' || pid === 'al-mulk' || pid === 'alMulk') return mulkData;
  if (pid === 'sajdah' || pid === 'as-sajdah' || pid === 'asSajdah') return sajdahData;
  if (pid === 'kahf' || pid === 'al-kahf' || pid === 'alkahfi') return kahfData;
  if (pid === 'surah-ar-rahman' || pid === 'ar-rahman') return arRahmanData;
  if (pid === 'rad' || pid === "ar-ro'du") return arRoDuData;
  if (pid === 'ratib' || pid === 'ratib-haddad') return ratibHaddad;
  if (pid === 'ratib-athas') return ratibAlAthasData;
  if (pid === 'ratib-syaikhona-kholil') return ratibSyaikhonaData;
  if (pid === 'hizib-sakron') return hizibSakronData;
  if (pid === 'hizib-bahr') return hizibBahrData;
  if (pid === 'hizib-nawawi' || pid === 'hizib') return hizibNawawiData;
  if (pid === 'simtuddurar' || pid === 'simtudduror' || pid === 'maulid-simtuddurar') return simtudduror;
  if (pid === 'maulid' || pid === 'dhiyaul-lami') return dhiyaulLami;
  if (pid === 'burdah') return burdahData;
  if (pid === 'hubbi') return fiiHubbiData;
  if (pid === 'syarobutthohur') return syarobutthohurData;
  if (pid === 'tawassul' || pid === 'qashidah-tawassul') return tawassulData;
  if (pid === 'doa-khatam' || pid === 'doa-khotmil-quran') return doakhotmilquran;
  if (pid === 'doa-para-nabi' || pid === 'doa-nabi') return doaParaNabiData;
  if (pid === 'doa-kiai-suadi') return doaKiaiSuadiData;
  if (pid === 'doa-tahajud' || pid === 'doa-tahajjud') return doatahajjud;
  if (pid === 'doa-dhuha') return doadhuha;
  if (pid === 'doa-syaban') return doasyaban;
  if (pid === 'doa-tarawih') return doatarawih;
  if (pid === 'doa-witir') return doawitir;
  if (pid === 'doa-akhir-awal-tahun') return doaakhirtahunawaltahun;
  if (pid === 'doa-setelah-belajar') return doaSetelahBelajarData;
  if (pid === 'akad' || pid === 'doa-akad' || pid === 'khutbah-nikah') return doaAkadNikahData;
  if (pid === 'doa-tolak-bala-tahunan') return doatolakbalatahun;
  if (pid === 'doa-kesehatan' || pid === 'kumpulan-doa-kesehatan') return doaKesehatanData;
  if (pid === 'khutbah-nikah-1') return khutbahNikah1Data;
  if (pid === 'khutbah-nikah-2') return khutbahNikah2Data;
  if (pid === 'khutbah-nikah-3') return khutbahNikah3Data;
  if (pid === 'doa-nikah-syaikhona-kholil') return doaNikahSyaikhonaKholilData;
  if (pid === 'shighot-nikah') return shighotNikahData;
  if (pid === 'hamil' || pid === 'doa-hamil') return doaHamilData;
  if (pid === 'tahlil') return tahlilData;
  if (pid === 'talqin') return talqinData;
  if (pid === 'doa-jenazah-anak') return doaJenazahAnak;
  return null;
}

function isReaderPage(pageId: PageId): boolean {
  return resolveBook(pageId) !== null;
}

export default function App() {
  const { prefs, setFontSize, toggleDarkMode } = usePreferences();
  const { current, navigate, goBack, modalOpen, setModalOpen } = useNavigation();
  const page = current?.page ?? 'home';

  const handleNavigate = useCallback(
    (newPage: PageId, opts?: { replace?: boolean; label?: string }) => {
      navigate(newPage, opts);
    },
    [navigate]
  );

  const handleBack = useCallback(() => {
    const wentBack = goBack();
    if (!wentBack && page === 'home') {
      // Already at root: safe behavior (do not exit app automatically from web PWA)
      // Capacitor native backButton is handled separately below.
    }
  }, [goBack, page]);

  // Native hardware back button (Capacitor)
  useEffect(() => {
    const backButtonListener = CapacitorApp.addListener('backButton', () => {
      goBack();
      // Jika sudah berada di root/home, tekan kembali keluar aplikasi.
      if ((current?.page ?? 'home') === 'home') {
        CapacitorApp.exitApp();
      }
    });
    return () => {
      backButtonListener.then((listener) => listener.remove());
    };
  }, [goBack, current]);

  const readerProps = {
    fontSize: prefs.fontSize,
    darkMode: prefs.darkMode,
    onBack: handleBack,
    onFontIncrease: () => setFontSize(prefs.fontSize + 2),
    onFontDecrease: () => setFontSize(prefs.fontSize - 2),
    onToggleDark: toggleDarkMode,
    modalOpen,
    setModalOpen,
  };

  const shouldShowFloatingNavbar = useMemo(() => {
    if (!current) return true;
    const p = current.page;
    return p === 'home' || SUBMENU_IDS.includes(p) || p === 'quran' || p === 'kiblat' || p === 'kalender-hijriyah' || p === 'adzan-sholat';
  }, [current]);

  const book = page && isReaderPage(page as PageId) ? resolveBook(page as PageId) : null;

  return (
    <>
      {page === 'quran' ? (
        <>
          <QuranPage darkMode={prefs.darkMode} onBack={handleBack} />
          {shouldShowFloatingNavbar && <FloatingNavbar active={page} onNavigate={handleNavigate} darkMode={prefs.darkMode} />}
        </>
      ) : page === 'kiblat' ? (
        <>
          <QiblaPage darkMode={prefs.darkMode} onBack={handleBack} />
          {shouldShowFloatingNavbar && <FloatingNavbar active={page} onNavigate={handleNavigate} darkMode={prefs.darkMode} />}
        </>
      ) : page === 'kalender-hijriyah' ? (
        <>
          <HijriCalendarPage darkMode={prefs.darkMode} onBack={handleBack} />
          {shouldShowFloatingNavbar && <FloatingNavbar active={page} onNavigate={handleNavigate} darkMode={prefs.darkMode} />}
        </>
      ) : page === 'adzan-sholat' ? (
        <>
          <AdzanPage darkMode={prefs.darkMode} onBack={handleBack} />
          {shouldShowFloatingNavbar && <FloatingNavbar active={page} onNavigate={handleNavigate} darkMode={prefs.darkMode} />}
        </>
      ) : SUBMENU_IDS.includes(page as PageId) ? (
        <>
          <SubMenuPage categoryId={page as PageId} onNavigate={handleNavigate} onBack={handleBack} darkMode={prefs.darkMode} />
          {shouldShowFloatingNavbar && <FloatingNavbar active={page} onNavigate={handleNavigate} darkMode={prefs.darkMode} />}
        </>
      ) : book ? (
        <ReaderView {...readerProps} book={book} pageId={page as PageId} />
      ) : page === 'about' ? (
        <AboutPage darkMode={prefs.darkMode} onBack={handleBack} />
      ) : (
        <>
          <Dashboard onNavigate={handleNavigate} darkMode={prefs.darkMode} onToggleDark={toggleDarkMode} />
          {shouldShowFloatingNavbar && <FloatingNavbar active={page} onNavigate={handleNavigate} darkMode={prefs.darkMode} />}
        </>
      )}
    </>
  );
}

import React, { useState, useEffect, useMemo } from 'react';
import { db } from './firebase';
import { getAuth, onAuthStateChanged, type User } from "firebase/auth";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import type { Student, AttendanceRecord, TabKey } from './types';
import IosInstallPrompt from './components/IosInstallPrompt';
import { APP_VERSION, APP_NAME } from './constants';

// Modüler İçe Aktarmalar
import BottomNav from './components/BottomNav';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AttendancePage from './pages/Attendance';
import Students from './pages/Students';
import Records from './pages/Records';
import Settings from './pages/Settings';
import Toast from './components/Toast'; // Toast Eklendi
import { useConfirm } from './hooks/useConfirm';

const auth = getAuth();

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');

  // GLOBAL VERİLER
  const [students, setStudents] = useState<Student[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentLoading, setStudentLoading] = useState(true);

  // TOAST STATE (BİLDİRİMLER İÇİN)
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error', action?: { label: string, onClick: () => void } } | null>(null);
  const showToast = (message: string, type: 'success' | 'error', action?: { label: string, onClick: () => void }) => {
    setToast({ message, type, action });
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsubRecords = onSnapshot(query(collection(db, "attendance"), orderBy("date", "desc")), (s) => {
      const all = s.docs.map(d => ({ id: d.id, ...d.data() })) as AttendanceRecord[];
      setRecords(all.filter(r => !r.isDeleted));
      setLoading(false);
    }, (error) => {
      console.error(error);
      showToast("Yoklama kayıtları yüklenemedi. Bağlantınızı kontrol edin.", "error");
      setLoading(false);
    });
    const unsubStudents = onSnapshot(query(collection(db, "students"), orderBy("name", "asc")), (s) => {
      const all = s.docs.map(d => ({ id: d.id, ...d.data() })) as Student[];
      setStudents(all.filter(st => !st.isDeleted));
      setStudentLoading(false);
    }, (error) => {
      console.error(error);
      showToast("Talebe listesi yüklenemedi. Bağlantınızı kontrol edin.", "error");
      setStudentLoading(false);
    });
    return () => { unsubRecords(); unsubStudents(); };
  }, [user]);

  // STATS HESAPLAMA (GÜNCELLENDİ)
  const stats = useMemo(() => {
    const activeStudentCount = students.filter(s => s.isActive !== false).length;

    // Bugünkü son yoklamanın devamsız/geç kalanlarını bulma
    const todayDateStr = new Date().toLocaleDateString('tr-TR');

    // Tarihi bugün olan ilk kaydı bul (firebase "date" alanına göre desc sıralı olduğu için son girilen gün bu. Aynı günde birden fazla yoklama varsa, listeye ilk düşen seans baz alınır)
    const firstTodayRecord = records.find(r => r.date && new Date(r.date.seconds * 1000).toLocaleDateString('tr-TR') === todayDateStr);

    let latestSessionInfo: { type: string, subType: string } | null = null;
    let latestAbsentees: { name: string, status: string }[] = [];

    if (firstTodayRecord) {
      latestSessionInfo = { type: firstTodayRecord.type, subType: firstTodayRecord.subType };
      latestAbsentees = records
        .filter(r =>
          r.date && new Date(r.date.seconds * 1000).toLocaleDateString('tr-TR') === todayDateStr &&
          r.type === latestSessionInfo?.type &&
          r.subType === latestSessionInfo?.subType &&
          (r.status === 'YOK' || r.status === 'GEC' || r.status === 'IZINLI')
        )
        .map(r => ({ name: r.studentName, status: r.status }))
        .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
    }

    return {
      totalStudents: students.length,
      activeStudentCount,
      latestSessionInfo,
      latestAbsentees
    };
  }, [records, students]);

  const { confirm, ConfirmDialog } = useConfirm();
  const handleRefreshApp = async () => {
    const ok = await confirm({ message: "Yenilensin mi?", confirmLabel: 'Yenile', danger: false });
    if (ok) window.location.reload();
  };

  if (authLoading) return <div className="min-h-screen bg-dark-950 flex items-center justify-center text-primary-500"><i className="fa-solid fa-circle-notch fa-spin text-4xl"></i></div>;
  if (!user) return <Login />;

  return (
    <div className="w-screen h-[100dvh] bg-dark-950 md:h-screen md:flex md:items-center md:justify-center">
      <div className="w-full h-full md:max-w-md md:h-[calc(100vh-4rem)] bg-dark-950 flex flex-col font-sans text-primary-50 overflow-hidden relative md:rounded-[2.5rem] md:border md:border-primary-900/30 md:shadow-2xl">
        {/* TOAST GÖSTERİMİ */}
        {toast && <Toast message={toast.message} type={toast.type} action={toast.action} onClose={() => setToast(null)} />}
        {ConfirmDialog}
        {/* iOS YÜKLEME UYARISI (YENİ) 👇 */}
        <IosInstallPrompt />

        {/* HEADER */}
        <div className="flex-none bg-dark-900 pt-12 pb-6 px-6 rounded-b-[2.5rem] shadow-xl border-b border-primary-900/20 z-30 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img src="/logo.png" alt="Logo" className="h-14 w-14 object-contain drop-shadow-[0_0_10px_rgba(212,175,55,0.3)]" />
            <div>
              <h1 className="text-2xl font-extrabold text-primary-400 tracking-tight">{APP_NAME} <span className="text-xs text-white opacity-50 font-normal">({APP_VERSION})</span></h1>
              <p className="text-[10px] text-primary-300/60 font-bold tracking-[0.2em] uppercase mt-1">Yönetici Paneli</p>
            </div>
          </div>
          <button onClick={handleRefreshApp} aria-label="Uygulamayı yenile" className="w-10 h-10 rounded-xl bg-dark-800 text-primary-400 flex items-center justify-center hover:bg-primary-500 hover:text-dark-950 transition-all shadow-lg shadow-black/20 active:scale-95"><i className="fa-solid fa-rotate-right text-lg"></i></button>
        </div>

        {/* İÇERİK */}
        <div className="flex-1 overflow-y-auto w-full custom-scrollbar">
          {activeTab === 'dashboard' && <Dashboard stats={stats} studentLoading={studentLoading} />}
          {activeTab === 'attendance' && <AttendancePage students={students} records={records} setActiveTab={setActiveTab} showToast={showToast} />}
          {activeTab === 'students' && <Students students={students} loading={studentLoading} showToast={showToast} />}
          {activeTab === 'records' && <Records records={records} loading={loading} showToast={showToast} />}
          {activeTab === 'settings' && <Settings userEmail={user?.email || ''} records={records} showToast={showToast} />}
        </div>

        <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>
    </div>
  );
};

export default App;
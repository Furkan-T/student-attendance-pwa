import React, { useState } from 'react';
import { getAuth, signOut } from "firebase/auth";
import type { AttendanceRecord, ShowToastFn } from '../types';
import { APP_VERSION } from '../constants';
import { useConfirm } from '../hooks/useConfirm';

interface SettingsProps {
  userEmail: string | undefined;
  records: AttendanceRecord[];
  showToast: ShowToastFn;
}

const Settings: React.FC<SettingsProps> = ({ userEmail, records, showToast }) => {
  const [showAbout, setShowAbout] = useState(false);
  const auth = getAuth();
  const { confirm, ConfirmDialog } = useConfirm();

  const handleLogout = async () => {
    const ok = await confirm({ message: "Çıkış yapmak istiyor musunuz?", confirmLabel: 'Çıkış Yap', danger: false });
    if (ok) await signOut(auth);
  };

  const handleExportExcel = () => {
    if (records.length === 0) {
      showToast("İndirilecek kayıt bulunamadı.", "error");
      return;
    }

    // Kayıtları sırala: Tarih (yeni->eski), Tür, Alt Tür, İsim
    const sortedRecords = [...records].sort((a, b) => {
      const dateA = new Date((a.date?.seconds || 0) * 1000);
      const dateB = new Date((b.date?.seconds || 0) * 1000);
      dateA.setHours(0, 0, 0, 0);
      dateB.setHours(0, 0, 0, 0);

      if (dateB.getTime() !== dateA.getTime()) return dateB.getTime() - dateA.getTime();
      if (a.type !== b.type) return a.type.localeCompare(b.type);
      if (a.subType !== b.subType) return a.subType.localeCompare(b.subType);
      return a.studentName.localeCompare(b.studentName, 'tr');
    });

    // Başlık bilgisi
    // Başlık bilgisi
    let csvContent = "IRFANIYE TAKIP - YOKLAMA RAPORU\n";
    csvContent += `"Rapor Tarihi";"${new Date().toLocaleDateString('tr-TR')}"\n`;
    csvContent += `"Toplam Kayit";"${records.length}"\n`;
    csvContent += "\n";

    // Tablo başlıkları (noktalı virgül ayraç - Excel Türkçe için daha uyumlu)
    csvContent += '"TARIH";"GUN";"TUR";"VAKIT";"TALEBE ADI";"DURUM"\n';

    sortedRecords.forEach(record => {
      if (!record.date) return;

      const d = new Date(record.date.seconds * 1000);
      const dateStr = d.toLocaleDateString('tr-TR');
      const dayName = d.toLocaleDateString('tr-TR', { weekday: 'long' });
      const typeName = record.type === 'ETUT' ? 'Etut' : record.type === 'NAMAZ' ? 'Namaz' : 'Okul';
      const subTypeName = record.subType.replace(/\s*\([^)]*\)/g, '').trim();
      const studentName = record.studentName.replace(/"/g, '""'); // Tırnak karakterlerini escape et

      csvContent += `"${dateStr}";"${dayName}";"${typeName}";"${subTypeName}";"${studentName}";"${record.status}"\n`;
    });

    // Ozet
    csvContent += "\n";
    csvContent += '"OZET"\n';
    const varCount = records.filter(r => r.status === 'VAR').length;
    const yokCount = records.filter(r => r.status === 'YOK').length;
    const gecCount = records.filter(r => r.status === 'GEC').length;
    const izinliCount = records.filter(r => r.status === 'IZINLI').length;
    csvContent += `"VAR Sayisi";"${varCount}"\n`;
    csvContent += `"YOK Sayisi";"${yokCount}"\n`;
    csvContent += `"GEC Sayisi";"${gecCount}"\n`;
    csvContent += `"IZINLI Sayisi";"${izinliCount}"\n`;

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `Irfaniye_Rapor_${new Date().toLocaleDateString('tr-TR').replace(/\./g, '-')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast("Excel raporu indirildi!", "success");
  };

  return (
    <div className="space-y-6 animate-fade-in w-full px-4 pt-6">
      <div className="bg-dark-900/50 p-6 rounded-3xl border border-primary-900/20 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-400 text-2xl border border-primary-500/30"><i className="fa-solid fa-user-tie"></i></div>
        <div><div className="text-xs text-primary-300/50 uppercase font-bold tracking-wider">Aktif Hesap</div><div className="text-white font-bold text-lg break-all">{userEmail}</div></div>
      </div>
      <div className="space-y-2">
        <button onClick={handleExportExcel} className="w-full bg-dark-900/30 p-5 rounded-2xl border border-dark-800 flex items-center justify-between group hover:bg-dark-800 transition-colors active:scale-95"><div className="flex items-center gap-3"><i className="fa-solid fa-file-excel text-emerald-500"></i><span className="text-gray-300 font-bold">Verileri Yedekle (Excel/CSV)</span></div></button>
        <button onClick={() => setShowAbout(true)} className="w-full bg-dark-900/30 p-5 rounded-2xl border border-dark-800 flex items-center justify-between group hover:bg-dark-800 transition-colors active:scale-95"><div className="flex items-center gap-3"><i className="fa-solid fa-circle-info text-blue-500"></i><span className="text-gray-300 font-bold">Uygulama Hakkında</span></div></button>
      </div>
      <button onClick={handleLogout} className="w-full bg-rose-500/10 border border-rose-500/30 p-5 rounded-2xl flex items-center justify-center gap-3 text-rose-500 font-bold hover:bg-rose-500 hover:text-white transition-all mt-8"><i className="fa-solid fa-right-from-bracket"></i>Güvenli Çıkış Yap</button>
      <div className="text-center text-xs text-gray-600 mt-4">{APP_VERSION}</div>

      {showAbout && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-6">
          <div className="bg-dark-900 w-full md:max-w-sm rounded-3xl p-6 border border-primary-900/30 shadow-2xl relative text-center">
            <button onClick={() => setShowAbout(false)} aria-label="Kapat" className="absolute top-4 right-4 text-gray-500 hover:text-white"><i className="fa-solid fa-xmark text-xl"></i></button>
            <img src="/logo.png" className="w-20 h-20 mx-auto mb-4 object-contain" />
            <h2 className="text-xl font-extrabold text-primary-400">İrfaniye Takip</h2>
            <p className="text-sm text-gray-400 mt-2">Yönetici Paneli</p>
            <p className="text-xs text-gray-500 mt-4">Bu uygulama, İrfaniye Erkek Öğrenci Yurdu için özel olarak geliştirilmiş bir yönetici panelidir. Öğrenci yoklamalarını ve etkinlik takibini kolaylaştırmak amacıyla tasarlanmıştır.</p>
            <p className="text-xs text-gray-500 mt-2">Geliştirici: Furkan Tekiroğlu</p>
            <button onClick={() => setShowAbout(false)} className="w-full py-3 rounded-xl bg-primary-500 text-dark-950 font-bold mt-6">Tamam</button>
          </div>
        </div>
      )}
      {ConfirmDialog}
      <div className="h-24 w-full"></div>
    </div>
  );
};
export default Settings;
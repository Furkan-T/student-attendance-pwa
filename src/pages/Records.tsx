import React, { useState, useMemo } from 'react';
import { db } from '../firebase';
import { updateDoc, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import type { AttendanceRecord, AttendanceType, ShowToastFn } from '../types';
import { NAMAZ_TIMES, ETUT_SESSIONS } from '../constants';
import { getLocalDateISO } from '../utils/validation';
import { useConfirm } from '../hooks/useConfirm';

interface RecordsProps {
  records: AttendanceRecord[];
  loading: boolean;
  showToast: ShowToastFn;
}

const Records: React.FC<RecordsProps> = ({ records, loading, showToast }) => {

  // Eski kayıtlardaki farklı formatları normalize et
  const normalizeSubType = (subType: string): string => {
    // Önce boşlukları temizle
    let normalized = subType.trim();
    // Eğer parantez içinde saat bilgisi varsa onu kaldır (örn: "Etüt 1 (17.00-17.45)" -> "Etüt 1")
    normalized = normalized.replace(/\s*\([^)]*\)\s*/g, '').trim();
    return normalized;
  };

  const [historyDate, setHistoryDate] = useState<string>(getLocalDateISO());
  const [historyType, setHistoryType] = useState<AttendanceType>('ETUT');

  // VARSAYILAN OLARAK "HEPSI" SEÇİLİ GELSİN Kİ GİZLENEN KAYIT OLMASIN
  const [historySubType, setHistorySubType] = useState<string>('HEPSI');
  const [isDeleting, setIsDeleting] = useState(false);
  const { confirm, ConfirmDialog } = useConfirm();

  const handleTypeChange = (newType: AttendanceType) => {
    setHistoryType(newType);
    setHistorySubType('HEPSI'); // Tip değişince filtreyi sıfırla, hepsini göster
  };

  const filteredHistoryRecords = useMemo(() => {
    return records.filter(record => {
      if (!record.date) return false;

      // Tip kontrolü - kesinlikle eşleşmeli (strict equality)
      if (record.type !== historyType) return false;

      const recordDateObj = new Date(record.date.seconds * 1000);
      const rYear = recordDateObj.getFullYear();
      const rMonth = String(recordDateObj.getMonth() + 1).padStart(2, '0');
      const rDay = String(recordDateObj.getDate()).padStart(2, '0');
      const rDateLocal = `${rYear}-${rMonth}-${rDay}`;

      const isDateMatch = rDateLocal === historyDate;
      if (!isDateMatch) return false;

      // Alt tip kontrolü
      // HEPSI seçiliyse sadece tip ve tarih kontrolü yeterli
      if (historySubType === 'HEPSI') {
        return true;
      }

      // Alt tip eşleşmesi - normalize ederek karşılaştır
      const normalizedRecordSubType = normalizeSubType(record.subType);
      const normalizedHistorySubType = normalizeSubType(historySubType);

      return normalizedRecordSubType === normalizedHistorySubType;
    });
  }, [records, historyDate, historyType, historySubType]);

  const restoreRecords = async (ids: string[]) => {
    try {
      const batch = writeBatch(db);
      ids.forEach(id => batch.update(doc(db, "attendance", id), { isDeleted: false, deletedAt: null }));
      await batch.commit();
      showToast("Kayıt geri alındı.", "success");
    } catch (error) {
      console.error(error);
      showToast("Geri alma başarısız.", "error");
    }
  };

  const handleDeleteRecord = async (id: string) => {
    const ok = await confirm({ message: "Bu kaydı silmek istediğinize emin misiniz?", confirmLabel: 'Sil' });
    if (ok) {
      try {
        await updateDoc(doc(db, "attendance", id), { isDeleted: true, deletedAt: serverTimestamp() });
        showToast("Silindi.", "success", { label: "Geri Al", onClick: () => restoreRecords([id]) });
      } catch (error) {
        console.error(error);
        showToast("Hata.", "error");
      }
    }
  };

  const handleBulkDelete = async () => {
    if (filteredHistoryRecords.length === 0) {
      showToast("Silinecek kayıt yok.", "error");
      return;
    }

    const subTypeText = historySubType === 'HEPSI' ? 'tüm kayıtları' : normalizeSubType(historySubType);
    const confirmMessage = `${historyDate} tarihindeki ${historyType} (${subTypeText}) için ${filteredHistoryRecords.length} kayıt silinecek. Emin misiniz?`;

    const ok = await confirm({ message: confirmMessage, confirmLabel: 'Tümünü Sil' });
    if (!ok) return;

    setIsDeleting(true);
    try {
      const ids = filteredHistoryRecords.map(record => record.id);
      const batch = writeBatch(db);
      ids.forEach(id => batch.update(doc(db, "attendance", id), { isDeleted: true, deletedAt: serverTimestamp() }));
      await batch.commit();
      showToast(`${ids.length} kayıt silindi.`, "success", { label: "Geri Al", onClick: () => restoreRecords(ids) });
    } catch (error) {
      console.error(error);
      showToast("Toplu silme hatası.", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in w-full">
      <div className="pt-6 px-4 pb-4">
        {/* TARİH SEÇİMİ */}
        <div className="mb-2 flex items-center bg-dark-900/50 border border-primary-900/30 rounded-xl overflow-hidden w-full">
          <div className="px-3 text-primary-500 flex-shrink-0"><i className="fa-solid fa-filter text-xs"></i></div>
          <input
            type="date"
            value={historyDate}
            onChange={(e) => setHistoryDate(e.target.value)}
            className="flex-1 bg-transparent text-white font-bold py-2 pr-4 outline-none text-sm [color-scheme:dark] min-w-0"
          />
        </div>

        {/* TÜR SEÇİMİ */}
        <div className="flex bg-dark-900/80 p-1 rounded-xl mb-2">
          {(['ETUT', 'NAMAZ', 'OKUL'] as const).map(type => (
            <button key={type} onClick={() => handleTypeChange(type)} className={`flex-1 py-1.5 text-[9px] font-extrabold rounded-lg transition-all ${historyType === type ? 'bg-primary-500 text-dark-950 shadow-md' : 'text-gray-500 hover:text-gray-300'}`}>{type}</button>
          ))}
        </div>

        {/* ALT TÜR SEÇİMİ (VARSAYILAN: TÜMÜNÜ GÖSTER) */}
        <select value={historySubType} onChange={(e) => setHistorySubType(e.target.value)} className="w-full p-2 bg-dark-900 border border-dark-700 rounded-xl text-primary-100 text-xs outline-none font-medium mb-2">
          <option value="HEPSI">TÜMÜNÜ GÖSTER</option>
          {historyType === 'ETUT' && ETUT_SESSIONS.map(s => <option key={s} value={s}>{s}</option>)}
          {historyType === 'NAMAZ' && NAMAZ_TIMES.map(s => <option key={s} value={s}>{s}</option>)}
          {historyType === 'OKUL' && <option value="Günlük Yoklama">Okul Dönüşü / Günlük</option>}
        </select>

        {/* TOPLU SİLME BUTONU */}
        {filteredHistoryRecords.length > 0 && (
          <button
            onClick={handleBulkDelete}
            disabled={isDeleting}
            className="w-full py-2.5 px-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-500 font-bold text-xs hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDeleting ? (
              <><i className="fa-solid fa-circle-notch fa-spin"></i> Siliniyor...</>
            ) : (
              <><i className="fa-solid fa-trash-can"></i> Tümünü Sil ({filteredHistoryRecords.length})</>
            )}
          </button>
        )}
      </div>

      <div className="space-y-2 px-4">
        {loading ? <p className="text-center text-gray-500 py-10">Yükleniyor...</p> :
          filteredHistoryRecords.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-50">
              <div className="w-20 h-20 bg-dark-800 rounded-full flex items-center justify-center mb-4 border border-dark-700">
                <i className="fa-solid fa-filter text-3xl text-gray-500"></i>
              </div>
              <h3 className="font-bold text-gray-400 text-lg">Kayıt Yok</h3>
              <p className="text-xs text-gray-600 mt-1">Bu tarihte kayıt bulunamadı.</p>
            </div>
          ) : (
            filteredHistoryRecords.map(record => (
              <div key={record.id} className="p-3 bg-dark-900/50 rounded-xl border border-dark-800 flex justify-between items-center w-full group">
                <div className="flex items-center gap-3">
                  <div className={`w-1 h-8 rounded-full ${record.status === 'VAR' ? 'bg-emerald-500' : record.status === 'GEC' ? 'bg-amber-500' : record.status === 'IZINLI' ? 'bg-blue-500' : 'bg-rose-500'}`}></div>
                  <div>
                    <div className="font-bold text-sm text-primary-50">{record.studentName}</div>
                    <div className="text-[10px] text-gray-500 mt-0.5">{normalizeSubType(record.subType)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-[9px] font-extrabold px-2 py-1 rounded-md border ${record.status === 'VAR' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : record.status === 'GEC' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : record.status === 'IZINLI' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'}`}>{record.status === 'IZINLI' ? 'IZIN' : record.status}</span>
                  <button onClick={() => handleDeleteRecord(record.id)} aria-label={`${record.studentName} kaydını sil`} className="w-8 h-8 flex items-center justify-center rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all border border-rose-500/10">
                    <i className="fa-solid fa-trash-can text-xs"></i>
                  </button>
                </div>
              </div>
            ))
          )}
      </div>
      {ConfirmDialog}
      <div className="h-32 w-full"></div>
    </div>
  );
};
export default Records;
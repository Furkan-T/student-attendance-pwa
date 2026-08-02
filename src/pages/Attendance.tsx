import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../firebase';
import { collection, doc, Timestamp, query, where, getDocs, writeBatch } from "firebase/firestore";
import type { Student, AttendanceType, AttendanceRecord, TabKey, ShowToastFn } from '../types';
import { NAMAZ_TIMES, ETUT_SESSIONS } from '../constants';
import { isFutureDate, getLocalDateISO } from '../utils/validation';
import { useConfirm } from '../hooks/useConfirm';

interface AttendancePageProps {
  students: Student[];
  records: AttendanceRecord[];
  setActiveTab: (tab: TabKey) => void;
  showToast: ShowToastFn;
}

const AttendancePage: React.FC<AttendancePageProps> = ({ students, records, setActiveTab, showToast }) => {
  const [selectedType, setSelectedType] = useState<AttendanceType>('ETUT');
  // BAŞLANGIÇ DEĞERİNİ DOĞRUDAN LİSTEDEN ALIYORUZ (HATA PAYINI SIFIRLAR)
  const [selectedSubType, setSelectedSubType] = useState<string>(ETUT_SESSIONS[0]);

  const [selectedDate, setSelectedDate] = useState<string>(getLocalDateISO());
  const [currentAttendance, setCurrentAttendance] = useState<Record<string, 'VAR' | 'YOK' | 'GEC' | 'IZINLI'>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [skipAutoFill, setSkipAutoFill] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState<string>('HEPSI');
  const { confirm, ConfirmDialog } = useConfirm();

  // Benzersiz okul listesi (büyük/küçük harf hassasiyeti yok, sadece aktif öğrenciler)
  const uniqueSchools = useMemo(() => {
    const schoolsMap = new Map<string, string>(); // lowercase -> original
    const activeStudents = students.filter(s => s.isActive !== false);
    activeStudents.forEach(s => {
      if (s.school && s.school.trim()) {
        const schoolLower = s.school.trim().toLocaleLowerCase('tr');
        if (!schoolsMap.has(schoolLower)) {
          schoolsMap.set(schoolLower, s.school.trim());
        }
      }
    });
    return Array.from(schoolsMap.values()).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [students]);

  // Filtrelenmiş öğrenci listesi (sadece aktif olanlar, OKUL modunda okula, ETUT modunda etüt grubuna göre filtrele)
  const filteredStudents = useMemo(() => {
    const activeStudents = students.filter(s => s.isActive !== false);
    if (selectedType === 'ETUT') {
      // Etüt grubuna atanmış öğrenciler: sadece o grubun göster.
      // Grubu atanmamış öğrenciler (etut boş/undefined): tüm etütlerde göster (geriye dönük uyumluluk)
      return activeStudents.filter(s => !s.etut || s.etut === selectedSubType);
    }
    if (selectedType !== 'OKUL' || selectedSchool === 'HEPSI') {
      return activeStudents;
    }
    const selectedSchoolLower = selectedSchool.toLocaleLowerCase('tr');
    return activeStudents.filter(s => s.school?.trim().toLocaleLowerCase('tr') === selectedSchoolLower);
  }, [students, selectedType, selectedSubType, selectedSchool]);

  // 1. TÜR DEĞİŞİNCE ALT TÜRÜ GÜNCELLE
  useEffect(() => {
    if (selectedType === 'ETUT') setSelectedSubType(ETUT_SESSIONS[0]);
    else if (selectedType === 'NAMAZ') setSelectedSubType(NAMAZ_TIMES[0]);
    else if (selectedType === 'OKUL') setSelectedSubType('Günlük Yoklama');
  }, [selectedType]);

  // 2. OTOMATİK DOLDURMA (ESKİ KAYITLARI ÇEKME)
  useEffect(() => {
    // Kaydetme sırasında auto-fill'i atla
    if (skipAutoFill) {
      setSkipAutoFill(false);
      return;
    }

    // Seçilen tarihteki, seçilen türdeki kayıtları bul
    const matchingRecords = records.filter(r => {
      if (!r.date) return false;

      // Tarih formatını eşle
      const rDateObj = new Date(r.date.seconds * 1000);
      const rYear = rDateObj.getFullYear();
      const rMonth = String(rDateObj.getMonth() + 1).padStart(2, '0');
      const rDay = String(rDateObj.getDate()).padStart(2, '0');
      const rDateStr = `${rYear}-${rMonth}-${rDay}`;

      // Tip ve Alt Tip Kontrolü
      const dateMatch = rDateStr === selectedDate;
      const typeMatch = r.type === selectedType;

      // Alt tip kontrolü (Esnek eşleşme: Eğer veritabanındaki kayıt "Etüt 1" içeriyorsa kabul et)
      // Bu sayede eski kayıtlar ile yeni sistem uyumlu çalışır.
      const subTypeMatch = r.subType === selectedSubType || r.subType.includes(selectedSubType) || selectedSubType.includes(r.subType);

      return dateMatch && typeMatch && subTypeMatch;
    });

    if (matchingRecords.length > 0) {
      const loadedAttendance: Record<string, 'VAR' | 'YOK' | 'GEC' | 'IZINLI'> = {};
      matchingRecords.forEach(r => { loadedAttendance[r.studentId] = r.status; });
      setCurrentAttendance(loadedAttendance);
    } else {
      setCurrentAttendance({}); // Kayıt yoksa boşalt
    }
  }, [selectedDate, selectedType, selectedSubType, records, skipAutoFill, selectedSchool]);

  const markAllPresent = async () => {
    if (Object.keys(currentAttendance).length > 0) {
      const ok = await confirm({ message: "Mevcut seçimlerin üzerine yazılacak, emin misin?", confirmLabel: 'Evet, Üzerine Yaz', danger: false });
      if (!ok) return;
    }
    const newAttendance: Record<string, 'VAR'> = {};
    filteredStudents.forEach(s => { newAttendance[s.id] = 'VAR'; });
    setCurrentAttendance(newAttendance);
    showToast("Listelenen tüm aktif talebeler VAR seçildi.", "success");
  };

  const submitAttendance = async () => {
    if (Object.keys(currentAttendance).length === 0) {
      showToast("Lütfen seçim yapın!", "error"); return;
    }

    if (isFutureDate(selectedDate)) {
      const ok = await confirm({ message: "İlerideki bir tarihe yoklama almak üzeresiniz. Devam etmek istiyor musunuz?", confirmLabel: 'Devam Et', danger: false });
      if (!ok) return;
    }

    const recordDate = new Date(`${selectedDate}T12:00:00`);
    const recordTimestamp = Timestamp.fromDate(recordDate);
    setSkipAutoFill(true);
    setIsSubmitting(true);

    try {
      // Bu tarih/tür/vakit için mevcut kayıtları TEK sorguda çek (öğrenci başına ayrı okuma yapmak yerine)
      const existingQuery = query(
        collection(db, "attendance"),
        where("date", "==", recordTimestamp),
        where("type", "==", selectedType),
        where("subType", "==", selectedSubType)
      );
      const snapshot = await getDocs(existingQuery);
      const existingDocIdByStudent = new Map<string, string>();
      snapshot.docs.forEach(d => {
        const data = d.data() as AttendanceRecord;
        if (!data.isDeleted) existingDocIdByStudent.set(data.studentId, d.id);
      });

      // Tüm yazmaları tek bir atomik batch'te birleştir
      const batch = writeBatch(db);
      Object.entries(currentAttendance).forEach(([studentId, status]) => {
        const student = students.find(s => s.id === studentId);
        if (!student) return;

        const existingDocId = existingDocIdByStudent.get(studentId);
        if (existingDocId) {
          batch.update(doc(db, "attendance", existingDocId), { status });
        } else {
          const newDocRef = doc(collection(db, "attendance"));
          batch.set(newDocRef, {
            studentId,
            studentName: student.name,
            type: selectedType,
            subType: selectedSubType,
            status,
            date: recordTimestamp,
          });
        }
      });

      await batch.commit();
      showToast("Yoklama kaydedildi!", "success");
      setActiveTab('records');

    } catch (error) {
      console.error(error);
      showToast("Hata oluştu.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col animate-fade-in w-full h-full">
      <div className="pt-6 px-3 pb-4">
        <div className="mb-3 flex items-center bg-dark-900/50 border border-primary-900/30 rounded-xl overflow-hidden w-full">
          <div className="px-4 text-primary-500 flex-shrink-0"><i className="fa-solid fa-calendar-days"></i></div>
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="flex-1 bg-transparent text-white font-bold py-3 pr-4 outline-none [color-scheme:dark] min-w-0" />
        </div>

        <button onClick={markAllPresent} className="w-full py-3 mb-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-emerald-500 hover:text-white transition-all">
          <i className="fa-solid fa-check-double"></i> Tümünü Geldi İşaretle
        </button>

        <div className="flex bg-dark-900/80 p-1 rounded-xl mb-3 gap-2">
          {(['ETUT', 'NAMAZ', 'OKUL'] as const).map(type => (
            <button key={type} onClick={() => { setSelectedType(type); }} className={`flex-1 py-2.5 text-[10px] font-extrabold rounded-lg transition-all ${selectedType === type ? 'bg-primary-500 text-dark-950 shadow-md' : 'text-gray-500 hover:text-gray-300 bg-dark-800/50 hover:bg-dark-800'}`}>{type}</button>
          ))}
        </div>

        <select value={selectedSubType} onChange={(e) => setSelectedSubType(e.target.value)} className="w-full p-3 bg-dark-900 border border-dark-700 rounded-xl text-primary-100 text-sm outline-none font-medium">
          {selectedType === 'ETUT' && ETUT_SESSIONS.map(s => <option key={s} value={s}>{s}</option>)}
          {selectedType === 'NAMAZ' && NAMAZ_TIMES.map(s => <option key={s} value={s}>{s}</option>)}
          {selectedType === 'OKUL' && <option value="Günlük Yoklama">Okul Dönüşü / Günlük</option>}
        </select>

        {/* OKUL SEÇİMİ - Sadece OKUL modunda göster */}
        {selectedType === 'OKUL' && uniqueSchools.length > 0 && (
          <select
            value={selectedSchool}
            onChange={(e) => setSelectedSchool(e.target.value)}
            className="w-full p-3 mt-2 bg-dark-800 border border-amber-500/30 rounded-xl text-amber-400 text-sm outline-none font-medium"
          >
            <option value="HEPSI">Tüm Okullar ({students.filter(s => s.isActive !== false).length} öğrenci)</option>
            {uniqueSchools.map(school => {
              const schoolLower = school.toLocaleLowerCase('tr');
              const count = students.filter(s => s.isActive !== false && s.school?.trim().toLocaleLowerCase('tr') === schoolLower).length;
              return (
                <option key={school} value={school}>
                  {school} ({count} öğrenci)
                </option>
              );
            })}
          </select>
        )}
      </div>

      <div className="space-y-2 w-full px-3">
        {filteredStudents.length === 0 ? (
          <div className="text-center py-10 text-gray-500">
            <i className="fa-solid fa-school text-3xl mb-2"></i>
            <p>Bu okulda kayıtlı öğrenci yok</p>
          </div>
        ) : filteredStudents.map(student => (
          <div key={student.id} className="bg-dark-900/50 p-3 rounded-xl border border-dark-800 flex items-center justify-between gap-3 w-full">
            <div className="flex-1 min-w-0">
              <span className="font-bold text-sm text-primary-50 block truncate">{student.name}</span>
              <span className="text-[10px] text-gray-500 truncate">{student.grade}</span>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button onClick={() => setCurrentAttendance(prev => ({ ...prev, [student.id]: 'VAR' }))} className={`w-12 py-2 rounded-lg text-[9px] font-extrabold transition-all flex flex-col items-center justify-center gap-0.5 ${currentAttendance[student.id] === 'VAR' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20 ring-1 ring-emerald-500' : 'bg-dark-800 text-gray-500 border border-dark-700'}`}><i className="fa-solid fa-check text-xs"></i> VAR</button>
              <button onClick={() => setCurrentAttendance(prev => ({ ...prev, [student.id]: 'GEC' }))} className={`w-12 py-2 rounded-lg text-[9px] font-extrabold transition-all flex flex-col items-center justify-center gap-0.5 ${currentAttendance[student.id] === 'GEC' ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/20 ring-1 ring-amber-500' : 'bg-dark-800 text-gray-500 border border-dark-700'}`}><i className="fa-regular fa-clock text-xs"></i> GEC</button>
              <button onClick={() => setCurrentAttendance(prev => ({ ...prev, [student.id]: 'YOK' }))} className={`w-12 py-2 rounded-lg text-[9px] font-extrabold transition-all flex flex-col items-center justify-center gap-0.5 ${currentAttendance[student.id] === 'YOK' ? 'bg-rose-600 text-white shadow-lg shadow-rose-900/20 ring-1 ring-rose-500' : 'bg-dark-800 text-gray-500 border border-dark-700'}`}><i className="fa-solid fa-xmark text-xs"></i> YOK</button>
              <button onClick={() => setCurrentAttendance(prev => ({ ...prev, [student.id]: 'IZINLI' }))} className={`w-12 py-2 rounded-lg text-[9px] font-extrabold transition-all flex flex-col items-center justify-center gap-0.5 ${currentAttendance[student.id] === 'IZINLI' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20 ring-1 ring-blue-500' : 'bg-dark-800 text-gray-500 border border-dark-700'}`}><i className="fa-solid fa-user-shield text-xs"></i> IZIN</button>
            </div>
          </div>
        ))}
      </div>

      {Object.keys(currentAttendance).length > 0 && (
        <div className="absolute bottom-28 left-0 right-0 px-4 z-40 w-full space-y-2">
          <div className="text-center text-xs text-primary-300 font-bold bg-dark-900/90 py-2 rounded-xl border border-primary-900/30">
            {Object.keys(currentAttendance).length} / {filteredStudents.length} öğrenci seçildi
          </div>
          <button
            onClick={submitAttendance}
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-primary-500 to-primary-400 text-dark-950 py-3 rounded-xl font-extrabold text-base shadow-2xl shadow-primary-900/50 transform active:scale-95 transition-all border border-primary-300/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting ? <><i className="fa-solid fa-circle-notch fa-spin"></i> KAYDEDİLİYOR...</> : `KAYDET (${Object.keys(currentAttendance).length})`}
          </button>
        </div>
      )}
      {ConfirmDialog}
      <div className="h-72 w-full flex-shrink-0"></div>
    </div>
  );
};
export default AttendancePage;
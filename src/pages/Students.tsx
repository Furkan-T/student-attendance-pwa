import React, { useState, useMemo, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, updateDoc, doc, serverTimestamp } from "firebase/firestore";
import type { Student, ShowToastFn } from '../types';
import { validateTCNo, validateAndFormatPhone, sanitizeInput, getWhatsAppURL } from '../utils/validation';
import { useConfirm } from '../hooks/useConfirm';

interface StudentsProps {
  students: Student[];
  loading: boolean;
  showToast: ShowToastFn;
}

const Students: React.FC<StudentsProps> = ({ students, loading, showToast }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [newStudent, setNewStudent] = useState<Partial<Student>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { confirm, ConfirmDialog } = useConfirm();

  const filteredStudents = useMemo(() => {
    const term = searchTerm.trim().toLocaleLowerCase('tr');
    if (!term) return students;
    return students.filter(student =>
      student.name.toLocaleLowerCase('tr').includes(term) ||
      student.school?.toLocaleLowerCase('tr').includes(term) ||
      student.parentName?.toLocaleLowerCase('tr').includes(term)
    );
  }, [students, searchTerm]);

  const openWhatsApp = (phone: string | undefined) => {
    if (!phone) { showToast("Telefon numarası kayıtlı değil.", "error"); return; }
    const url = getWhatsAppURL(phone);
    if (!url) { showToast("Geçersiz telefon numarası.", "error"); return; }
    window.open(url, '_blank');
  };

  const validateStudent = (student: Partial<Student>): boolean => {
    const errors: Record<string, string> = {};

    if (!student.name?.trim()) {
      errors.name = "İsim gereklidir";
    }

    if (student.tcNo) {
      const tcNo = student.tcNo.replace(/\s/g, '');
      if (!validateTCNo(tcNo)) {
        errors.tcNo = "Geçersiz TC Kimlik No";
      }
    }

    if (student.parentPhone) {
      if (!validateAndFormatPhone(student.parentPhone)) {
        errors.parentPhone = "Geçersiz telefon numarası (5XX XXX XX XX)";
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const checkDuplicateTC = async (tcNo: string, currentId?: string): Promise<boolean> => {
    if (!tcNo) return false;
    const cleaned = tcNo.replace(/\s/g, '');
    const existing = students.find(s => s.tcNo?.replace(/\s/g, '') === cleaned && s.id !== currentId);
    return !!existing;
  };

  const handleAdd = async () => {
    if (!validateStudent(newStudent)) return;

    if (newStudent.tcNo && await checkDuplicateTC(newStudent.tcNo)) {
      showToast("Bu TC No zaten kayıtlı!", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const sanitized = {
        name: sanitizeInput(newStudent.name || ''),
        school: sanitizeInput(newStudent.school || ''),
        grade: sanitizeInput(newStudent.grade || ''),
        schoolNumber: sanitizeInput(newStudent.schoolNumber || ''),
        tcNo: newStudent.tcNo?.replace(/\s/g, '') || '',
        parentName: sanitizeInput(newStudent.parentName || ''),
        parentPhone: validateAndFormatPhone(newStudent.parentPhone || '') || '',
        isActive: newStudent.isActive !== false,
        etut: newStudent.etut || '',
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, "students"), sanitized);
      setShowAddModal(false);
      setNewStudent({});
      setValidationErrors({});
      showToast("Talebe başarıyla eklendi!", "success");
    } catch {
      showToast("Ekleme başarısız.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingStudent) return;
    if (!validateStudent(editingStudent)) return;

    if (editingStudent.tcNo && await checkDuplicateTC(editingStudent.tcNo, editingStudent.id)) {
      showToast("Bu TC No başka bir öğrencide kayıtlı!", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const sanitized = {
        name: sanitizeInput(editingStudent.name || ''),
        school: sanitizeInput(editingStudent.school || ''),
        grade: sanitizeInput(editingStudent.grade || ''),
        schoolNumber: sanitizeInput(editingStudent.schoolNumber || ''),
        tcNo: editingStudent.tcNo?.replace(/\s/g, '') || '',
        parentName: sanitizeInput(editingStudent.parentName || ''),
        parentPhone: validateAndFormatPhone(editingStudent.parentPhone || '') || '',
        isActive: editingStudent.isActive !== false,
        etut: editingStudent.etut || ''
      };

      await updateDoc(doc(db, "students", editingStudent.id), sanitized);
      setEditingStudent(null);
      setValidationErrors({});
      showToast("Bilgiler güncellendi!", "success");
    } catch {
      showToast("Güncelleme başarısız.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const restoreStudent = async (id: string) => {
    try {
      await updateDoc(doc(db, "students", id), { isDeleted: false, deletedAt: null });
      showToast("Talebe geri alındı.", "success");
    } catch { showToast("Geri alma başarısız.", "error"); }
  };

  const handleDelete = async (id: string) => {
    const student = students.find(s => s.id === id);
    const studentName = student?.name || "Bu talebeyi";
    const ok = await confirm({ message: `${studentName}'ı silmek istediğinize emin misiniz?`, confirmLabel: 'Sil' });
    if (ok) {
      try {
        await updateDoc(doc(db, "students", id), { isDeleted: true, deletedAt: serverTimestamp() });
        showToast("Talebe silindi.", "success", { label: "Geri Al", onClick: () => restoreStudent(id) });
      } catch { showToast("Silme işlemi başarısız.", "error"); }
    }
  };

  // ESC tuşu ile modal kapatma
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showAddModal) setShowAddModal(false);
        if (editingStudent) setEditingStudent(null);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [showAddModal, editingStudent]);

  return (
    <div className="space-y-4 animate-fade-in w-full px-4 pt-6">
      <div className="flex gap-2">
        <div className="flex-1 bg-dark-900/50 p-3 rounded-2xl border border-primary-900/20 flex items-center gap-2">
          <i className="fa-solid fa-magnifying-glass text-gray-500"></i>
          <input type="text" placeholder="İsim, okul veya veli adı ara..." aria-label="Talebe ara" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="bg-transparent w-full text-white outline-none placeholder-gray-600 font-bold" />
        </div>
        <button onClick={() => setShowAddModal(true)} aria-label="Yeni talebe ekle" className="w-14 h-14 rounded-2xl bg-primary-500 text-dark-950 flex items-center justify-center shadow-lg shadow-primary-500/20 active:scale-95 transition-all"><i className="fa-solid fa-plus text-xl"></i></button>
      </div>

      <div className="space-y-3 w-full pb-40">
        {loading && <p className="text-center text-gray-500 py-4">Yükleniyor...</p>}
        {!loading && filteredStudents.length === 0 && <p className="text-center text-gray-500 py-4">Talebe bulunamadı.</p>}
        {filteredStudents.map((student, index) => (
          <div key={student.id} className="bg-dark-900/50 p-4 rounded-2xl border border-dark-800 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold border shadow-inner text-lg ${student.isActive === false ? 'bg-dark-900 border-dark-800 text-gray-600' : 'bg-dark-800 border-dark-700 text-primary-500'}`}>{index + 1}</div>
              <div>
                <div className="font-bold text-white text-lg flex items-center gap-2">
                  <span className={student.isActive === false ? 'line-through text-gray-500' : ''}>{student.name}</span>
                  {student.isActive === false && <span className="text-[9px] bg-rose-500/10 text-rose-500 px-2 py-0.5 rounded border border-rose-500/20 uppercase tracking-widest font-extrabold">Pasif</span>}
                </div>
                <div className="text-xs text-primary-300/40 flex items-center gap-2">
                  <span>{student.school || '-'}</span>
                  {student.etut && <span className="text-primary-500 font-bold">{student.etut}</span>}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => openWhatsApp(student.parentPhone)} aria-label={`${student.name} velisine WhatsApp'tan yaz`} className="w-10 h-10 flex items-center justify-center rounded-xl text-green-500 bg-green-500/10 hover:bg-green-500 hover:text-white transition-all border border-green-500/10"><i className="fa-brands fa-whatsapp text-xl"></i></button>
              <button onClick={() => setEditingStudent(student)} aria-label={`${student.name} bilgilerini düzenle`} className="w-10 h-10 flex items-center justify-center rounded-xl text-amber-500 bg-amber-500/10 hover:bg-amber-500 hover:text-dark-950 transition-all border border-amber-500/10"><i className="fa-solid fa-pen text-lg"></i></button>
              <button onClick={() => handleDelete(student.id)} aria-label={`${student.name} kaydını sil`} className="w-10 h-10 flex items-center justify-center rounded-xl text-rose-500 bg-rose-500/10 hover:bg-rose-500 hover:text-white transition-all border border-rose-500/10"><i className="fa-solid fa-trash-can text-lg"></i></button>
            </div>
          </div>
        ))}
      </div>

      {/* EKLEME MODALI */}
      {showAddModal && (
        <div className="absolute inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-dark-900 w-full md:max-w-md rounded-t-[2rem] sm:rounded-3xl p-6 pb-10 sm:pb-6 border-t sm:border border-primary-900/30 shadow-2xl relative animate-slide-up">
            <h2 className="text-xl font-bold text-primary-50 mb-6">Yeni Talebe</h2>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <div>
                <input type="text" placeholder="Adı Soyadı *" className={`w-full p-4 bg-dark-800 rounded-2xl border ${validationErrors.name ? 'border-rose-500' : 'border-dark-700'} text-white placeholder-gray-500`} onChange={e => setNewStudent({ ...newStudent, name: e.target.value })} />
                {validationErrors.name && <p className="text-rose-500 text-xs mt-1 ml-2">{validationErrors.name}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input type="text" placeholder="TC Kimlik No" className={`w-full p-4 bg-dark-800 rounded-2xl border ${validationErrors.tcNo ? 'border-rose-500' : 'border-dark-700'} text-white placeholder-gray-500`} onChange={e => setNewStudent({ ...newStudent, tcNo: e.target.value })} />
                  {validationErrors.tcNo && <p className="text-rose-500 text-xs mt-1">{validationErrors.tcNo}</p>}
                </div>
                <input type="text" placeholder="Okul No" className="w-full p-4 bg-dark-800 rounded-2xl border border-dark-700 text-white placeholder-gray-500" onChange={e => setNewStudent({ ...newStudent, schoolNumber: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="text" placeholder="Sınıfı (Örn: 9/A)" className="w-full p-4 bg-dark-800 rounded-2xl border border-dark-700 text-white placeholder-gray-500" onChange={e => setNewStudent({ ...newStudent, grade: e.target.value })} />
                <input type="text" placeholder="Okulu" className="w-full p-4 bg-dark-800 rounded-2xl border border-dark-700 text-white placeholder-gray-500" onChange={e => setNewStudent({ ...newStudent, school: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="text" placeholder="Veli Adı Soyadı" className="w-full p-4 bg-dark-800 rounded-2xl border border-dark-700 text-white placeholder-gray-500" onChange={e => setNewStudent({ ...newStudent, parentName: e.target.value })} />
                <div>
                  <input type="tel" placeholder="Veli Tel (5XX)" className={`w-full p-4 bg-dark-800 rounded-2xl border ${validationErrors.parentPhone ? 'border-rose-500' : 'border-dark-700'} text-white placeholder-gray-500`} onChange={e => setNewStudent({ ...newStudent, parentPhone: e.target.value })} />
                  {validationErrors.parentPhone && <p className="text-rose-500 text-xs mt-1">{validationErrors.parentPhone}</p>}
                </div>
              </div>

              {/* ETÜT SEÇİMİ */}
              <div className="p-4 bg-dark-800 rounded-2xl border border-dark-700">
                <div className="text-xs font-bold text-gray-400 mb-3 uppercase tracking-wider">Etüt Grubu</div>
                <div className="grid grid-cols-5 gap-2">
                  {['Etüt 1', 'Etüt 2', 'Etüt 3', 'Etüt 4', 'Etüt 5'].map(e => (
                    <button key={e} type="button"
                      onClick={() => setNewStudent({ ...newStudent, etut: newStudent.etut === e ? '' : e })}
                      className={`py-2.5 rounded-xl text-xs font-extrabold transition-all border ${
                        newStudent.etut === e
                          ? 'bg-primary-500 text-dark-950 border-primary-400 shadow-md'
                          : 'bg-dark-900 text-gray-400 border-dark-700 hover:border-primary-700'
                      }`}
                    >{e}</button>
                  ))}
                </div>
                {!newStudent.etut && <p className="text-gray-600 text-xs mt-2">Seçilmezse tüm etütlerde görünür.</p>}
              </div>

              <div className="flex items-center gap-3 p-4 bg-dark-800 rounded-2xl border border-dark-700 cursor-pointer" onClick={() => setNewStudent({ ...newStudent, isActive: newStudent.isActive === false ? true : false })}>
                <div className={`w-6 h-6 rounded-md flex items-center justify-center border transition-all ${newStudent.isActive !== false ? 'bg-emerald-500 border-emerald-500 text-dark-950' : 'bg-transparent border-gray-600'}`}>
                  {newStudent.isActive !== false && <i className="fa-solid fa-check text-xs"></i>}
                </div>
                <div className="flex-1">
                  <div className="font-bold text-white text-sm">Aktif Öğrenci</div>
                  <div className="text-xs text-gray-500">Öğrenci yoklama listelerinde görünür.</div>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button onClick={() => { setShowAddModal(false); setValidationErrors({}); }} className="flex-1 py-4 rounded-2xl bg-dark-800 text-gray-400 font-bold" disabled={isSubmitting}>Vazgeç</button>
              <button onClick={handleAdd} className="flex-1 py-4 rounded-2xl bg-primary-500 text-dark-950 font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2" disabled={isSubmitting}>
                {isSubmitting ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Kaydediliyor...</> : 'Kaydet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DÜZENLEME MODALI (PLACEHOLDERLAR EKLENDİ) */}
      {editingStudent && (
        <div className="absolute inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-dark-900 w-full md:max-w-md rounded-t-[2rem] sm:rounded-3xl p-6 pb-10 sm:pb-6 border-t sm:border border-primary-900/30 shadow-2xl relative animate-slide-up">
            <h2 className="text-xl font-bold text-amber-500 mb-6">Düzenle</h2>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar">

              <input type="text" value={editingStudent.name || ''} onChange={e => setEditingStudent({ ...editingStudent, name: e.target.value })} placeholder="Adı Soyadı" className="w-full p-4 bg-dark-800 rounded-2xl border border-dark-700 text-white placeholder-gray-500" />

              <div className="grid grid-cols-2 gap-3">
                <input type="text" value={editingStudent.tcNo || ''} onChange={e => setEditingStudent({ ...editingStudent, tcNo: e.target.value })} placeholder="TC Kimlik No" className="w-full p-4 bg-dark-800 rounded-2xl border border-dark-700 text-white placeholder-gray-500" />
                <input type="text" value={editingStudent.schoolNumber || ''} onChange={e => setEditingStudent({ ...editingStudent, schoolNumber: e.target.value })} placeholder="Okul No" className="w-full p-4 bg-dark-800 rounded-2xl border border-dark-700 text-white placeholder-gray-500" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input type="text" value={editingStudent.grade || ''} onChange={e => setEditingStudent({ ...editingStudent, grade: e.target.value })} placeholder="Sınıfı" className="w-full p-4 bg-dark-800 rounded-2xl border border-dark-700 text-white placeholder-gray-500" />
                <input type="text" value={editingStudent.school || ''} onChange={e => setEditingStudent({ ...editingStudent, school: e.target.value })} placeholder="Okulu" className="w-full p-4 bg-dark-800 rounded-2xl border border-dark-700 text-white placeholder-gray-500" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input type="text" value={editingStudent.parentName || ''} onChange={e => setEditingStudent({ ...editingStudent, parentName: e.target.value })} placeholder="Veli Adı Soyadı" className="w-full p-4 bg-dark-800 rounded-2xl border border-dark-700 text-white placeholder-gray-500" />
                <input type="tel" value={editingStudent.parentPhone || ''} onChange={e => setEditingStudent({ ...editingStudent, parentPhone: e.target.value })} placeholder="Veli Telefon" className="w-full p-4 bg-dark-800 rounded-2xl border border-dark-700 text-white placeholder-gray-500" />
              </div>

              <div className="flex items-center gap-3 p-4 bg-dark-800 rounded-2xl border border-dark-700 cursor-pointer" onClick={() => setEditingStudent({ ...editingStudent, isActive: editingStudent.isActive === false ? true : false })}>
                <div className={`w-6 h-6 rounded-md flex items-center justify-center border transition-all ${editingStudent.isActive !== false ? 'bg-emerald-500 border-emerald-500 text-dark-950' : 'bg-transparent border-gray-600'}`}>
                  {editingStudent.isActive !== false && <i className="fa-solid fa-check text-xs"></i>}
                </div>
                <div className="flex-1">
                  <div className="font-bold text-white text-sm">Aktif Öğrenci</div>
                  <div className="text-xs text-gray-500">Pasife alırsanız yoklamalarda görünmez.</div>
                </div>
              </div>

              {/* ETÜT SEÇİMİ */}
              <div className="p-4 bg-dark-800 rounded-2xl border border-dark-700">
                <div className="text-xs font-bold text-gray-400 mb-3 uppercase tracking-wider">Etüt Grubu</div>
                <div className="grid grid-cols-5 gap-2">
                  {['Etüt 1', 'Etüt 2', 'Etüt 3', 'Etüt 4', 'Etüt 5'].map(e => (
                    <button key={e} type="button"
                      onClick={() => setEditingStudent({ ...editingStudent, etut: editingStudent.etut === e ? '' : e })}
                      className={`py-2.5 rounded-xl text-xs font-extrabold transition-all border ${
                        editingStudent.etut === e
                          ? 'bg-amber-500 text-dark-950 border-amber-400 shadow-md'
                          : 'bg-dark-900 text-gray-400 border-dark-700 hover:border-amber-700'
                      }`}
                    >{e}</button>
                  ))}
                </div>
                {!editingStudent.etut && <p className="text-gray-600 text-xs mt-2">Seçilmezse tüm etütlerde görünür.</p>}
              </div>

            </div>
            <div className="flex gap-3 mt-8">
              <button onClick={() => { setEditingStudent(null); setValidationErrors({}); }} className="flex-1 py-4 rounded-2xl bg-dark-800 text-gray-400 font-bold" disabled={isSubmitting}>Vazgeç</button>
              <button onClick={handleUpdate} className="flex-1 py-4 rounded-2xl bg-amber-500 text-dark-950 font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2" disabled={isSubmitting}>
                {isSubmitting ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Güncelleniyor...</> : 'Güncelle'}
              </button>
            </div>
          </div>
        </div>
      )}
      {ConfirmDialog}
      <div className="h-32 w-full"></div>
    </div>
  );
};
export default Students;
import type { Student } from './types';

// Application Metadata
export const APP_VERSION = 'v11.0';
export const APP_NAME = 'İrfaniye Takip';

// Validation Patterns
export const VALIDATION_PATTERNS = {
  TC_NO: /^\d{11}$/,
  PHONE: /^5\d{9}$/,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
};

export const NAMAZ_TIMES = [
  'Sabah Namazı',
  'Öğle Namazı',
  'İkindi Namazı',
  'Akşam Namazı',
  'Yatsı Namazı'
];

export const ETUT_SESSIONS = [
  'Etüt 1',
  'Etüt 2',
  'Etüt 3',
  'Etüt 4',
  'Etüt 5',
];

// Örnek verileri de yeni sisteme uydurduk (Adres gitti, Veli geldi)
export const MOCK_STUDENTS: Student[] = [
  {
    id: "1",
    name: "Ahmet Yılmaz",
    school: "Merkez İmam Hatip",
    grade: "9/A",
    schoolNumber: "123",
    tcNo: "11111111111",
    parentName: "Mehmet Yılmaz",
    parentPhone: "5321112233"
  },
  {
    id: "2",
    name: "Mehmet Demir",
    school: "Anadolu Lisesi",
    grade: "10/B",
    schoolNumber: "456",
    tcNo: "22222222222",
    parentName: "Ali Demir",
    parentPhone: "5334445566"
  },
  {
    id: "3",
    name: "Ali Kaya",
    school: "Fen Lisesi",
    grade: "11/C",
    schoolNumber: "789",
    tcNo: "33333333333",
    parentName: "Veli Kaya",
    parentPhone: "5447778899"
  }
];
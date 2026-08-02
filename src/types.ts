import type { Timestamp } from 'firebase/firestore';

export interface Student {
  id: string;
  name: string;
  school?: string;
  grade?: string;
  schoolNumber?: string;
  tcNo?: string;
  parentName?: string;
  parentPhone?: string;
  createdAt?: Timestamp;
  isActive?: boolean;
  etut?: string; // 'Etüt 1' | 'Etüt 2' | 'Etüt 3' | 'Etüt 4'
  isDeleted?: boolean;
  deletedAt?: Timestamp | null;
}

export type AttendanceType = 'ETUT' | 'NAMAZ' | 'OKUL';

export type TabKey = 'dashboard' | 'attendance' | 'students' | 'records' | 'settings';

export type ShowToastFn = (
  msg: string,
  type: 'success' | 'error',
  action?: { label: string; onClick: () => void }
) => void;

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  type: AttendanceType;
  subType: string;
  status: 'VAR' | 'YOK' | 'GEC' | 'IZINLI'; // GEC eklendi
  date: Timestamp;
  isDeleted?: boolean;
  deletedAt?: Timestamp | null;
}
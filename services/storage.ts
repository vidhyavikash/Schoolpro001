import { SchoolSettings, ClassGrade, Subject, Student, Mark, FeeHead, Invoice, Receipt } from '../types';

const KEYS = {
  SETTINGS: 'srs_settings',
  CLASSES: 'srs_classes',
  SUBJECTS: 'srs_subjects',
  STUDENTS: 'srs_students',
  MARKS: 'srs_marks',
  FEES: 'srs_fees',
  INVOICES: 'srs_invoices',
  RECEIPTS: 'srs_receipts',
};

// Seed data to allow the user to test immediately
const SEED_SETTINGS: SchoolSettings = {
  name: 'Demo High School',
  address: '123 Education Lane, Knowledge City',
  academicYear: '2023-2024',
};

const SEED_CLASSES: ClassGrade[] = [
  { id: 'c1', name: 'Grade 10-A' },
  { id: 'c2', name: 'Grade 9-B' },
];

const SEED_SUBJECTS: Subject[] = [
  { id: 's1', name: 'Mathematics', maxMarks: 100, passMarks: 40, classId: 'c1' },
  { id: 's2', name: 'Science', maxMarks: 100, passMarks: 40, classId: 'c1' },
  { id: 's3', name: 'English', maxMarks: 100, passMarks: 35, classId: 'c1' },
  { id: 's4', name: 'History', maxMarks: 50, passMarks: 18, classId: 'c1' },
];

const SEED_STUDENTS: Student[] = [
  { id: 'st1', name: 'Alice Johnson', rollNo: '101', classId: 'c1', parentName: 'Bob Johnson' },
  { id: 'st2', name: 'Michael Smith', rollNo: '102', classId: 'c1', parentName: 'Sarah Smith' },
  { id: 'st3', name: 'John Doe', rollNo: '103', classId: 'c1', parentName: 'Jane Doe' },
];

const SEED_MARKS: Mark[] = [
  { studentId: 'st1', subjectId: 's1', score: 95 },
  { studentId: 'st1', subjectId: 's2', score: 88 },
  { studentId: 'st1', subjectId: 's3', score: 92 },
  { studentId: 'st1', subjectId: 's4', score: 45 },
  { studentId: 'st2', subjectId: 's1', score: 65 },
  { studentId: 'st2', subjectId: 's2', score: 70 },
  { studentId: 'st2', subjectId: 's3', score: 80 },
  { studentId: 'st2', subjectId: 's4', score: 35 },
];

const SEED_FEES: FeeHead[] = [
  { id: 'f1', name: 'Tuition Fee (Monthly)', amount: 500, classId: 'c1' },
  { id: 'f2', name: 'Lab Charge', amount: 150, classId: 'c1' },
  { id: 'f3', name: 'Tuition Fee (Monthly)', amount: 450, classId: 'c2' },
];

const get = <T>(key: string, defaultVal: T): T => {
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : defaultVal;
};

const set = <T>(key: string, val: T) => {
  localStorage.setItem(key, JSON.stringify(val));
};

export const StorageService = {
  getSettings: () => get<SchoolSettings>(KEYS.SETTINGS, SEED_SETTINGS),
  saveSettings: (s: SchoolSettings) => set(KEYS.SETTINGS, s),

  getClasses: () => get<ClassGrade[]>(KEYS.CLASSES, SEED_CLASSES),
  saveClasses: (c: ClassGrade[]) => set(KEYS.CLASSES, c),

  getSubjects: () => get<Subject[]>(KEYS.SUBJECTS, SEED_SUBJECTS),
  saveSubjects: (s: Subject[]) => set(KEYS.SUBJECTS, s),

  getStudents: () => get<Student[]>(KEYS.STUDENTS, SEED_STUDENTS),
  saveStudents: (s: Student[]) => set(KEYS.STUDENTS, s),

  getMarks: () => get<Mark[]>(KEYS.MARKS, SEED_MARKS),
  saveMarks: (m: Mark[]) => set(KEYS.MARKS, m),

  getFees: () => get<FeeHead[]>(KEYS.FEES, SEED_FEES),
  saveFees: (f: FeeHead[]) => set(KEYS.FEES, f),

  getInvoices: () => get<Invoice[]>(KEYS.INVOICES, []),
  saveInvoices: (i: Invoice[]) => set(KEYS.INVOICES, i),

  getReceipts: () => get<Receipt[]>(KEYS.RECEIPTS, []),
  saveReceipts: (r: Receipt[]) => set(KEYS.RECEIPTS, r),

  // Helpers
  addClass: (cls: ClassGrade) => {
    const classes = StorageService.getClasses();
    set(KEYS.CLASSES, [...classes, cls]);
  },
  addSubject: (sub: Subject) => {
    const subjects = StorageService.getSubjects();
    set(KEYS.SUBJECTS, [...subjects, sub]);
  },
  addStudent: (stu: Student) => {
    const students = StorageService.getStudents();
    set(KEYS.STUDENTS, [...students, stu]);
  },
  updateMark: (studentId: string, subjectId: string, score: number) => {
    let marks = StorageService.getMarks();
    const existingIndex = marks.findIndex(m => m.studentId === studentId && m.subjectId === subjectId);
    if (existingIndex >= 0) {
      marks[existingIndex].score = score;
    } else {
      marks.push({ studentId, subjectId, score });
    }
    set(KEYS.MARKS, marks);
  },

  // Billing Helpers
  addFeeHead: (fee: FeeHead) => {
    const fees = StorageService.getFees();
    set(KEYS.FEES, [...fees, fee]);
  },
  addInvoice: (invoice: Invoice) => {
     const inv = StorageService.getInvoices();
     set(KEYS.INVOICES, [...inv, invoice]);
  },
  addReceipt: (receipt: Receipt) => {
    const rec = StorageService.getReceipts();
    set(KEYS.RECEIPTS, [...rec, receipt]);
    
    // Update invoice status
    const invoices = StorageService.getInvoices();
    const idx = invoices.findIndex(i => i.id === receipt.invoiceId);
    if (idx >= 0) {
        invoices[idx].paid += receipt.amount;
        if (invoices[idx].paid >= invoices[idx].total) {
            invoices[idx].status = 'PAID';
        } else {
            invoices[idx].status = 'PARTIAL';
        }
        set(KEYS.INVOICES, invoices);
    }
  }
};

export interface SchoolSettings {
  name: string;
  address: string;
  academicYear: string;
}

export interface ClassGrade {
  id: string;
  name: string; // e.g., "10-A", "Grade 5"
}

export interface Subject {
  id: string;
  name: string;
  maxMarks: number;
  passMarks: number;
  classId: string; // Subjects can be specific to a class
}

export interface Student {
  id: string;
  name: string;
  rollNo: string;
  classId: string;
  parentName: string;
}

export interface Mark {
  studentId: string;
  subjectId: string;
  score: number;
}

// Helper type for the ledger view
export interface StudentResult {
  student: Student;
  marks: Record<string, number>; // subjectId -> score
  totalObtained: number;
  totalMax: number;
  percentage: number;
  rank?: number;
  status: 'PASS' | 'FAIL';
  aiRemark?: string;
}

// --- BILLING TYPES ---

export interface FeeHead {
  id: string;
  name: string; // e.g. "Tuition Fee", "Exam Fee"
  amount: number;
  classId: string; // Different classes might have different fees
}

export interface InvoiceItem {
  description: string;
  amount: number;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  studentId: string;
  classId: string;
  billingMonth: string; // Format YYYY-MM
  date: string;
  dueDate: string;
  items: InvoiceItem[];
  total: number;
  paid: number;
  status: 'UNPAID' | 'PARTIAL' | 'PAID';
}

export interface Receipt {
  id: string;
  receiptNo: string;
  invoiceId: string;
  studentId: string; // Denormalized for easier query
  date: string;
  amount: number;
  method: 'CASH' | 'CARD' | 'CHEQUE' | 'ONLINE';
  remarks?: string;
}

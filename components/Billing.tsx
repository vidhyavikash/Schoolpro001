
import React, { useState } from 'react';
import { ClassGrade, Student, SchoolSettings, FeeHead, Invoice, Receipt } from '../types';
import { StorageService } from '../services/storage';

interface BillingProps {
  settings: SchoolSettings;
  classes: ClassGrade[];
  students: Student[];
  refreshData: () => void;
}

// Utility for safe ID generation
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
};

// Utility for local date string YYYY-MM-DD
const getLocalDate = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().split('T')[0];
};

export const Billing: React.FC<BillingProps> = ({ settings, classes, students, refreshData }) => {
  const [view, setView] = useState<'overview' | 'invoices' | 'fees' | 'receipts'>('invoices');
  const [fees, setFees] = useState<FeeHead[]>(StorageService.getFees());
  const [invoices, setInvoices] = useState<Invoice[]>(StorageService.getInvoices());
  const [receipts, setReceipts] = useState<Receipt[]>(StorageService.getReceipts());

  // Forms State
  const [newFee, setNewFee] = useState<Partial<FeeHead>>({});
  
  // Invoice Generation State
  const [genClass, setGenClass] = useState<string>('');
  const [genMonth, setGenMonth] = useState<string>(new Date().toISOString().slice(0, 7)); // YYYY-MM
  
  // Payment / Receipt Form State
  const [paymentModal, setPaymentModal] = useState<Invoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD' | 'CHEQUE' | 'ONLINE'>('CASH');
  const [paymentRemarks, setPaymentRemarks] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState<string>(getLocalDate());

  // Print State
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [showPrintPreview, setShowPrintPreview] = useState<'invoices' | 'receipts' | null>(null);
  const [printReceiptId, setPrintReceiptId] = useState<string | null>(null);

  const refreshBilling = () => {
    setFees(StorageService.getFees());
    setInvoices(StorageService.getInvoices());
    setReceipts(StorageService.getReceipts());
    refreshData();
  };

  const handleAddFee = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFee.name && newFee.amount && newFee.classId) {
      StorageService.addFeeHead({
        id: generateId(),
        name: newFee.name,
        amount: Number(newFee.amount),
        classId: newFee.classId
      });
      // UX Improvement: Keep the class selected so user can add multiple fees for same class quickly
      setNewFee(prev => ({ ...prev, name: '', amount: '' as any })); 
      refreshBilling();
    }
  };

  const handleGenerateInvoices = () => {
    if (!genClass || !genMonth) {
        alert("Please select both Class and Billing Month.");
        return;
    }
    
    const classFees = fees.filter(f => f.classId === genClass);
    if (classFees.length === 0) {
      alert("No fee structure defined for this class.");
      return;
    }

    // Check for duplicates
    const existing = invoices.some(i => i.classId === genClass && i.billingMonth === genMonth);
    if (existing) {
        if (!window.confirm(`Invoices for ${genMonth} already exist for some students in this class. Continue generating for others?`)) {
            return;
        }
    }

    const classStudents = students.filter(s => s.classId === genClass);
    const newInvoices: Invoice[] = [];
    let skipped = 0;

    classStudents.forEach(stu => {
      // Skip if student already has invoice for this month
      if (invoices.some(i => i.studentId === stu.id && i.billingMonth === genMonth)) {
        skipped++;
        return;
      }

      const total = classFees.reduce((sum, f) => sum + f.amount, 0);
      const invoiceDate = getLocalDate();
      // Due date 10 days from now
      const d = new Date();
      d.setDate(d.getDate() + 10);
      const dueDate = d.toISOString().split('T')[0];

      newInvoices.push({
        id: generateId(),
        invoiceNo: `INV-${genMonth.replace('-','')}-${stu.rollNo}`,
        studentId: stu.id,
        classId: genClass,
        billingMonth: genMonth,
        date: invoiceDate,
        dueDate: dueDate,
        items: classFees.map(f => ({ description: f.name, amount: f.amount })),
        total: total,
        paid: 0,
        status: 'UNPAID'
      });
    });

    if (newInvoices.length === 0) {
        alert(skipped > 0 ? "All students in this class already have invoices for this month." : "No students found in this class.");
        return;
    }

    const currentInvoices = StorageService.getInvoices();
    StorageService.saveInvoices([...currentInvoices, ...newInvoices]);
    refreshBilling();
    setGenClass('');
    alert(`Generated ${newInvoices.length} invoices. (${skipped} skipped)`);
  };

  const openPaymentModal = (inv: Invoice) => {
    setPaymentModal(inv);
    setPaymentAmount((inv.total - inv.paid).toString());
    setPaymentMethod('CASH');
    setPaymentRemarks('');
    setPaymentDate(getLocalDate());
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModal || !paymentAmount) return;

    const amount = Number(paymentAmount);
    if (amount <= 0 || amount > (paymentModal.total - paymentModal.paid)) {
      alert("Invalid amount. Cannot exceed pending balance.");
      return;
    }

    const receipt: Receipt = {
      id: generateId(),
      receiptNo: `REC-${Date.now().toString().slice(-6)}`,
      invoiceId: paymentModal.id,
      studentId: paymentModal.studentId,
      date: paymentDate,
      amount: amount,
      method: paymentMethod,
      remarks: paymentRemarks
    };

    StorageService.addReceipt(receipt);
    setPaymentModal(null);
    refreshBilling();
    
    // Auto print receipt
    if (window.confirm("Payment recorded! Print Receipt now?")) {
        handlePrintReceipt(receipt.id);
    }
  };

  const handlePrintSelected = () => {
    if (selectedInvoices.length === 0) return;
    setShowPrintPreview('invoices');
    setTimeout(() => window.print(), 500);
  };

  const handlePrintReceipt = (id: string) => {
    setPrintReceiptId(id);
    setShowPrintPreview('receipts');
    setTimeout(() => window.print(), 500);
  };

  // --- RENDER HELPERS ---
  const getStudentName = (id: string) => students.find(s => s.id === id)?.name || 'Unknown';
  const getClassName = (id: string) => classes.find(c => c.id === id)?.name || 'Unknown';
  const formatMonth = (ym: string) => {
      if (!ym) return '';
      const [y, m] = ym.split('-');
      const date = new Date(parseInt(y), parseInt(m) - 1);
      return date.toLocaleString('default', { month: 'short', year: 'numeric' });
  };

  if (showPrintPreview === 'invoices') {
    const invoicesToPrint = invoices.filter(inv => selectedInvoices.includes(inv.id));
    return (
      <div className="bg-white min-h-screen p-8">
        <div className="no-print mb-4 fixed top-4 right-4 z-50">
           <button onClick={() => setShowPrintPreview(null)} className="bg-gray-800 text-white px-4 py-2 rounded shadow">Close Preview</button>
        </div>
        {invoicesToPrint.map((inv, idx) => (
           <div key={inv.id} className={`max-w-3xl mx-auto border border-gray-300 p-8 mb-8 ${idx < invoicesToPrint.length - 1 ? 'page-break' : ''}`}>
              <div className="flex justify-between items-start border-b-2 border-gray-800 pb-4 mb-4">
                <div className="flex items-center gap-4">
                   {/* Placeholder Logo */}
                   <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 font-bold text-xs text-center">
                        LOGO
                   </div>
                   <div>
                       <h1 className="text-2xl font-bold uppercase tracking-wide">{settings.name}</h1>
                       <p className="text-sm text-gray-600 max-w-xs">{settings.address}</p>
                   </div>
                </div>
                <div className="text-right">
                   <h2 className="text-3xl font-bold text-gray-800 tracking-wider">INVOICE</h2>
                   <p className="text-gray-500 font-mono mt-1">#{inv.invoiceNo}</p>
                   <span className={`mt-2 inline-block px-3 py-1 rounded text-xs font-bold border ${inv.status === 'PAID' ? 'border-green-500 text-green-600' : 'border-red-500 text-red-600'}`}>
                        {inv.status}
                   </span>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-8 mb-8 mt-8">
                 <div className="p-4 bg-gray-50 rounded border border-gray-200">
                    <h3 className="font-bold text-gray-500 uppercase text-xs mb-2">Bill To</h3>
                    <p className="font-bold text-xl text-indigo-900">{getStudentName(inv.studentId)}</p>
                    <p className="text-gray-700 font-medium">Class: {getClassName(inv.classId)}</p>
                    <p className="text-sm text-gray-500 mt-1">Student ID: {students.find(s => s.id === inv.studentId)?.rollNo}</p>
                 </div>
                 <div className="text-right space-y-2">
                    <div className="flex justify-between border-b border-gray-100 pb-1">
                        <span className="text-gray-600 text-sm">Invoice Date:</span>
                        <span className="font-medium">{inv.date}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1">
                        <span className="text-gray-600 text-sm">Billing Month:</span>
                        <span className="font-medium">{formatMonth(inv.billingMonth)}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1">
                        <span className="text-gray-600 text-sm">Due Date:</span>
                        <span className="font-medium text-red-600">{inv.dueDate}</span>
                    </div>
                 </div>
              </div>

              <table className="w-full mb-8 border border-gray-200 rounded overflow-hidden">
                 <thead className="bg-gray-100 text-gray-700">
                    <tr>
                       <th className="text-left py-3 px-4 font-semibold">Description</th>
                       <th className="text-right py-3 px-4 font-semibold">Amount</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-gray-200">
                    {inv.items.map((item, i) => (
                       <tr key={i}>
                          <td className="py-3 px-4 text-gray-800">{item.description}</td>
                          <td className="py-3 px-4 text-right font-mono text-gray-700">{item.amount.toFixed(2)}</td>
                       </tr>
                    ))}
                 </tbody>
                 <tfoot className="bg-gray-50">
                    <tr>
                       <td className="py-3 px-4 font-bold text-right text-gray-700">Total Amount</td>
                       <td className="py-3 px-4 text-right font-bold text-lg text-gray-900">{inv.total.toFixed(2)}</td>
                    </tr>
                    {inv.paid > 0 && (
                        <tr>
                            <td className="py-2 px-4 font-medium text-right text-green-600">Paid Amount</td>
                            <td className="py-2 px-4 text-right font-medium text-green-600">-{inv.paid.toFixed(2)}</td>
                        </tr>
                    )}
                    {inv.paid > 0 && (
                        <tr>
                            <td className="py-3 px-4 font-bold text-right text-indigo-700 border-t border-gray-200">Balance Due</td>
                            <td className="py-3 px-4 text-right font-bold text-lg text-indigo-700 border-t border-gray-200">{(inv.total - inv.paid).toFixed(2)}</td>
                        </tr>
                    )}
                 </tfoot>
              </table>
              
              <div className="mt-12 pt-4 border-t-2 border-gray-100 text-center">
                 <p className="text-sm text-gray-500">Thank you for your business.</p>
                 <p className="text-xs text-gray-400 mt-1">Computer Generated Invoice</p>
              </div>
           </div>
        ))}
      </div>
    );
  }

  if (showPrintPreview === 'receipts' && printReceiptId) {
    const rec = receipts.find(r => r.id === printReceiptId);
    if (!rec) return null;
    const inv = invoices.find(i => i.id === rec.invoiceId);
    
    return (
      <div className="bg-gray-100 min-h-screen p-8 flex justify-center items-start">
         <div className="no-print fixed top-4 right-4">
             <button onClick={() => {setShowPrintPreview(null); setPrintReceiptId(null);}} className="bg-gray-800 text-white px-4 py-2 rounded shadow">Close</button>
         </div>
         <div className="bg-white border-2 border-gray-800 p-8 w-full max-w-lg shadow-2xl print:shadow-none print:border-gray-800">
             <div className="text-center border-b-2 border-gray-800 pb-6 mb-6">
                 <h1 className="text-2xl font-bold uppercase tracking-wider">{settings.name}</h1>
                 <p className="text-sm text-gray-600">{settings.address}</p>
                 <div className="mt-4 inline-block px-4 py-1 bg-gray-100 rounded-full border border-gray-300">
                    <h2 className="text-sm font-bold uppercase tracking-widest text-gray-800">Payment Receipt</h2>
                 </div>
             </div>

             <div className="flex justify-between items-end mb-6">
                <div>
                    <span className="block text-xs text-gray-500 uppercase">Receipt No</span>
                    <span className="block font-mono font-bold text-lg">{rec.receiptNo}</span>
                </div>
                <div className="text-right">
                    <span className="block text-xs text-gray-500 uppercase">Date</span>
                    <span className="block font-medium">{rec.date}</span>
                </div>
             </div>
             
             <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 mb-6 space-y-4">
                <div className="flex justify-between">
                   <span className="text-gray-500 text-sm">Received From</span>
                   <span className="font-bold text-gray-900">{getStudentName(rec.studentId)}</span>
                </div>
                <div className="flex justify-between">
                   <span className="text-gray-500 text-sm">Against Invoice</span>
                   <span className="font-mono text-gray-700 text-sm">{inv?.invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-500 text-sm">Billing Month</span>
                    <span className="font-medium text-gray-700 text-sm">{inv ? formatMonth(inv.billingMonth) : '-'}</span>
                </div>
                <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
                   <span className="text-gray-800 font-bold">AMOUNT RECEIVED</span>
                   <span className="font-bold text-2xl text-indigo-700">{settings.academicYear.includes('$') ? '$' : ''}{rec.amount.toFixed(2)}</span>
                </div>
             </div>

             <div className="grid grid-cols-2 gap-4 mb-8">
                 <div>
                     <span className="block text-xs text-gray-500 uppercase mb-1">Payment Mode</span>
                     <span className="block font-medium border border-gray-200 bg-gray-50 px-3 py-2 rounded text-center">
                         {rec.method}
                     </span>
                 </div>
                 {rec.remarks && (
                     <div>
                        <span className="block text-xs text-gray-500 uppercase mb-1">Remarks / Ref</span>
                        <span className="block text-sm text-gray-700 border border-gray-200 bg-gray-50 px-3 py-2 rounded h-full">
                            {rec.remarks}
                        </span>
                     </div>
                 )}
             </div>

             <div className="flex justify-between items-center pt-12">
                 <div className="text-center">
                    <div className="w-32 border-b border-gray-400 mb-2"></div>
                    <p className="text-xs text-gray-500 uppercase">Payer Signature</p>
                 </div>
                 <div className="text-center">
                    <div className="w-32 border-b border-gray-400 mb-2"></div>
                    <p className="text-xs text-gray-500 uppercase">Authorized Signatory</p>
                 </div>
             </div>
         </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Billing & Fees</h2>
        <div className="flex bg-white rounded-lg p-1 border border-gray-200">
           {['invoices', 'fees', 'receipts'].map((tab) => (
             <button
               key={tab}
               onClick={() => setView(tab as any)}
               className={`px-4 py-2 text-sm font-medium rounded-md capitalize transition ${view === tab ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
             >
               {tab}
             </button>
           ))}
        </div>
      </div>

      {/* FEES TAB */}
      {view === 'fees' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-fit">
              <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                 <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>
                 Add Fee Structure
              </h3>
              <form onSubmit={handleAddFee} className="space-y-4">
                 <div>
                     <label className="block text-xs font-semibold text-gray-500 mb-1">Class</label>
                     <select 
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                        value={newFee.classId || ''}
                        onChange={e => setNewFee({...newFee, classId: e.target.value})}
                        required
                     >
                        <option value="">Select Class</option>
                        {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                     </select>
                 </div>
                 <div>
                     <label className="block text-xs font-semibold text-gray-500 mb-1">Fee Name</label>
                     <input 
                        type="text" 
                        placeholder="e.g. Tuition Fee" 
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                        value={newFee.name || ''}
                        onChange={e => setNewFee({...newFee, name: e.target.value})}
                        required
                     />
                 </div>
                 <div>
                     <label className="block text-xs font-semibold text-gray-500 mb-1">Amount</label>
                     <input 
                        type="number" 
                        placeholder="0.00" 
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                        value={newFee.amount || ''}
                        onChange={e => setNewFee({...newFee, amount: Number(e.target.value)})}
                        required
                        min="0"
                     />
                 </div>
                 <button type="submit" className="w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700 transition font-medium">Save Fee Structure</button>
              </form>
           </div>
           
           <div className="md:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
               <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 font-semibold text-gray-700 flex justify-between">
                 <span>Defined Fee Structures</span>
                 <span className="text-xs text-gray-500 font-normal">Sorted by Class</span>
               </div>
               <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                     <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Class</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fee Name</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                     </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                     {fees.sort((a,b) => (a.classId > b.classId ? 1 : -1)).map(f => (
                        <tr key={f.id} className="hover:bg-gray-50">
                           <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-indigo-600">{getClassName(f.classId)}</td>
                           <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{f.name}</td>
                           <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right font-mono">{f.amount.toFixed(2)}</td>
                        </tr>
                     ))}
                     {fees.length === 0 && <tr><td colSpan={3} className="px-6 py-8 text-center text-gray-500">No fees defined yet. Add one on the left.</td></tr>}
                  </tbody>
                  <tfoot className="bg-gray-50">
                     <tr>
                        <td colSpan={3} className="px-6 py-3 text-xs text-gray-500 text-center italic">
                           Total monthly fee per student depends on their class allocation above.
                        </td>
                     </tr>
                  </tfoot>
               </table>
           </div>
        </div>
      )}

      {/* INVOICES TAB */}
      {view === 'invoices' && (
        <div className="space-y-6">
           {/* Generator Card */}
           <div className="bg-gradient-to-r from-gray-900 to-indigo-900 rounded-xl p-6 text-white shadow-lg">
              <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                  <div>
                     <h3 className="text-lg font-bold flex items-center gap-2">
                        <svg className="w-5 h-5 text-indigo-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
                        Batch Invoice Generation
                     </h3>
                     <p className="text-indigo-200 text-sm opacity-90 mt-1">Select a class and month to generate fee invoices for all students.</p>
                  </div>
                  <div className="flex flex-wrap gap-3 items-end bg-white/10 p-3 rounded-lg border border-white/10">
                     <div>
                        <label className="block text-xs text-indigo-200 mb-1">Billing Month</label>
                        <input 
                           type="month" 
                           className="bg-gray-800 text-white border border-gray-600 rounded px-3 py-1.5 outline-none text-sm focus:border-indigo-400"
                           value={genMonth}
                           onChange={e => setGenMonth(e.target.value)}
                        />
                     </div>
                     <div>
                        <label className="block text-xs text-indigo-200 mb-1">Target Class</label>
                        <select 
                           className="bg-gray-800 text-white border border-gray-600 rounded px-3 py-1.5 outline-none text-sm focus:border-indigo-400 w-40" 
                           value={genClass}
                           onChange={e => setGenClass(e.target.value)}
                        >
                           <option className="text-gray-400" value="">Select Class</option>
                           {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                     </div>
                     <button 
                        onClick={handleGenerateInvoices}
                        className="bg-indigo-500 text-white px-5 py-1.5 rounded text-sm font-bold hover:bg-indigo-400 transition shadow-lg h-[34px]"
                     >
                        Generate
                     </button>
                  </div>
              </div>
           </div>

           {/* Invoice List */}
           <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
               <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center bg-gray-50 gap-4">
                  <div className="flex items-center gap-2">
                     <span className="font-semibold text-gray-700">All Invoices</span>
                     <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{invoices.length}</span>
                  </div>
                  
                  <div className="flex gap-2">
                    {selectedInvoices.length > 0 && (
                        <button onClick={handlePrintSelected} className="flex items-center gap-2 text-sm bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-black transition shadow">
                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
                           Print Selected ({selectedInvoices.length})
                        </button>
                    )}
                  </div>
               </div>
               
               <div className="overflow-x-auto">
                 <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                       <tr>
                          <th className="px-6 py-3 text-left w-10">
                            <input type="checkbox" 
                                className="rounded text-indigo-600 focus:ring-indigo-500"
                                onChange={(e) => {
                                if (e.target.checked) setSelectedInvoices(invoices.map(i => i.id));
                                else setSelectedInvoices([]);
                            }} />
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice #</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Month</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Due</th>
                          <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                          <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Action</th>
                       </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200 text-sm">
                       {invoices.length === 0 ? (
                           <tr><td colSpan={8} className="text-center py-8 text-gray-500">No invoices generated yet.</td></tr>
                       ) : (
                        invoices.slice().reverse().map(inv => (
                          <tr key={inv.id} className="hover:bg-gray-50">
                             <td className="px-6 py-4">
                                <input 
                                   type="checkbox" 
                                   className="rounded text-indigo-600 focus:ring-indigo-500"
                                   checked={selectedInvoices.includes(inv.id)}
                                   onChange={e => {
                                      if(e.target.checked) setSelectedInvoices([...selectedInvoices, inv.id]);
                                      else setSelectedInvoices(selectedInvoices.filter(id => id !== inv.id));
                                   }}
                                />
                             </td>
                             <td className="px-6 py-4 font-mono text-gray-500 text-xs">{inv.invoiceNo}</td>
                             <td className="px-6 py-4">
                                <div className="font-medium text-gray-900">{getStudentName(inv.studentId)}</div>
                                <div className="text-xs text-gray-500">{getClassName(inv.classId)}</div>
                             </td>
                             <td className="px-6 py-4 text-gray-600 font-medium">{formatMonth(inv.billingMonth)}</td>
                             <td className="px-6 py-4 text-right font-medium">{inv.total.toFixed(2)}</td>
                             <td className="px-6 py-4 text-right font-bold text-gray-800">
                                {(inv.total - inv.paid).toFixed(2)}
                             </td>
                             <td className="px-6 py-4 text-center">
                                <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wide border ${
                                   inv.status === 'PAID' ? 'bg-green-50 text-green-700 border-green-200' :
                                   inv.status === 'PARTIAL' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                   'bg-red-50 text-red-700 border-red-200'
                                }`}>{inv.status}</span>
                             </td>
                             <td className="px-6 py-4 text-center">
                                {inv.status !== 'PAID' ? (
                                   <button 
                                     onClick={() => openPaymentModal(inv)}
                                     className="bg-indigo-600 text-white px-3 py-1 rounded hover:bg-indigo-700 text-xs font-bold transition shadow-sm"
                                   >
                                     Collect
                                   </button>
                                ) : (
                                    <span className="text-green-600 text-xs font-bold flex justify-center">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                    </span>
                                )}
                             </td>
                          </tr>
                       ))
                       )}
                    </tbody>
                 </table>
               </div>
           </div>
        </div>
      )}

      {/* RECEIPTS TAB */}
      {view === 'receipts' && (
         <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
             <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 font-semibold text-gray-700">Receipt Ledger</div>
             <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                   <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Receipt #</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mode</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Print</th>
                   </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                   {receipts.length === 0 ? (
                       <tr><td colSpan={6} className="text-center py-8 text-gray-500">No payments recorded yet.</td></tr>
                   ) : (
                    receipts.slice().reverse().map(rec => (
                      <tr key={rec.id} className="hover:bg-gray-50">
                         <td className="px-6 py-4 font-mono text-gray-500 text-xs">{rec.receiptNo}</td>
                         <td className="px-6 py-4 text-gray-600">{rec.date}</td>
                         <td className="px-6 py-4 font-medium text-gray-900">{getStudentName(rec.studentId)}</td>
                         <td className="px-6 py-4 text-xs font-medium text-gray-500 bg-gray-50 w-fit rounded">{rec.method}</td>
                         <td className="px-6 py-4 text-right font-bold text-gray-800">{rec.amount.toFixed(2)}</td>
                         <td className="px-6 py-4 text-center">
                            <button onClick={() => handlePrintReceipt(rec.id)} className="text-gray-400 hover:text-indigo-600 transition">
                               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
                            </button>
                         </td>
                      </tr>
                   ))
                   )}
                </tbody>
             </table>
         </div>
      )}

      {/* Cash Receipt Form Modal */}
      {paymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
           <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-[fadeIn_0.2s_ease-out]">
              <div className="bg-gray-900 text-white p-6 flex justify-between items-center">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                     <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                     Cash Receipt Entry
                  </h3>
                  <button onClick={() => setPaymentModal(null)} className="text-gray-400 hover:text-white">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                  </button>
              </div>
              
              <div className="p-8">
                  <div className="flex gap-8 mb-8">
                      <div className="w-1/2 p-4 bg-gray-50 rounded-lg border border-gray-200">
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Student Details</p>
                          <p className="text-lg font-bold text-gray-800">{getStudentName(paymentModal.studentId)}</p>
                          <p className="text-sm text-gray-500">Class: {getClassName(paymentModal.classId)}</p>
                          <p className="text-sm text-gray-500 mt-1">Ref Invoice: <span className="font-mono">{paymentModal.invoiceNo}</span></p>
                          <p className="text-sm text-gray-500">Bill Month: <span className="font-semibold">{formatMonth(paymentModal.billingMonth)}</span></p>
                      </div>
                      <div className="w-1/2 p-4 bg-indigo-50 rounded-lg border border-indigo-100 flex flex-col justify-center text-center">
                          <p className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1">Total Outstanding</p>
                          <p className="text-3xl font-bold text-indigo-700">{(paymentModal.total - paymentModal.paid).toFixed(2)}</p>
                      </div>
                  </div>

                  <form onSubmit={handlePaymentSubmit}>
                     <div className="grid grid-cols-2 gap-6 mb-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Receipt Date</label>
                            <input 
                                type="date" 
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                value={paymentDate}
                                onChange={e => setPaymentDate(e.target.value)}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Payment Mode</label>
                            <select 
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                value={paymentMethod}
                                onChange={e => setPaymentMethod(e.target.value as any)}
                            >
                                <option value="CASH">CASH</option>
                                <option value="CHEQUE">CHEQUE</option>
                                <option value="CARD">CARD</option>
                                <option value="ONLINE">ONLINE / UPI</option>
                            </select>
                        </div>
                     </div>

                     <div className="mb-6">
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Amount Received</label>
                        <div className="relative">
                            <span className="absolute left-4 top-3 text-gray-500 font-bold">$</span>
                            <input 
                                type="number" 
                                className="w-full p-3 pl-8 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-lg"
                                value={paymentAmount}
                                onChange={e => setPaymentAmount(e.target.value)}
                                min="1"
                                step="0.01"
                                max={(paymentModal.total - paymentModal.paid)}
                                required
                                autoFocus
                            />
                        </div>
                     </div>

                     <div className="mb-8">
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Remarks / Transaction Ref</label>
                        <input 
                            type="text" 
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="e.g. Cheque No 123456 or UPI Ref..."
                            value={paymentRemarks}
                            onChange={e => setPaymentRemarks(e.target.value)}
                        />
                     </div>

                     <div className="flex gap-4 border-t pt-6">
                        <button type="button" onClick={() => setPaymentModal(null)} className="flex-1 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition">Cancel</button>
                        <button type="submit" className="flex-1 py-3 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition shadow-lg">Confirm & Print Receipt</button>
                     </div>
                  </form>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

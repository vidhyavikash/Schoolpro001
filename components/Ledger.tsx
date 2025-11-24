import React, { useState, useEffect } from 'react';
import { ClassGrade, Student, Subject, Mark, SchoolSettings, StudentResult } from '../types';
import { generateStudentRemark } from '../services/gemini';

interface LedgerProps {
  settings: SchoolSettings;
  classes: ClassGrade[];
  subjects: Subject[];
  students: Student[];
  marks: Mark[];
}

export const Ledger: React.FC<LedgerProps> = ({ settings, classes, subjects, students, marks }) => {
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiRemarks, setAiRemarks] = useState<Record<string, string>>({});

  const filteredStudents = students.filter(s => s.classId === selectedClass);
  const filteredSubjects = subjects.filter(s => s.classId === selectedClass);

  // Calculate Results
  const results: StudentResult[] = filteredStudents.map(student => {
    let totalObtained = 0;
    let totalMax = 0;
    let hasFailed = false;
    const studentMarks: Record<string, number> = {};

    filteredSubjects.forEach(sub => {
      const mark = marks.find(m => m.studentId === student.id && m.subjectId === sub.id);
      const score = mark ? mark.score : 0; // Default to 0 if not marked
      studentMarks[sub.id] = score;
      totalObtained += score;
      totalMax += sub.maxMarks;
      if (score < sub.passMarks) hasFailed = true;
    });

    const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
    
    return {
      student,
      marks: studentMarks,
      totalObtained,
      totalMax,
      percentage,
      status: hasFailed ? 'FAIL' : 'PASS',
      // Rank is calculated next
      aiRemark: aiRemarks[student.id] || ''
    } as StudentResult;
  })
  .sort((a, b) => b.percentage - a.percentage)
  .map((res, index) => ({ ...res, rank: index + 1 }));

  const handlePrint = () => {
    window.print();
  };

  const handleGenerateAI = async () => {
    if (!selectedClass || results.length === 0) return;
    setAiLoading(true);
    const newRemarks = { ...aiRemarks };
    
    // Process in parallel with a limit or sequentially to avoid hitting rate limits too hard if many students
    // For demo, we do sequentially to be safe
    for (const res of results) {
      if (!newRemarks[res.student.id]) { // Only generate if not already there
        const subData = filteredSubjects.map(sub => ({
          subject: sub.name,
          score: res.marks[sub.id],
          max: sub.maxMarks
        }));
        const remark = await generateStudentRemark(res.student.name, subData, res.percentage);
        newRemarks[res.student.id] = remark;
        setAiRemarks({ ...newRemarks }); // Update UI progressively
      }
    }
    setAiLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 no-print">
        <div className="flex items-center gap-4 w-full md:w-auto">
          <h2 className="text-2xl font-bold text-gray-800">Reports & Ledger</h2>
          <select
            className="p-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            value={selectedClass}
            onChange={e => setSelectedClass(e.target.value)}
          >
            <option value="">-- Select Class --</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <div className="flex bg-gray-200 rounded-lg p-1">
            <button 
              onClick={() => setViewMode('table')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${viewMode === 'table' ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'}`}
            >
              Ledger Table
            </button>
            <button 
              onClick={() => setViewMode('cards')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${viewMode === 'cards' ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'}`}
            >
              Report Cards
            </button>
          </div>
          
          <button 
            onClick={handleGenerateAI}
            disabled={!selectedClass || aiLoading}
            className={`flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition shadow-sm ${aiLoading ? 'cursor-wait' : ''}`}
          >
            {aiLoading ? (
               <>
                 <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                 Generating...
               </>
            ) : (
               <>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                AI Remarks
               </>
            )}
          </button>
          
          <button 
            onClick={handlePrint}
            disabled={!selectedClass}
            className="flex items-center px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition shadow-sm"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
            Print
          </button>
        </div>
      </div>

      {!selectedClass ? (
        <div className="text-center py-20 bg-white rounded-xl border border-gray-200 border-dashed no-print">
          <p className="text-gray-500">Please select a class to view the ledger.</p>
        </div>
      ) : (
        <>
          {/* TABLE VIEW */}
          <div className={`${viewMode === 'table' ? 'block' : 'hidden'} overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-200 print-container`}>
            {/* Print Header for Ledger Table */}
            <div className="hidden print-only p-4 text-center border-b border-gray-300 mb-4">
              <h1 className="text-2xl font-bold uppercase">{settings.name}</h1>
              <p className="text-sm text-gray-600">{settings.address}</p>
              <h2 className="text-xl font-semibold mt-2">Class Ledger: {classes.find(c => c.id === selectedClass)?.name} | {settings.academicYear}</h2>
            </div>

            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-100 print:bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700 uppercase">Rank</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700 uppercase">Roll</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700 uppercase">Name</th>
                  {filteredSubjects.map(s => (
                    <th key={s.id} className="px-4 py-3 text-center font-semibold text-gray-700 uppercase">{s.name} <br/><span className="text-xs font-normal text-gray-500">/{s.maxMarks}</span></th>
                  ))}
                  <th className="px-4 py-3 text-center font-semibold text-gray-700 uppercase bg-gray-50">Total</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700 uppercase bg-gray-50">%</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700 uppercase">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {results.map((res) => (
                  <tr key={res.student.id} className="hover:bg-gray-50 print:hover:bg-transparent">
                    <td className="px-4 py-3 font-mono font-bold text-gray-500">#{res.rank}</td>
                    <td className="px-4 py-3 font-mono">{res.student.rollNo}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{res.student.name}</td>
                    {filteredSubjects.map(s => (
                      <td key={s.id} className={`px-4 py-3 text-center ${res.marks[s.id] < s.passMarks ? 'text-red-600 font-bold' : ''}`}>
                        {res.marks[s.id]}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-center font-bold bg-gray-50">{res.totalObtained}</td>
                    <td className="px-4 py-3 text-center font-bold bg-gray-50">{res.percentage.toFixed(1)}%</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${res.status === 'PASS' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {res.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* REPORT CARDS VIEW */}
          <div className={`${viewMode === 'cards' ? 'block' : 'hidden'}`}>
            <div className="grid grid-cols-1 gap-8 print:block">
              {results.map((res) => (
                <div key={res.student.id} className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 print:border-2 print:border-gray-800 print:shadow-none print:m-0 print:h-full page-break">
                  {/* Card Header */}
                  <div className="text-center border-b-2 border-gray-800 pb-4 mb-6">
                    <h1 className="text-3xl font-bold uppercase text-gray-900">{settings.name}</h1>
                    <p className="text-gray-600 mt-1">{settings.address}</p>
                    <div className="mt-4 flex justify-between items-end">
                      <div className="text-left">
                        <p className="text-sm text-gray-500">Academic Year</p>
                        <p className="font-semibold">{settings.academicYear}</p>
                      </div>
                      <div className="bg-gray-900 text-white px-6 py-1 rounded-full print:bg-black print:text-white">
                        <span className="font-bold uppercase tracking-widest">Report Card</span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500">Date</p>
                        <p className="font-semibold">{new Date().toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>

                  {/* Student Details */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 bg-gray-50 p-4 rounded-lg border border-gray-200 print:bg-gray-100">
                    <div>
                      <span className="text-xs text-gray-500 uppercase font-semibold">Student Name</span>
                      <p className="font-bold text-lg">{res.student.name}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 uppercase font-semibold">Roll Number</span>
                      <p className="font-bold text-lg font-mono">{res.student.rollNo}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 uppercase font-semibold">Class</span>
                      <p className="font-bold text-lg">{classes.find(c => c.id === selectedClass)?.name}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 uppercase font-semibold">Parent / Guardian</span>
                      <p className="font-bold text-lg">{res.student.parentName}</p>
                    </div>
                  </div>

                  {/* Marks Table */}
                  <table className="w-full mb-6 border-collapse">
                    <thead>
                      <tr className="bg-gray-800 text-white print:bg-black print:text-white">
                        <th className="p-3 text-left border border-gray-800">Subject</th>
                        <th className="p-3 text-center border border-gray-800">Max Marks</th>
                        <th className="p-3 text-center border border-gray-800">Pass Marks</th>
                        <th className="p-3 text-center border border-gray-800">Obtained</th>
                        <th className="p-3 text-center border border-gray-800">Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSubjects.map(sub => {
                        const score = res.marks[sub.id];
                        const percent = (score / sub.maxMarks) * 100;
                        let grade = 'F';
                        if (percent >= 90) grade = 'A+';
                        else if (percent >= 80) grade = 'A';
                        else if (percent >= 70) grade = 'B';
                        else if (percent >= 60) grade = 'C';
                        else if (percent >= 50) grade = 'D';
                        else if (percent >= 40) grade = 'E';

                        return (
                          <tr key={sub.id} className="border-b border-gray-300">
                            <td className="p-3 border-x border-gray-300 font-medium">{sub.name}</td>
                            <td className="p-3 border-x border-gray-300 text-center text-gray-500">{sub.maxMarks}</td>
                            <td className="p-3 border-x border-gray-300 text-center text-gray-500">{sub.passMarks}</td>
                            <td className="p-3 border-x border-gray-300 text-center font-bold">{score}</td>
                            <td className="p-3 border-x border-gray-300 text-center font-bold">{grade}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-gray-100 font-bold print:bg-gray-200">
                      <tr>
                        <td className="p-3 border border-gray-300 text-right">GRAND TOTAL</td>
                        <td className="p-3 border border-gray-300 text-center">{res.totalMax}</td>
                        <td className="p-3 border border-gray-300 bg-gray-200"></td>
                        <td className="p-3 border border-gray-300 text-center text-indigo-700 print:text-black">{res.totalObtained}</td>
                        <td className="p-3 border border-gray-300 text-center">
                          {res.percentage.toFixed(2)}%
                        </td>
                      </tr>
                    </tfoot>
                  </table>

                  {/* Summary Footer */}
                  <div className="grid grid-cols-2 gap-8 mb-8">
                    <div className="border border-gray-300 rounded-lg p-4">
                      <h3 className="font-bold text-gray-700 mb-2 border-b pb-1">Result Summary</h3>
                      <div className="flex justify-between mb-1">
                        <span>Status:</span>
                        <span className={`font-bold ${res.status === 'PASS' ? 'text-green-600' : 'text-red-600'}`}>{res.status}</span>
                      </div>
                      <div className="flex justify-between mb-1">
                        <span>Class Rank:</span>
                        <span className="font-bold">{res.rank} / {results.length}</span>
                      </div>
                    </div>
                    
                    <div className="border border-gray-300 rounded-lg p-4">
                       <h3 className="font-bold text-gray-700 mb-2 border-b pb-1 flex items-center">
                        Teacher's Remarks
                        {aiRemarks[res.student.id] && <span className="ml-2 text-[10px] bg-purple-100 text-purple-800 px-1 rounded border border-purple-200 no-print">AI Generated</span>}
                       </h3>
                       <p className="text-sm text-gray-600 italic leading-relaxed">
                         {res.aiRemark || aiRemarks[res.student.id] || "No remarks generated yet."}
                       </p>
                    </div>
                  </div>

                  {/* Signatures */}
                  <div className="flex justify-between mt-12 pt-8">
                    <div className="text-center w-40">
                      <div className="border-t border-gray-400 pt-2">
                        <p className="font-medium text-sm">Class Teacher</p>
                      </div>
                    </div>
                    <div className="text-center w-40">
                      <div className="border-t border-gray-400 pt-2">
                        <p className="font-medium text-sm">Principal</p>
                      </div>
                    </div>
                    <div className="text-center w-40">
                      <div className="border-t border-gray-400 pt-2">
                        <p className="font-medium text-sm">Parent</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
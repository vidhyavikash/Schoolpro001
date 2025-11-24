import React, { useState, useEffect } from 'react';
import { ClassGrade, Student, Subject, Mark } from '../types';
import { StorageService } from '../services/storage';

interface MarksEntryProps {
  classes: ClassGrade[];
  subjects: Subject[];
  students: Student[];
  allMarks: Mark[];
  refreshData: () => void;
}

export const MarksEntry: React.FC<MarksEntryProps> = ({ classes, subjects, students, allMarks, refreshData }) => {
  const [selectedClass, setSelectedClass] = useState<string>('');
  
  // Local state to hold inputs before saving? 
  // Actually, let's save on blur for better UX, or keep it simple.
  // We will use a local state matrix that initializes from props.

  const filteredStudents = students.filter(s => s.classId === selectedClass);
  const filteredSubjects = subjects.filter(s => s.classId === selectedClass);

  const getMark = (studentId: string, subjectId: string) => {
    const m = allMarks.find(mk => mk.studentId === studentId && mk.subjectId === subjectId);
    return m ? m.score.toString() : '';
  };

  const handleMarkChange = (studentId: string, subjectId: string, val: string) => {
    const numVal = val === '' ? 0 : Number(val);
    if (isNaN(numVal)) return;
    
    StorageService.updateMark(studentId, subjectId, numVal);
    refreshData();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Marks Entry</h2>
        <select
          className="p-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          value={selectedClass}
          onChange={e => setSelectedClass(e.target.value)}
        >
          <option value="">-- Select Class --</option>
          {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {!selectedClass && (
        <div className="text-center py-20 bg-white rounded-xl border border-gray-200 border-dashed">
          <p className="text-gray-500">Please select a class to enter marks.</p>
        </div>
      )}

      {selectedClass && filteredStudents.length === 0 && (
        <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500">No students found in this class. Go to "Management" to add students.</p>
        </div>
      )}

      {selectedClass && filteredStudents.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-50 z-10">
                  Roll No
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider sticky left-16 bg-gray-50 z-10">
                  Student Name
                </th>
                {filteredSubjects.map(sub => (
                  <th key={sub.id} className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {sub.name} <span className="text-gray-400 text-[10px]">({sub.maxMarks})</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStudents.map(student => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 sticky left-0 bg-white">
                    {student.rollNo}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 sticky left-16 bg-white">
                    {student.name}
                  </td>
                  {filteredSubjects.map(sub => {
                    const currentVal = getMark(student.id, sub.id);
                    const max = sub.maxMarks;
                    const isError = Number(currentVal) > max;
                    
                    return (
                      <td key={sub.id} className="px-2 py-2 whitespace-nowrap text-center">
                        <input
                          type="number"
                          min="0"
                          max={sub.maxMarks}
                          className={`w-20 p-2 text-center border rounded-md focus:ring-2 focus:outline-none transition ${isError ? 'border-red-500 bg-red-50 text-red-700' : 'border-gray-300 focus:border-indigo-500'}`}
                          value={currentVal}
                          onChange={(e) => handleMarkChange(student.id, sub.id, e.target.value)}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
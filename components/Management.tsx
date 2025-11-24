import React, { useState } from 'react';
import { ClassGrade, Student, Subject } from '../types';
import { StorageService } from '../services/storage';

interface ManagementProps {
  classes: ClassGrade[];
  subjects: Subject[];
  students: Student[];
  refreshData: () => void;
}

export const Management: React.FC<ManagementProps> = ({ classes, subjects, students, refreshData }) => {
  const [activeTab, setActiveTab] = useState<'students' | 'classes' | 'subjects'>('students');

  // Simple forms state
  const [newClass, setNewClass] = useState('');
  const [newSubject, setNewSubject] = useState<Partial<Subject>>({ maxMarks: 100, passMarks: 35 });
  const [newStudent, setNewStudent] = useState<Partial<Student>>({});

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (newClass) {
      StorageService.addClass({ id: Date.now().toString(), name: newClass });
      setNewClass('');
      refreshData();
    }
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSubject.name && newSubject.classId) {
      StorageService.addSubject({
        id: Date.now().toString(),
        name: newSubject.name,
        maxMarks: newSubject.maxMarks || 100,
        passMarks: newSubject.passMarks || 35,
        classId: newSubject.classId
      });
      setNewSubject({ ...newSubject, name: '' }); 
      refreshData();
    }
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (newStudent.name && newStudent.classId && newStudent.rollNo) {
      StorageService.addStudent({
        id: Date.now().toString(),
        name: newStudent.name,
        rollNo: newStudent.rollNo,
        classId: newStudent.classId,
        parentName: newStudent.parentName || ''
      });
      setNewStudent({ ...newStudent, name: '', rollNo: '', parentName: '' });
      refreshData();
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button onClick={() => setActiveTab('students')} className={`flex-1 py-4 text-center font-medium transition-colors ${activeTab === 'students' ? 'bg-indigo-50 text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:bg-gray-50'}`}>Students</button>
        <button onClick={() => setActiveTab('classes')} className={`flex-1 py-4 text-center font-medium transition-colors ${activeTab === 'classes' ? 'bg-indigo-50 text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:bg-gray-50'}`}>Classes</button>
        <button onClick={() => setActiveTab('subjects')} className={`flex-1 py-4 text-center font-medium transition-colors ${activeTab === 'subjects' ? 'bg-indigo-50 text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:bg-gray-50'}`}>Subjects</button>
      </div>

      <div className="p-6">
        {/* CLASSES TAB */}
        {activeTab === 'classes' && (
          <div className="max-w-4xl mx-auto">
            <h3 className="text-xl font-bold text-gray-800 mb-6">Manage Classes</h3>
            
            <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 mb-8">
              <h4 className="text-sm font-semibold text-gray-500 uppercase mb-4">Add New Class</h4>
              <form onSubmit={handleAddClass} className="flex gap-4">
                <input 
                  type="text" 
                  placeholder="Class Name (e.g. Grade 10-A)" 
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={newClass}
                  onChange={e => setNewClass(e.target.value)}
                  required
                />
                <button type="submit" className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 font-medium">Add Class</button>
              </form>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 font-semibold text-gray-700">Existing Classes</div>
              <ul className="divide-y divide-gray-200">
                {classes.map(c => (
                  <li key={c.id} className="p-4 flex justify-between items-center hover:bg-gray-50">
                    <span className="font-medium text-gray-900">{c.name}</span>
                    <span className="text-xs text-gray-500 font-mono bg-gray-100 px-2 py-1 rounded">ID: {c.id}</span>
                  </li>
                ))}
                {classes.length === 0 && <li className="p-4 text-center text-gray-500">No classes added yet.</li>}
              </ul>
            </div>
          </div>
        )}

        {/* SUBJECTS TAB */}
        {activeTab === 'subjects' && (
          <div>
             <h3 className="text-xl font-bold text-gray-800 mb-6">Manage Subjects</h3>
             
             <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 mb-8">
                <h4 className="text-sm font-semibold text-gray-500 uppercase mb-4">Add New Subject</h4>
                <form onSubmit={handleAddSubject} className="grid grid-cols-1 md:grid-cols-5 gap-4">
                 <select 
                    className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={newSubject.classId || ''}
                    onChange={e => setNewSubject({...newSubject, classId: e.target.value})}
                    required
                 >
                   <option value="">Select Class</option>
                   {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                 </select>
                 <input 
                    type="text" 
                    placeholder="Subject Name" 
                    className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" 
                    value={newSubject.name || ''}
                    onChange={e => setNewSubject({...newSubject, name: e.target.value})}
                    required
                  />
                 <input 
                    type="number" 
                    placeholder="Max Marks" 
                    className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" 
                    value={newSubject.maxMarks || ''}
                    onChange={e => setNewSubject({...newSubject, maxMarks: Number(e.target.value)})}
                    required
                  />
                  <input 
                    type="number" 
                    placeholder="Pass Marks" 
                    className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" 
                    value={newSubject.passMarks || ''}
                    onChange={e => setNewSubject({...newSubject, passMarks: Number(e.target.value)})}
                    required
                  />
                 <button type="submit" className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 font-medium">Add</button>
               </form>
             </div>
             
             <div className="overflow-x-auto border border-gray-200 rounded-lg">
                <table className="min-w-full text-sm text-left text-gray-600">
                  <thead className="bg-gray-100 text-gray-700 uppercase font-bold tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Class</th>
                      <th className="px-6 py-4">Subject</th>
                      <th className="px-6 py-4">Max Marks</th>
                      <th className="px-6 py-4">Pass Marks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {subjects.map(s => {
                      const cls = classes.find(c => c.id === s.classId);
                      return (
                        <tr key={s.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 font-medium text-indigo-600">{cls?.name || 'Unknown'}</td>
                          <td className="px-6 py-4 font-medium text-gray-900">{s.name}</td>
                          <td className="px-6 py-4">{s.maxMarks}</td>
                          <td className="px-6 py-4">{s.passMarks}</td>
                        </tr>
                      );
                    })}
                    {subjects.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-gray-500">No subjects added.</td></tr>}
                  </tbody>
                </table>
             </div>
          </div>
        )}

        {/* STUDENTS TAB */}
        {activeTab === 'students' && (
           <div>
           <h3 className="text-xl font-bold text-gray-800 mb-6">Manage Students</h3>
           
           <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 mb-8">
             <h4 className="text-sm font-semibold text-gray-500 uppercase mb-4">Register New Student</h4>
             <form onSubmit={handleAddStudent} className="grid grid-cols-1 md:grid-cols-5 gap-4">
               <select 
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={newStudent.classId || ''}
                  onChange={e => setNewStudent({...newStudent, classId: e.target.value})}
                  required
               >
                 <option value="">Select Class</option>
                 {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
               </select>
               <input 
                  type="text" 
                  placeholder="Roll No" 
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" 
                  value={newStudent.rollNo || ''}
                  onChange={e => setNewStudent({...newStudent, rollNo: e.target.value})}
                  required
                />
               <input 
                  type="text" 
                  placeholder="Full Name" 
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" 
                  value={newStudent.name || ''}
                  onChange={e => setNewStudent({...newStudent, name: e.target.value})}
                  required
                />
                <input 
                  type="text" 
                  placeholder="Parent Name" 
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" 
                  value={newStudent.parentName || ''}
                  onChange={e => setNewStudent({...newStudent, parentName: e.target.value})}
                />
               <button type="submit" className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 font-medium">Register</button>
             </form>
           </div>
           
           <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="min-w-full text-sm text-left text-gray-600">
                <thead className="bg-gray-100 text-gray-700 uppercase font-bold tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Roll No</th>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Class</th>
                    <th className="px-6 py-4">Parent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {students.map(s => {
                    const cls = classes.find(c => c.id === s.classId);
                    return (
                      <tr key={s.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-mono font-bold text-gray-500">{s.rollNo}</td>
                        <td className="px-6 py-4 font-medium text-gray-900">{s.name}</td>
                        <td className="px-6 py-4 text-indigo-600 font-medium">{cls?.name || 'Unknown'}</td>
                        <td className="px-6 py-4">{s.parentName}</td>
                      </tr>
                    );
                  })}
                  {students.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-gray-500">No students registered.</td></tr>}
                </tbody>
              </table>
           </div>
        </div>
        )}
      </div>
    </div>
  );
};
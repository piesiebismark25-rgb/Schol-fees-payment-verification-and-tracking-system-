import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatGHS } from '../../utils/formatters';
import {
  Users,
  Search,
  UserPlus,
  UploadCloud,
  Download,
  FileText,
  Filter,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Edit,
  Eye
} from 'lucide-react';

export function StudentList() {
  const [students, setStudents] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterProg, setFilterProg] = useState('');
  const [filterLevel, setFilterLevel] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [importStatus, setImportStatus] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);

  // New Student Form
  const [newStudent, setNewStudent] = useState({
    studentId: '',
    fullName: '',
    gender: 'Male',
    email: '',
    phone: '',
    programmeId: '',
    currentLevel: 100,
    admissionYear: '2025'
  });

  const [editFormData, setEditFormData] = useState({
    fullName: '',
    gender: 'Male',
    email: '',
    phone: '',
    programmeId: '',
    currentLevel: 100,
    status: 'active',
    guardianName: '',
    guardianPhone: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (filterProg) params.append('programmeId', filterProg);
      if (filterLevel) params.append('currentLevel', filterLevel);

      const [resStudents, resProgs] = await Promise.all([
        api.getStudents(params.toString()),
        api.getProgrammes()
      ]);

      if (resStudents.success) setStudents(resStudents.students || []);
      if (resProgs.success) {
        setProgrammes(resProgs.programmes || []);
        if (!newStudent.programmeId && resProgs.programmes?.length > 0) {
          setNewStudent(prev => ({ ...prev, programmeId: resProgs.programmes[0]._id || resProgs.programmes[0].id }));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, filterProg, filterLevel]);

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      const res = await api.createStudent(newStudent);
      if (res.success) {
        setShowAddModal(false);
        setNewStudent({
          studentId: '',
          fullName: '',
          gender: 'Male',
          email: '',
          phone: '',
          programmeId: programmes[0]?._id || '',
          currentLevel: 100,
          admissionYear: '2025'
        });
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Failed to create student.');
    }
  };

  const openEditModal = (student) => {
    setSelectedStudent(student);
    setEditFormData({
      fullName: student.fullName || '',
      gender: student.gender || 'Male',
      email: student.email || '',
      phone: student.phone || '',
      programmeId: student.programmeId || '',
      currentLevel: student.currentLevel || 100,
      status: student.status || 'active',
      guardianName: student.guardianName || '',
      guardianPhone: student.guardianPhone || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    if (!selectedStudent) return;
    try {
      const res = await api.updateStudent(selectedStudent._id || selectedStudent.id, editFormData);
      if (res.success) {
        alert('Student details updated successfully.');
        setShowEditModal(false);
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Failed to update student.');
    }
  };

  const openProfileModal = async (student) => {
    setSelectedStudent(student);
    setShowProfileModal(true);
  };

  // Demonstration CSV Importer
  const handleCSVImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target.result;
      const lines = text.split('\n').filter(l => l.trim().length > 0);
      if (lines.length <= 1) {
        alert('CSV file is empty or only contains header.');
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const records = [];

      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map(p => p.trim());
        if (parts.length >= 2) {
          records.push({
            studentId: parts[0],
            fullName: parts[1],
            gender: parts[2] || 'Male',
            email: parts[3] || '',
            phone: parts[4] || '',
            programmeId: programmes[0]?._id || 'general',
            currentLevel: Number(parts[5]) || 100
          });
        }
      }

      try {
        const res = await api.importStudentsCSV(records);
        setImportStatus(res);
        loadData();
      } catch (err) {
        alert(err.message || 'Import failed.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Student Affairs & Registry</span>
          <h2 className="text-2xl font-black text-slate-900 mt-1">Student Directory & Fee Ledgers</h2>
          <p className="text-xs text-slate-500 mt-0.5">Enrolled students, current fee assessments, and verified collections.</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5 text-slate-600" />
            Import CSV
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-md shadow-brand-600/20 transition-all cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add New Student
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student index, full name, or email..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white text-slate-900"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={filterProg}
            onChange={(e) => setFilterProg(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Programmes</option>
            {programmes.map(p => (
              <option key={p._id || p.id} value={p._id || p.id}>{p.name}</option>
            ))}
          </select>

          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Levels</option>
            <option value="100">Level 100</option>
            <option value="200">Level 200</option>
            <option value="300">Level 300</option>
            <option value="400">Level 400</option>
          </select>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Retrieving student profiles..." />
        ) : students.length === 0 ? (
          <EmptyState
            title="No students found"
            description="No student records match your search or filter criteria."
            icon={Users}
            action={
              <button
                onClick={() => { setSearch(''); setFilterProg(''); setFilterLevel(''); }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Index Number</th>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Programme & Level</th>
                  <th className="py-3 px-4 text-right">Total Assessed</th>
                  <th className="py-3 px-4 text-right">Verified Paid</th>
                  <th className="py-3 px-4 text-right">Outstanding</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((st) => (
                  <tr key={st._id || st.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {st.studentId}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900 block">{st.fullName}</span>
                      <span className="text-[11px] text-slate-400">{st.email || st.phone}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-slate-800 font-medium block">{st.programmeName}</span>
                      <span className="text-[11px] text-amber-700 font-semibold bg-amber-50 px-1.5 py-0.5 rounded">
                        Level {st.currentLevel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-700">
                      {formatGHS(st.totalAssessed || 0)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600">
                      {formatGHS(st.totalPaid || 0)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600 text-sm">
                      {formatGHS(st.outstandingBalance || 0)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <StatusBadge status={(st.outstandingBalance || 0) <= 0 && (st.totalAssessed || 0) > 0 ? 'fully_paid' : (st.totalPaid > 0 ? 'partially_paid' : 'unpaid')} />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => openProfileModal(st)}
                          className="p-1.5 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 rounded-lg transition-colors cursor-pointer"
                          title="View Profile Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEditModal(st)}
                          className="p-1.5 bg-slate-100 hover:bg-amber-50 hover:text-amber-700 text-slate-700 rounded-lg transition-colors cursor-pointer"
                          title="Edit Student Info"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <Link
                          to={`/students/${st._id || st.id}/statement`}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 rounded-lg font-semibold flex items-center gap-1 text-[11px]"
                          title="View Official Statement"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Statement
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Student Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Register New Student">
        <form onSubmit={handleAddStudent} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Student Index Number *</label>
              <input
                type="text"
                value={newStudent.studentId}
                onChange={(e) => setNewStudent({ ...newStudent, studentId: e.target.value })}
                placeholder="e.g. KNTC/2025/099"
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Legal Name *</label>
              <input
                type="text"
                value={newStudent.fullName}
                onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })}
                placeholder="e.g. Kofi Asare Mensah"
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Programme of Study *</label>
              <select
                value={newStudent.programmeId}
                onChange={(e) => setNewStudent({ ...newStudent, programmeId: e.target.value })}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
              >
                {programmes.map(p => (
                  <option key={p._id || p.id} value={p._id || p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Academic Level *</label>
              <select
                value={newStudent.currentLevel}
                onChange={(e) => setNewStudent({ ...newStudent, currentLevel: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
              >
                <option value={100}>Level 100</option>
                <option value={200}>Level 200</option>
                <option value={300}>Level 300</option>
                <option value={400}>Level 400</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={newStudent.email}
                onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                placeholder="kofi.mensah@kntc.edu.gh"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={newStudent.phone}
                onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })}
                placeholder="+233 24 123 4567"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-600/20"
            >
              Register Student
            </button>
          </div>
        </form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal isOpen={showImportModal} onClose={() => { setShowImportModal(false); setImportStatus(null); }} title="Import Students from CSV">
        <div className="space-y-4 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <p className="font-bold text-slate-800">CSV Column Format Requirements:</p>
            <p className="font-mono text-[11px] text-slate-600">studentId, fullName, gender, email, phone, level</p>
            <p className="text-slate-500 text-[11px]">Example: KNTC/2025/110, Mary Boateng, Female, mary@kntc.edu.gh, +233241112233, 100</p>
          </div>

          <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:border-brand-500 transition-colors">
            <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="font-bold text-slate-700 mb-1">Upload Student CSV File</p>
            <input
              type="file"
              accept=".csv"
              onChange={handleCSVImport}
              className="text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer"
            />
          </div>

          {importStatus && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {importStatus.message}
              </p>
              {importStatus.results?.errors?.length > 0 && (
                <div className="mt-2 text-[11px] text-rose-700">
                  <p className="font-bold">Errors / Duplicates:</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {importStatus.results.errors.map((e, idx) => (
                      <li key={idx}>Row {e.row} ({e.studentId}): {e.error}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      {/* Edit Student Modal */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Student Profile">
        {selectedStudent && (
          <form onSubmit={handleUpdateStudent} className="space-y-4 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border flex items-center justify-between">
              <div>
                <span className="text-slate-400 font-medium block">Index Number:</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{selectedStudent.studentId}</span>
              </div>
              <StatusBadge status={editFormData.status || 'active'} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={editFormData.fullName}
                  onChange={(e) => setEditFormData({ ...editFormData, fullName: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Gender</label>
                <select
                  value={editFormData.gender}
                  onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Programme *</label>
                <select
                  value={editFormData.programmeId}
                  onChange={(e) => setEditFormData({ ...editFormData, programmeId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {programmes.map(p => (
                    <option key={p._id || p.id} value={p._id || p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Current Academic Level *</label>
                <select
                  value={editFormData.currentLevel}
                  onChange={(e) => setEditFormData({ ...editFormData, currentLevel: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value={100}>Level 100</option>
                  <option value={200}>Level 200</option>
                  <option value={300}>Level 300</option>
                  <option value={400}>Level 400</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={editFormData.phone}
                  onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Guardian Name</label>
                <input
                  type="text"
                  value={editFormData.guardianName}
                  onChange={(e) => setEditFormData({ ...editFormData, guardianName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Guardian Phone</label>
                <input
                  type="text"
                  value={editFormData.guardianPhone}
                  onChange={(e) => setEditFormData({ ...editFormData, guardianPhone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-md shadow-brand-600/20"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* View Student Profile Modal */}
      <Modal isOpen={showProfileModal} onClose={() => setShowProfileModal(false)} title="Student Academic & Fee Profile">
        {selectedStudent && (
          <div className="space-y-4 text-xs">
            <div className="bg-slate-900 text-white p-5 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-amber-400 text-[10px] font-bold uppercase tracking-wider">Level {selectedStudent.currentLevel} • {selectedStudent.programmeName}</span>
                <h3 className="text-lg font-bold mt-0.5">{selectedStudent.fullName}</h3>
                <p className="font-mono text-slate-400 text-xs mt-0.5">{selectedStudent.studentId}</p>
              </div>
              <StatusBadge status={(selectedStudent.outstandingBalance || 0) <= 0 && (selectedStudent.totalAssessed || 0) > 0 ? 'fully_paid' : (selectedStudent.totalPaid > 0 ? 'partially_paid' : 'unpaid')} />
            </div>

            <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border text-center">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Assessed Fees</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{formatGHS(selectedStudent.totalAssessed || 0)}</span>
              </div>
              <div>
                <span className="text-[10px] text-emerald-600 uppercase font-bold block">Verified Paid</span>
                <span className="font-mono font-bold text-emerald-700 text-sm">{formatGHS(selectedStudent.totalPaid || 0)}</span>
              </div>
              <div>
                <span className="text-[10px] text-rose-600 uppercase font-bold block">Balance Due</span>
                <span className="font-mono font-bold text-rose-700 text-sm">{formatGHS(selectedStudent.outstandingBalance || 0)}</span>
              </div>
            </div>

            <div className="space-y-2 border-t pt-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 font-medium block">Email:</span>
                  <span className="font-semibold text-slate-800">{selectedStudent.email || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Phone:</span>
                  <span className="font-semibold text-slate-800">{selectedStudent.phone || '—'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <span className="text-slate-400 font-medium block">Guardian Contact:</span>
                  <span className="font-semibold text-slate-800">{selectedStudent.guardianName || '—'} ({selectedStudent.guardianPhone || '—'})</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Admission Year:</span>
                  <span className="font-semibold text-slate-800">{selectedStudent.admissionYear || '2025'}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t flex justify-end gap-2">
              <Link
                to={`/students/${selectedStudent._id || selectedStudent.id}/statement`}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                View Full Ledger Statement
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}


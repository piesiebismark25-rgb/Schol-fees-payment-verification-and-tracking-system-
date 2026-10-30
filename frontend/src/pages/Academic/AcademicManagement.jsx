import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/ui/Modal';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { formatGHS } from '../../utils/formatters';
import { 
  BookOpen, 
  Layers, 
  PlusCircle, 
  Calendar, 
  Tag, 
  Building, 
  CheckCircle2, 
  Trash2,
  DollarSign
} from 'lucide-react';

export function AcademicManagement() {
  const { hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState('structures'); // 'structures', 'categories', 'programmes', 'years'
  const [feeStructures, setFeeStructures] = useState([]);
  const [feeCategories, setFeeCategories] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Fee Structure Modal
  const [showStructureModal, setShowStructureModal] = useState(false);
  const [newStructure, setNewStructure] = useState({
    name: '',
    academicYearId: '',
    semesterId: '',
    programmeId: '',
    level: 100,
    items: []
  });

  // Add Fee Category Modal
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategory, setNewCategory] = useState({
    name: '',
    code: '',
    description: '',
    isMandatory: true
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [resStructures, resCategories, resProgs, resYears, resSems] = await Promise.all([
        api.getFeeStructures(),
        api.getFeeCategories(),
        api.getProgrammes(),
        api.getAcademicYears(),
        api.getSemesters()
      ]);

      if (resStructures.success) setFeeStructures(resStructures.feeStructures || []);
      if (resCategories.success) setFeeCategories(resCategories.categories || []);
      if (resProgs.success) setProgrammes(resProgs.programmes || []);
      if (resYears.success) setAcademicYears(resYears.academicYears || []);
      if (resSems.success) setSemesters(resSems.semesters || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      const res = await api.createFeeCategory(newCategory);
      if (res.success) {
        setShowCategoryModal(false);
        setNewCategory({ name: '', code: '', description: '', isMandatory: true });
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Failed to create fee category.');
    }
  };

  const handleAddStructure = async (e) => {
    e.preventDefault();
    if (newStructure.items.length === 0) {
      alert('Please add at least one fee component category.');
      return;
    }
    try {
      const res = await api.createFeeStructure(newStructure);
      if (res.success) {
        setShowStructureModal(false);
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Failed to create fee structure.');
    }
  };

  const addItemToStructure = (cat) => {
    if (newStructure.items.some(i => i.feeCategoryId === (cat._id || cat.id))) return;
    setNewStructure(prev => ({
      ...prev,
      items: [
        ...prev.items,
        { feeCategoryId: cat._id || cat.id, categoryName: cat.name, amount: 500 }
      ]
    }));
  };

  const updateItemAmount = (catId, amt) => {
    setNewStructure(prev => ({
      ...prev,
      items: prev.items.map(i => i.feeCategoryId === catId ? { ...i, amount: Number(amt) } : i)
    }));
  };

  const removeItemFromStructure = (catId) => {
    setNewStructure(prev => ({
      ...prev,
      items: prev.items.filter(i => i.feeCategoryId !== catId)
    }));
  };

  const totalCalculated = newStructure.items.reduce((s, it) => s + Number(it.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Institutional Configuration</span>
          <h2 className="text-2xl font-black text-slate-900 mt-1">Academic Calendar & Fee Structures</h2>
          <p className="text-xs text-slate-500 mt-0.5">Configure fee categories, programmes, academic schedules, and approved tuition rates.</p>
        </div>

        {hasRole('super_admin', 'head_of_accounts') && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCategoryModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              <Tag className="w-3.5 h-3.5" />
              Add Fee Category
            </button>
            <button
              onClick={() => {
                setNewStructure({
                  name: '',
                  academicYearId: academicYears[0]?._id || '',
                  semesterId: semesters[0]?._id || '',
                  programmeId: programmes[0]?._id || '',
                  level: 100,
                  items: []
                });
                setShowStructureModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-md shadow-brand-600/20 transition-all cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Create Fee Structure
            </button>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl text-xs font-bold max-w-xl">
        <button
          onClick={() => setActiveTab('structures')}
          className={`flex-1 py-2 rounded-xl transition-all ${activeTab === 'structures' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
        >
          Fee Structures ({feeStructures.length})
        </button>
        <button
          onClick={() => setActiveTab('categories')}
          className={`flex-1 py-2 rounded-xl transition-all ${activeTab === 'categories' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
        >
          Fee Categories ({feeCategories.length})
        </button>
        <button
          onClick={() => setActiveTab('programmes')}
          className={`flex-1 py-2 rounded-xl transition-all ${activeTab === 'programmes' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
        >
          Programmes ({programmes.length})
        </button>
        <button
          onClick={() => setActiveTab('years')}
          className={`flex-1 py-2 rounded-xl transition-all ${activeTab === 'years' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
        >
          Calendar ({academicYears.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner text="Retrieving academic configurations..." />
      ) : activeTab === 'structures' ? (
        /* Fee Structures Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {feeStructures.map((f) => (
            <div key={f._id || f.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                    Level {f.level}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-1">{f.name}</h3>
                  <p className="text-xs text-slate-500 font-medium">{f.programmeName} • {f.semesterName}</p>
                </div>
                <span className="font-mono text-xl font-black text-brand-700">{formatGHS(f.totalAmount)}</span>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs">
                {(f.items || []).map((it, idx) => (
                  <div key={idx} className="flex justify-between text-slate-600">
                    <span>{it.categoryName}</span>
                    <span className="font-mono font-semibold text-slate-800">{formatGHS(it.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === 'categories' ? (
        /* Fee Categories Table */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase">
              <tr>
                <th className="p-3.5">Category Name</th>
                <th className="p-3.5">Code</th>
                <th className="p-3.5">Mandatory</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {feeCategories.map(c => (
                <tr key={c._id || c.id}>
                  <td className="p-3.5 font-bold text-slate-900">{c.name}</td>
                  <td className="p-3.5 font-mono text-brand-700">{c.code}</td>
                  <td className="p-3.5 text-slate-700">{c.isMandatory ? 'Yes (Institutional)' : 'Optional'}</td>
                  <td className="p-3.5 text-emerald-600 font-bold">Active</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'programmes' ? (
        /* Programmes Table */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase">
              <tr>
                <th className="p-3.5">Programme Title</th>
                <th className="p-3.5">Code</th>
                <th className="p-3.5">Department</th>
                <th className="p-3.5">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {programmes.map(p => (
                <tr key={p._id || p.id}>
                  <td className="p-3.5 font-bold text-slate-900">{p.name}</td>
                  <td className="p-3.5 font-mono text-brand-700">{p.code}</td>
                  <td className="p-3.5 text-slate-700">{p.departmentName}</td>
                  <td className="p-3.5 text-slate-700">{p.durationYears} Years (Undergraduate)</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Academic Years */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase">
              <tr>
                <th className="p-3.5">Academic Session</th>
                <th className="p-3.5">Period Dates</th>
                <th className="p-3.5">Current Active Session</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {academicYears.map(y => (
                <tr key={y._id || y.id}>
                  <td className="p-3.5 font-bold text-slate-900">{y.name}</td>
                  <td className="p-3.5 text-slate-700">{y.startDate} to {y.endDate}</td>
                  <td className="p-3.5">
                    {y.isCurrent ? <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">Active Current</span> : 'Archived'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Fee Category Modal */}
      <Modal isOpen={showCategoryModal} onClose={() => setShowCategoryModal(false)} title="Add Fee Category">
        <form onSubmit={handleAddCategory} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Category Name *</label>
            <input
              type="text"
              value={newCategory.name}
              onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
              placeholder="e.g. Science Laboratory Levy"
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Code *</label>
            <input
              type="text"
              value={newCategory.code}
              onChange={(e) => setNewCategory({ ...newCategory, code: e.target.value.toUpperCase() })}
              placeholder="e.g. LAB"
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
            />
          </div>
          <div className="pt-3 border-t flex justify-end gap-2">
            <button type="button" onClick={() => setShowCategoryModal(false)} className="px-4 py-2 bg-slate-100 rounded-xl">Cancel</button>
            <button type="submit" className="px-5 py-2 bg-brand-600 text-white font-bold rounded-xl">Create Category</button>
          </div>
        </form>
      </Modal>

      {/* Add Fee Structure Modal */}
      <Modal isOpen={showStructureModal} onClose={() => setShowStructureModal(false)} title="Define Institutional Fee Structure">
        <form onSubmit={handleAddStructure} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Fee Structure Title *</label>
            <input
              type="text"
              value={newStructure.name}
              onChange={(e) => setNewStructure({ ...newStructure, name: e.target.value })}
              placeholder="e.g. BSc. Computer Science - Level 300 (First Semester)"
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Programme *</label>
              <select
                value={newStructure.programmeId}
                onChange={(e) => setNewStructure({ ...newStructure, programmeId: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                {programmes.map(p => (
                  <option key={p._id || p.id} value={p._id || p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Academic Level *</label>
              <select
                value={newStructure.level}
                onChange={(e) => setNewStructure({ ...newStructure, level: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value={100}>Level 100</option>
                <option value={200}>Level 200</option>
                <option value={300}>Level 300</option>
                <option value={400}>Level 400</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Add Fee Categories to Structure:</label>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {feeCategories.map(cat => (
                <button
                  type="button"
                  key={cat._id || cat.id}
                  onClick={() => addItemToStructure(cat)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 border rounded-lg text-[11px] font-semibold"
                >
                  + {cat.name}
                </button>
              ))}
            </div>

            <div className="border rounded-xl p-3 space-y-2 bg-slate-50">
              <p className="font-bold text-slate-800">Structure Fee Components:</p>
              {newStructure.items.length === 0 ? (
                <p className="text-slate-400 italic">No categories added yet. Click categories above.</p>
              ) : (
                newStructure.items.map(it => (
                  <div key={it.feeCategoryId} className="flex items-center justify-between gap-3 bg-white p-2 rounded-lg border">
                    <span className="font-semibold text-slate-900 flex-1">{it.categoryName}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-400">GH₵</span>
                      <input
                        type="number"
                        min="0"
                        value={it.amount}
                        onChange={(e) => updateItemAmount(it.feeCategoryId, e.target.value)}
                        className="w-24 px-2 py-1 border rounded text-right font-mono font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => removeItemFromStructure(it.feeCategoryId)}
                        className="text-rose-500 hover:text-rose-700 p-1"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))
              )}
              <div className="pt-2 border-t flex justify-between font-bold text-sm text-slate-900">
                <span>Total Fee Amount:</span>
                <span className="font-mono text-brand-600">{formatGHS(totalCalculated)}</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t flex justify-end gap-2">
            <button type="button" onClick={() => setShowStructureModal(false)} className="px-4 py-2 bg-slate-100 rounded-xl">Cancel</button>
            <button type="submit" className="px-5 py-2 bg-brand-600 text-white font-bold rounded-xl shadow-md">Save Structure</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}


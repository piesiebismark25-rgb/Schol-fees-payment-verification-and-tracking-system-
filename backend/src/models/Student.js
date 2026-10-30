import mongoose from 'mongoose';
import { store } from '../config/store.js';
import { isConnectedToMongo } from '../config/db.js';

const studentSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true, uppercase: true, trim: true }, // Index/Student No
  fullName: { type: String, required: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male' },
  email: { type: String, lowercase: true, trim: true },
  phone: { type: String },
  programmeId: { type: String, required: true },
  departmentId: { type: String },
  currentLevel: { type: Number, required: true, enum: [100, 200, 300, 400], default: 100 },
  academicYearId: { type: String },
  admissionYear: { type: String, default: '2025' },
  status: { type: String, enum: ['active', 'graduated', 'suspended', 'deferred'], default: 'active' },
  guardianName: { type: String },
  guardianPhone: { type: String },
  residentialStatus: { type: String, enum: ['Resident', 'Non-Resident'], default: 'Non-Resident' },
  totalAssessed: { type: Number, default: 0 },
  totalPaid: { type: Number, default: 0 },
  outstandingBalance: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export const MongoStudent = mongoose.model('Student', studentSchema);

export const StudentModel = {
  async find(filter = {}) {
    if (isConnectedToMongo()) {
      return await MongoStudent.find(filter);
    }
    return store.find('students', item => {
      for (const k in filter) {
        if (filter[k] !== undefined && item[k] !== filter[k]) return false;
      }
      return true;
    });
  },

  async search(searchTerm = '', filters = {}) {
    const term = searchTerm.toLowerCase().trim();
    if (isConnectedToMongo()) {
      const q = {};
      if (term) {
        q.$or = [
          { studentId: { $regex: term, $options: 'i' } },
          { fullName: { $regex: term, $options: 'i' } },
          { email: { $regex: term, $options: 'i' } }
        ];
      }
      if (filters.programmeId) q.programmeId = filters.programmeId;
      if (filters.currentLevel) q.currentLevel = Number(filters.currentLevel);
      if (filters.status) q.status = filters.status;
      return await MongoStudent.find(q);
    }

    return store.find('students', item => {
      if (filters.programmeId && item.programmeId !== filters.programmeId) return false;
      if (filters.currentLevel && Number(item.currentLevel) !== Number(filters.currentLevel)) return false;
      if (filters.status && item.status !== filters.status) return false;
      if (!term) return true;
      return (
        (item.studentId && item.studentId.toLowerCase().includes(term)) ||
        (item.fullName && item.fullName.toLowerCase().includes(term)) ||
        (item.email && item.email.toLowerCase().includes(term)) ||
        (item.phone && item.phone.includes(term))
      );
    });
  },

  async findById(id) {
    if (isConnectedToMongo()) return await MongoStudent.findById(id);
    return store.findById('students', id);
  },

  async findByStudentId(studentId) {
    const clean = studentId.toUpperCase().trim();
    if (isConnectedToMongo()) return await MongoStudent.findOne({ studentId: clean });
    return store.findOne('students', s => s.studentId && s.studentId.toUpperCase().trim() === clean);
  },

  async create(data) {
    const studentData = {
      ...data,
      studentId: data.studentId.toUpperCase().trim(),
      currentLevel: Number(data.currentLevel) || 100,
      totalAssessed: Number(data.totalAssessed) || 0,
      totalPaid: Number(data.totalPaid) || 0,
      outstandingBalance: Number(data.outstandingBalance) || (Number(data.totalAssessed || 0) - Number(data.totalPaid || 0)),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (isConnectedToMongo()) {
      const doc = new MongoStudent(studentData);
      return await doc.save();
    }
    return store.insert('students', studentData);
  },

  async updateById(id, data) {
    const update = { ...data, updatedAt: new Date().toISOString() };
    if (isConnectedToMongo()) {
      return await MongoStudent.findByIdAndUpdate(id, update, { new: true });
    }
    store.updateById('students', id, update);
    return store.findById('students', id);
  },

  async deleteById(id) {
    if (isConnectedToMongo()) {
      return await MongoStudent.findByIdAndDelete(id);
    }
    return store.deleteById('students', id);
  }
};


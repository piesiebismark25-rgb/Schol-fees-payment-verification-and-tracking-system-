import mongoose from 'mongoose';
import { store } from '../config/store.js';
import { isConnectedToMongo } from '../config/db.js';

// Schemas
const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  code: { type: String, required: true, unique: true, uppercase: true },
  faculty: { type: String, required: true },
  description: { type: String },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  createdAt: { type: Date, default: Date.now }
});

const programmeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  code: { type: String, required: true, unique: true, uppercase: true },
  departmentId: { type: String, required: true },
  durationYears: { type: Number, default: 4 },
  levelRange: { type: [Number], default: [100, 200, 300, 400] },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  createdAt: { type: Date, default: Date.now }
});

const academicYearSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // e.g. "2025/2026"
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  isCurrent: { type: Boolean, default: false },
  status: { type: String, enum: ['active', 'closed', 'upcoming'], default: 'upcoming' },
  createdAt: { type: Date, default: Date.now }
});

const semesterSchema = new mongoose.Schema({
  name: { type: String, required: true }, // "First Semester" or "Second Semester"
  academicYearId: { type: String, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  isCurrent: { type: Boolean, default: false },
  status: { type: String, enum: ['active', 'closed', 'upcoming'], default: 'upcoming' },
  createdAt: { type: Date, default: Date.now }
});

export const MongoDepartment = mongoose.model('Department', departmentSchema);
export const MongoProgramme = mongoose.model('Programme', programmeSchema);
export const MongoAcademicYear = mongoose.model('AcademicYear', academicYearSchema);
export const MongoSemester = mongoose.model('Semester', semesterSchema);

// Helper for unified operations
function createUnifiedModel(collectionName, MongoModel) {
  return {
    async find(filter = {}) {
      if (isConnectedToMongo()) {
        return await MongoModel.find(filter);
      }
      return store.find(collectionName, item => {
        for (const k in filter) {
          if (filter[k] !== undefined && item[k] !== filter[k]) return false;
        }
        return true;
      });
    },
    async findById(id) {
      if (isConnectedToMongo()) return await MongoModel.findById(id);
      return store.findById(collectionName, id);
    },
    async findOne(filter = {}) {
      if (isConnectedToMongo()) return await MongoModel.findOne(filter);
      return store.findOne(collectionName, item => {
        for (const k in filter) {
          if (filter[k] !== undefined && item[k] !== filter[k]) return false;
        }
        return true;
      });
    },
    async create(data) {
      if (isConnectedToMongo()) {
        const doc = new MongoModel(data);
        return await doc.save();
      }
      return store.insert(collectionName, data);
    },
    async updateById(id, data) {
      if (isConnectedToMongo()) {
        return await MongoModel.findByIdAndUpdate(id, data, { new: true });
      }
      store.updateById(collectionName, id, data);
      return store.findById(collectionName, id);
    },
    async deleteById(id) {
      if (isConnectedToMongo()) {
        return await MongoModel.findByIdAndDelete(id);
      }
      return store.deleteById(collectionName, id);
    }
  };
}

export const DepartmentModel = createUnifiedModel('departments', MongoDepartment);
export const ProgrammeModel = createUnifiedModel('programmes', MongoProgramme);
export const AcademicYearModel = createUnifiedModel('academicYears', MongoAcademicYear);
export const SemesterModel = createUnifiedModel('semesters', MongoSemester);


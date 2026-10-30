import mongoose from 'mongoose';
import { store } from '../config/store.js';
import { isConnectedToMongo } from '../config/db.js';

const reconciliationItemSchema = new mongoose.Schema({
  id: { type: String, required: true },
  bankDate: { type: String, required: true },
  bankReference: { type: String, required: true },
  bankDescription: { type: String },
  bankAmount: { type: Number, required: true },
  systemTransactionId: { type: String },
  systemAmount: { type: Number },
  studentIndex: { type: String },
  matchStatus: { 
    type: String, 
    enum: ['matched', 'unmatched_bank', 'unmatched_system', 'amount_mismatch', 'duplicate_reference'],
    required: true 
  },
  resolutionStatus: { 
    type: String, 
    enum: ['pending', 'resolved', 'ignored', 'verified'],
    default: 'pending' 
  },
  resolutionNotes: { type: String },
  resolvedBy: { type: String },
  resolvedAt: { type: Date }
});

const reconciliationBatchSchema = new mongoose.Schema({
  batchNumber: { type: String, required: true, unique: true }, // e.g. "REC-202510-01"
  bankName: { type: String, required: true }, // e.g. "GCB Bank", "Ecobank Ghana"
  accountNumber: { type: String, required: true },
  fileName: { type: String, required: true },
  dateRange: {
    startDate: { type: String },
    endDate: { type: String }
  },
  totalBankRecords: { type: Number, default: 0 },
  totalBankAmount: { type: Number, default: 0 },
  matchedCount: { type: Number, default: 0 },
  matchedAmount: { type: Number, default: 0 },
  discrepancyCount: { type: Number, default: 0 },
  status: { 
    type: String, 
    enum: ['draft', 'pending_approval', 'approved', 'rejected'],
    default: 'pending_approval' 
  },
  items: [reconciliationItemSchema],
  importedBy: { type: String, required: true },
  importedByName: { type: String },
  approvedBy: { type: String },
  approvedByName: { type: String },
  approvalNotes: { type: String },
  approvedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export const MongoReconciliationBatch = mongoose.model('ReconciliationBatch', reconciliationBatchSchema);

export const ReconciliationModel = {
  async find(filter = {}) {
    if (isConnectedToMongo()) return await MongoReconciliationBatch.find(filter).sort({ createdAt: -1 });
    const list = store.find('reconciliations', item => {
      for (const k in filter) {
        if (filter[k] !== undefined && item[k] !== filter[k]) return false;
      }
      return true;
    });
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async findById(id) {
    if (isConnectedToMongo()) return await MongoReconciliationBatch.findById(id);
    return store.findById('reconciliations', id);
  },

  async findByBatchNumber(num) {
    if (isConnectedToMongo()) return await MongoReconciliationBatch.findOne({ batchNumber: num });
    return store.findOne('reconciliations', r => r.batchNumber === num);
  },

  async create(data) {
    const batchObj = {
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (isConnectedToMongo()) {
      const doc = new MongoReconciliationBatch(batchObj);
      return await doc.save();
    }
    return store.insert('reconciliations', batchObj);
  },

  async updateById(id, data) {
    const update = { ...data, updatedAt: new Date().toISOString() };
    if (isConnectedToMongo()) {
      return await MongoReconciliationBatch.findByIdAndUpdate(id, update, { new: true });
    }
    store.updateById('reconciliations', id, update);
    return store.findById('reconciliations', id);
  },

  async deleteById(id) {
    if (isConnectedToMongo()) return await MongoReconciliationBatch.findByIdAndDelete(id);
    return store.deleteById('reconciliations', id);
  }
};


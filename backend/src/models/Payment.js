import mongoose from 'mongoose';
import { store } from '../config/store.js';
import { isConnectedToMongo } from '../config/db.js';

const paymentTransactionSchema = new mongoose.Schema({
  transactionId: { type: String, required: true, unique: true }, // Internal unique
  externalReference: { type: String, required: true }, // Bank slip / MoMo txn ID
  studentId: { type: String, required: true },
  studentIndex: { type: String, required: true },
  studentName: { type: String, required: true },
  invoiceId: { type: String },
  invoiceNumber: { type: String },
  academicYearId: { type: String },
  semesterId: { type: String },
  amount: { type: Number, required: true, min: 0.01 },
  currency: { type: String, default: 'GHS' },
  paymentChannel: { 
    type: String, 
    required: true, 
    enum: ['bank_deposit', 'bank_transfer', 'mobile_money', 'online_card', 'cash_office'] 
  },
  paymentProvider: { type: String, required: true }, // MTN MoMo, Telecel, GCB, Ecobank, etc.
  payerName: { type: String },
  payerPhone: { type: String },
  paymentDate: { type: Date, required: true },
  receivedDate: { type: Date, default: Date.now },
  status: { 
    type: String, 
    required: true, 
    enum: ['initiated', 'pending_verification', 'verified', 'failed', 'rejected', 'reversal_pending', 'reversed', 'refunded'],
    default: 'pending_verification'
  },
  verificationDetails: {
    verifiedBy: { type: String },
    verifiedByName: { type: String },
    verifiedAt: { type: Date },
    method: { type: String, enum: ['bank_api', 'statement_reconciliation', 'manual_slip', 'pos'] },
    source: { type: String },
    notes: { type: String }
  },
  rejectionReason: { type: String },
  reversalDetails: {
    reason: { type: String },
    requestedBy: { type: String },
    requestedAt: { type: Date },
    approvedBy: { type: String },
    approvedAt: { type: Date }
  },
  receiptId: { type: String },
  receiptNumber: { type: String },
  proofDocumentUrl: { type: String }, // uploaded slip/evidence
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const receiptSchema = new mongoose.Schema({
  receiptNumber: { type: String, required: true, unique: true },
  transactionId: { type: String, required: true },
  invoiceId: { type: String },
  invoiceNumber: { type: String },
  studentId: { type: String, required: true },
  studentIndex: { type: String, required: true },
  studentName: { type: String, required: true },
  programmeName: { type: String },
  level: { type: Number },
  academicPeriod: { type: String }, // e.g. "2025/2026 - First Semester"
  amountPaid: { type: Number, required: true },
  currency: { type: String, default: 'GHS' },
  paymentChannel: { type: String, required: true },
  paymentProvider: { type: String, required: true },
  externalReference: { type: String, required: true },
  paymentDate: { type: Date, required: true },
  verificationDate: { type: Date, required: true },
  remainingBalance: { type: Number, required: true },
  generatedBy: { type: String },
  verificationCode: { type: String, required: true }, // hash for verification
  status: { type: String, enum: ['valid', 'reversed', 'refunded'], default: 'valid' },
  createdAt: { type: Date, default: Date.now }
});

export const MongoPaymentTransaction = mongoose.model('PaymentTransaction', paymentTransactionSchema);
export const MongoReceipt = mongoose.model('Receipt', receiptSchema);

export const PaymentModel = {
  async find(filter = {}) {
    if (isConnectedToMongo()) return await MongoPaymentTransaction.find(filter).sort({ createdAt: -1 });
    const list = store.find('payments', item => {
      for (const k in filter) {
        if (filter[k] !== undefined && item[k] !== filter[k]) return false;
      }
      return true;
    });
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async findById(id) {
    if (isConnectedToMongo()) return await MongoPaymentTransaction.findById(id);
    return store.findById('payments', id);
  },

  async findByTransactionId(txnId) {
    if (isConnectedToMongo()) return await MongoPaymentTransaction.findOne({ transactionId: txnId });
    return store.findOne('payments', p => p.transactionId === txnId);
  },

  async findByReference(ref) {
    const clean = ref.trim().toUpperCase();
    if (isConnectedToMongo()) return await MongoPaymentTransaction.findOne({ externalReference: clean });
    return store.findOne('payments', p => p.externalReference && p.externalReference.trim().toUpperCase() === clean);
  },

  async findByStudent(studentId) {
    if (isConnectedToMongo()) return await MongoPaymentTransaction.find({ studentId }).sort({ createdAt: -1 });
    const list = store.find('payments', p => p.studentId === studentId);
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async create(data) {
    const paymentObj = {
      ...data,
      externalReference: data.externalReference ? data.externalReference.trim().toUpperCase() : '',
      amount: Number(data.amount),
      currency: data.currency || 'GHS',
      status: data.status || 'pending_verification',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (isConnectedToMongo()) {
      const doc = new MongoPaymentTransaction(paymentObj);
      return await doc.save();
    }
    return store.insert('payments', paymentObj);
  },

  async updateById(id, data) {
    const update = { ...data, updatedAt: new Date().toISOString() };
    if (isConnectedToMongo()) {
      return await MongoPaymentTransaction.findByIdAndUpdate(id, update, { new: true });
    }
    store.updateById('payments', id, update);
    return store.findById('payments', id);
  },

  async deleteById(id) {
    if (isConnectedToMongo()) return await MongoPaymentTransaction.findByIdAndDelete(id);
    return store.deleteById('payments', id);
  }
};

export const ReceiptModel = {
  async find(filter = {}) {
    if (isConnectedToMongo()) return await MongoReceipt.find(filter).sort({ createdAt: -1 });
    const list = store.find('receipts', item => {
      for (const k in filter) {
        if (filter[k] !== undefined && item[k] !== filter[k]) return false;
      }
      return true;
    });
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async findById(id) {
    if (isConnectedToMongo()) return await MongoReceipt.findById(id);
    return store.findById('receipts', id);
  },

  async findByReceiptNumber(rcpNumber) {
    if (isConnectedToMongo()) return await MongoReceipt.findOne({ receiptNumber: rcpNumber });
    return store.findOne('receipts', r => r.receiptNumber === rcpNumber);
  },

  async findByTransactionId(txnId) {
    if (isConnectedToMongo()) return await MongoReceipt.findOne({ transactionId: txnId });
    return store.findOne('receipts', r => r.transactionId === txnId);
  },

  async findByStudent(studentId) {
    if (isConnectedToMongo()) return await MongoReceipt.find({ studentId }).sort({ createdAt: -1 });
    const list = store.find('receipts', r => r.studentId === studentId);
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async create(data) {
    const receiptObj = {
      ...data,
      currency: data.currency || 'GHS',
      createdAt: new Date().toISOString()
    };
    if (isConnectedToMongo()) {
      const doc = new MongoReceipt(receiptObj);
      return await doc.save();
    }
    return store.insert('receipts', receiptObj);
  },

  async updateById(id, data) {
    if (isConnectedToMongo()) {
      return await MongoReceipt.findByIdAndUpdate(id, data, { new: true });
    }
    store.updateById('receipts', id, data);
    return store.findById('receipts', id);
  }
};


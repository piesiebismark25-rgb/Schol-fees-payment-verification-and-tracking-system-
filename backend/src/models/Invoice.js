import mongoose from 'mongoose';
import { store } from '../config/store.js';
import { isConnectedToMongo } from '../config/db.js';

const invoiceItemSchema = new mongoose.Schema({
  feeCategoryId: { type: String },
  categoryName: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 }
});

const invoiceAdjustmentSchema = new mongoose.Schema({
  type: { type: String, enum: ['scholarship', 'discount', 'waiver', 'penalty', 'correction'], required: true },
  amount: { type: Number, required: true },
  reason: { type: String, required: true },
  approvedBy: { type: String, required: true },
  approvedAt: { type: Date, default: Date.now }
});

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: { type: String, required: true, unique: true }, // e.g. "INV-2025-00101"
  studentId: { type: String, required: true }, // Links to student collection
  studentIndex: { type: String, required: true },
  studentName: { type: String, required: true },
  programmeName: { type: String },
  academicYearId: { type: String, required: true },
  academicYearName: { type: String },
  semesterId: { type: String, required: true },
  semesterName: { type: String },
  level: { type: Number, required: true, enum: [100, 200, 300, 400] },
  feeStructureId: { type: String },
  items: [invoiceItemSchema],
  subtotal: { type: Number, required: true, min: 0 },
  adjustments: [invoiceAdjustmentSchema],
  totalAdjustments: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  amountPaid: { type: Number, default: 0, min: 0 },
  outstandingBalance: { type: Number, required: true },
  currency: { type: String, default: 'GHS' },
  status: { 
    type: String, 
    enum: ['unpaid', 'partially_paid', 'fully_paid', 'overpaid', 'cancelled'], 
    default: 'unpaid' 
  },
  dueDate: { type: Date },
  issuedDate: { type: Date, default: Date.now },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export const MongoInvoice = mongoose.model('Invoice', invoiceSchema);

export const InvoiceModel = {
  async find(filter = {}) {
    if (isConnectedToMongo()) return await MongoInvoice.find(filter);
    return store.find('invoices', item => {
      for (const k in filter) {
        if (filter[k] !== undefined && item[k] !== filter[k]) return false;
      }
      return true;
    });
  },

  async findById(id) {
    if (isConnectedToMongo()) return await MongoInvoice.findById(id);
    return store.findById('invoices', id);
  },

  async findByInvoiceNumber(invNum) {
    if (isConnectedToMongo()) return await MongoInvoice.findOne({ invoiceNumber: invNum });
    return store.findOne('invoices', i => i.invoiceNumber === invNum);
  },

  async findByStudent(studentId) {
    if (isConnectedToMongo()) return await MongoInvoice.find({ studentId });
    return store.find('invoices', i => i.studentId === studentId);
  },

  async create(data) {
    const subtotal = data.items ? data.items.reduce((s, it) => s + Number(it.amount || 0), 0) : Number(data.subtotal || 0);
    const totalAdjustments = data.adjustments ? data.adjustments.reduce((s, a) => s + Number(a.amount || 0), 0) : 0;
    const totalAmount = Math.max(0, subtotal - totalAdjustments);
    const amountPaid = Number(data.amountPaid || 0);
    const outstandingBalance = totalAmount - amountPaid;

    let status = 'unpaid';
    if (amountPaid > 0 && amountPaid < totalAmount) status = 'partially_paid';
    else if (amountPaid >= totalAmount && totalAmount > 0) status = amountPaid > totalAmount ? 'overpaid' : 'fully_paid';
    else if (totalAmount === 0 && amountPaid === 0) status = 'fully_paid';

    const invoiceObj = {
      ...data,
      subtotal,
      totalAdjustments,
      totalAmount,
      amountPaid,
      outstandingBalance,
      status: data.status || status,
      currency: data.currency || 'GHS',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (isConnectedToMongo()) {
      const doc = new MongoInvoice(invoiceObj);
      return await doc.save();
    }
    return store.insert('invoices', invoiceObj);
  },

  async updateById(id, data) {
    const existing = await this.findById(id);
    if (!existing) return null;

    let subtotal = data.items ? data.items.reduce((s, it) => s + Number(it.amount || 0), 0) : (data.subtotal ?? existing.subtotal);
    let adjustments = data.adjustments || existing.adjustments || [];
    let totalAdjustments = adjustments.reduce((s, a) => s + Number(a.amount || 0), 0);
    let totalAmount = Math.max(0, subtotal - totalAdjustments);
    let amountPaid = Number(data.amountPaid !== undefined ? data.amountPaid : existing.amountPaid);
    let outstandingBalance = totalAmount - amountPaid;

    let status = 'unpaid';
    if (amountPaid > 0 && amountPaid < totalAmount) status = 'partially_paid';
    else if (amountPaid >= totalAmount && totalAmount > 0) status = amountPaid > totalAmount ? 'overpaid' : 'fully_paid';
    else if (totalAmount === 0 && amountPaid === 0) status = 'fully_paid';

    const update = {
      ...data,
      subtotal,
      totalAdjustments,
      totalAmount,
      amountPaid,
      outstandingBalance,
      status: data.status || status,
      updatedAt: new Date().toISOString()
    };

    if (isConnectedToMongo()) {
      return await MongoInvoice.findByIdAndUpdate(id, update, { new: true });
    }
    store.updateById('invoices', id, update);
    return store.findById('invoices', id);
  },

  async deleteById(id) {
    if (isConnectedToMongo()) return await MongoInvoice.findByIdAndDelete(id);
    return store.deleteById('invoices', id);
  }
};


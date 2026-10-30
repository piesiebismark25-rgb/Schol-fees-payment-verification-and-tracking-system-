import mongoose from 'mongoose';
import { store } from '../config/store.js';
import { isConnectedToMongo } from '../config/db.js';

const auditLogSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  role: { type: String, required: true },
  action: { type: String, required: true }, // LOGIN, CREATE_STUDENT, VERIFY_PAYMENT, REJECT_PAYMENT, REVERSE_PAYMENT, CREATE_INVOICE, IMPORT_BANK_STATEMENT, RESOLVE_DISCREPANCY, UPDATE_SETTINGS
  resource: { type: String, required: true }, // Student, Payment, Invoice, Reconciliation, User, Settings
  resourceId: { type: String },
  details: { type: String },
  metadata: { type: Object },
  ipAddress: { type: String },
  timestamp: { type: Date, default: Date.now }
});

export const MongoAuditLog = mongoose.model('AuditLog', auditLogSchema);

export const AuditLogModel = {
  async find(filter = {}) {
    if (isConnectedToMongo()) return await MongoAuditLog.find(filter).sort({ timestamp: -1 });
    const list = store.find('auditLogs', item => {
      for (const k in filter) {
        if (filter[k] !== undefined && item[k] !== filter[k]) return false;
      }
      return true;
    });
    return list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  },

  async log({ userId, userName, role, action, resource, resourceId, details, metadata, ipAddress }) {
    const entry = {
      userId: userId || 'system',
      userName: userName || 'System',
      role: role || 'system',
      action,
      resource,
      resourceId: resourceId || '',
      details: details || '',
      metadata: metadata || {},
      ipAddress: ipAddress || '127.0.0.1',
      timestamp: new Date().toISOString()
    };
    if (isConnectedToMongo()) {
      const doc = new MongoAuditLog(entry);
      return await doc.save();
    }
    return store.insert('auditLogs', entry);
  }
};


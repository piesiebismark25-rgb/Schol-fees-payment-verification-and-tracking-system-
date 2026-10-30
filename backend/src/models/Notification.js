import mongoose from 'mongoose';
import { store } from '../config/store.js';
import { isConnectedToMongo } from '../config/db.js';

const notificationSchema = new mongoose.Schema({
  recipientId: { type: String, required: true }, // User id or student id or 'all'
  role: { type: String }, // Optional target role
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['payment_verified', 'receipt_ready', 'payment_rejected', 'balance_reminder', 'reconciliation_alert', 'system_notice'],
    default: 'system_notice' 
  },
  channel: { type: String, enum: ['in_app', 'sms', 'email'], default: 'in_app' },
  status: { type: String, enum: ['unread', 'read'], default: 'unread' },
  referenceId: { type: String }, // Transaction ID, Receipt ID, etc.
  createdAt: { type: Date, default: Date.now }
});

export const MongoNotification = mongoose.model('Notification', notificationSchema);

export const NotificationModel = {
  async find(filter = {}) {
    if (isConnectedToMongo()) return await MongoNotification.find(filter).sort({ createdAt: -1 });
    const list = store.find('notifications', item => {
      for (const k in filter) {
        if (filter[k] !== undefined && item[k] !== filter[k]) return false;
      }
      return true;
    });
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async findForUser(userId, role, studentId) {
    if (isConnectedToMongo()) {
      return await MongoNotification.find({
        $or: [
          { recipientId: userId },
          { recipientId: 'all' },
          { recipientId: studentId },
          { role: role }
        ]
      }).sort({ createdAt: -1 });
    }
    const list = store.find('notifications', n => {
      return n.recipientId === userId || n.recipientId === 'all' || (studentId && n.recipientId === studentId) || (role && n.role === role);
    });
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async create(data) {
    const obj = {
      ...data,
      status: data.status || 'unread',
      createdAt: new Date().toISOString()
    };
    if (isConnectedToMongo()) {
      const doc = new MongoNotification(obj);
      return await doc.save();
    }
    return store.insert('notifications', obj);
  },

  async markAsRead(id) {
    if (isConnectedToMongo()) {
      return await MongoNotification.findByIdAndUpdate(id, { status: 'read' }, { new: true });
    }
    store.updateById('notifications', id, { status: 'read' });
    return store.findById('notifications', id);
  },

  async markAllAsRead(recipientId) {
    if (isConnectedToMongo()) {
      return await MongoNotification.updateMany({ recipientId }, { status: 'read' });
    }
    return store.update('notifications', n => n.recipientId === recipientId, { status: 'read' });
  }
};


import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { store } from '../config/store.js';
import { isConnectedToMongo } from '../config/db.js';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    required: true, 
    enum: ['super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer', 'student', 'auditor'],
    default: 'student'
  },
  phone: { type: String },
  studentId: { type: String }, // Links to student account if role === 'student'
  status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active' },
  lastLogin: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

export const MongoUser = mongoose.model('User', userSchema);

// Unified Model Interface
export const UserModel = {
  async find(filter = {}) {
    if (isConnectedToMongo()) {
      return await MongoUser.find(filter).select('-password');
    }
    return store.find('users', (u) => {
      for (const key in filter) {
        if (filter[key] !== undefined && u[key] !== filter[key]) return false;
      }
      return true;
    }).map(({ password, ...rest }) => rest);
  },

  async findOneWithPassword(filter = {}) {
    if (isConnectedToMongo()) {
      return await MongoUser.findOne(filter);
    }
    return store.findOne('users', (u) => {
      for (const key in filter) {
        if (filter[key] !== undefined && u[key] !== filter[key]) return false;
      }
      return true;
    });
  },

  async findById(id) {
    if (isConnectedToMongo()) {
      return await MongoUser.findById(id).select('-password');
    }
    const user = store.findById('users', id);
    if (!user) return null;
    const { password, ...rest } = user;
    return rest;
  },

  async findByEmail(email) {
    const cleanEmail = email.toLowerCase().trim();
    if (isConnectedToMongo()) {
      return await MongoUser.findOne({ email: cleanEmail }).select('-password');
    }
    const user = store.findOne('users', u => u.email.toLowerCase() === cleanEmail);
    if (!user) return null;
    const { password, ...rest } = user;
    return rest;
  },

  async create(userData) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(userData.password, salt);
    const userObj = {
      ...userData,
      email: userData.email.toLowerCase().trim(),
      password: hashedPassword,
      status: userData.status || 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (isConnectedToMongo()) {
      const doc = new MongoUser(userObj);
      await doc.save();
      const res = doc.toObject();
      delete res.password;
      return res;
    }

    const created = store.insert('users', userObj);
    const { password, ...rest } = created;
    return rest;
  },

  async updateById(id, updateData) {
    if (updateData.password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(updateData.password, salt);
    }
    if (isConnectedToMongo()) {
      return await MongoUser.findByIdAndUpdate(id, updateData, { new: true }).select('-password');
    }
    store.updateById('users', id, updateData);
    const updated = store.findById('users', id);
    if (!updated) return null;
    const { password, ...rest } = updated;
    return rest;
  },

  async verifyPassword(candidate, hash) {
    return await bcrypt.compare(candidate, hash);
  }
};


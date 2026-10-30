import mongoose from 'mongoose';
import { store } from '../config/store.js';
import { isConnectedToMongo } from '../config/db.js';

const feeCategorySchema = new mongoose.Schema({
  name: { type: String, required: true }, // Tuition, Registration, Exam Fee, Medical, SRC, Library
  code: { type: String, required: true, uppercase: true },
  isMandatory: { type: Boolean, default: true },
  description: { type: String },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  createdAt: { type: Date, default: Date.now }
});

const feeStructureItemSchema = new mongoose.Schema({
  feeCategoryId: { type: String, required: true },
  categoryName: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 }
});

const feeStructureSchema = new mongoose.Schema({
  name: { type: String, required: true },
  academicYearId: { type: String, required: true },
  semesterId: { type: String, required: true },
  programmeId: { type: String, required: true },
  level: { type: Number, required: true, enum: [100, 200, 300, 400] },
  currency: { type: String, default: 'GHS' },
  items: [feeStructureItemSchema],
  totalAmount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['active', 'archived'], default: 'active' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export const MongoFeeCategory = mongoose.model('FeeCategory', feeCategorySchema);
export const MongoFeeStructure = mongoose.model('FeeStructure', feeStructureSchema);

export const FeeCategoryModel = {
  async find(filter = {}) {
    if (isConnectedToMongo()) return await MongoFeeCategory.find(filter);
    return store.find('feeCategories', item => {
      for (const k in filter) {
        if (filter[k] !== undefined && item[k] !== filter[k]) return false;
      }
      return true;
    });
  },
  async findById(id) {
    if (isConnectedToMongo()) return await MongoFeeCategory.findById(id);
    return store.findById('feeCategories', id);
  },
  async create(data) {
    if (isConnectedToMongo()) {
      const doc = new MongoFeeCategory(data);
      return await doc.save();
    }
    return store.insert('feeCategories', data);
  },
  async updateById(id, data) {
    if (isConnectedToMongo()) {
      return await MongoFeeCategory.findByIdAndUpdate(id, data, { new: true });
    }
    store.updateById('feeCategories', id, data);
    return store.findById('feeCategories', id);
  },
  async deleteById(id) {
    if (isConnectedToMongo()) {
      return await MongoFeeCategory.findByIdAndDelete(id);
    }
    return store.deleteById('feeCategories', id);
  }
};

export const FeeStructureModel = {
  async find(filter = {}) {
    if (isConnectedToMongo()) return await MongoFeeStructure.find(filter);
    return store.find('feeStructures', item => {
      for (const k in filter) {
        if (filter[k] !== undefined && item[k] !== filter[k]) return false;
      }
      return true;
    });
  },
  async findById(id) {
    if (isConnectedToMongo()) return await MongoFeeStructure.findById(id);
    return store.findById('feeStructures', id);
  },
  async create(data) {
    const totalAmount = data.items ? data.items.reduce((sum, item) => sum + Number(item.amount || 0), 0) : Number(data.totalAmount || 0);
    const itemData = {
      ...data,
      totalAmount,
      currency: data.currency || 'GHS',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (isConnectedToMongo()) {
      const doc = new MongoFeeStructure(itemData);
      return await doc.save();
    }
    return store.insert('feeStructures', itemData);
  },
  async updateById(id, data) {
    if (data.items) {
      data.totalAmount = data.items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    }
    const update = { ...data, updatedAt: new Date().toISOString() };
    if (isConnectedToMongo()) {
      return await MongoFeeStructure.findByIdAndUpdate(id, update, { new: true });
    }
    store.updateById('feeStructures', id, update);
    return store.findById('feeStructures', id);
  },
  async deleteById(id) {
    if (isConnectedToMongo()) {
      return await MongoFeeStructure.findByIdAndDelete(id);
    }
    return store.deleteById('feeStructures', id);
  }
};


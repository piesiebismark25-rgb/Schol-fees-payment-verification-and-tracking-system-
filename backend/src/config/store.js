import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../../data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial state
const initialData = {
  users: [],
  departments: [],
  programmes: [],
  academicYears: [],
  semesters: [],
  feeCategories: [],
  feeStructures: [],
  students: [],
  invoices: [],
  payments: [],
  receipts: [],
  reconciliations: [],
  notifications: [],
  auditLogs: [],
  settings: {
    institutionName: "Kwapong Nursing Training College",
    institutionShortName: "KNTC",
    institutionEmail: "accounts@kntc.edu.gh",
    institutionPhone: "+233 24 456 7890",
    institutionAddress: "P.O. Box 45, Kwapong, Ahafo Region, Ghana",
    currency: "GHS",
    currencySymbol: "GH₵",
    timezone: "Africa/Accra",
    logoUrl: "/logo.jpg",
    receiptPrefix: "KNTC-RCP-",
    invoicePrefix: "KNTC-INV-",
    motto: "Disciplina Opus Et Eventus",
    establishedYear: "2015",
    activeChannels: ["bank_deposit", "bank_transfer", "mobile_money", "online_card"]
  }
};

let db = { ...initialData };

// Load data from file if exists
export function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      db = { ...initialData, ...parsed };
      // Make sure all collections exist
      Object.keys(initialData).forEach(key => {
        if (!db[key]) db[key] = initialData[key];
      });
    } else {
      saveData();
    }
  } catch (err) {
    console.error('[Store] Error reading db.json, using defaults:', err.message);
    db = { ...initialData };
  }
  return db;
}

export function saveData() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Store] Error writing db.json:', err.message);
  }
}

// Helper query methods
export const store = {
  get(collection) {
    if (!db[collection]) db[collection] = [];
    return db[collection];
  },
  find(collection, filterFn = () => true) {
    const list = this.get(collection);
    return Array.isArray(list) ? list.filter(filterFn) : [];
  },
  findOne(collection, filterFn) {
    const list = this.get(collection);
    return Array.isArray(list) ? list.find(filterFn) || null : null;
  },
  findById(collection, id) {
    return this.findOne(collection, item => item._id === id || item.id === id);
  },
  insert(collection, item) {
    if (!db[collection]) db[collection] = [];
    const _id = item._id || (Date.now().toString(36) + Math.random().toString(36).substr(2, 5));
    const newItem = {
      ...item,
      _id,
      id: _id,
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db[collection].push(newItem);
    saveData();
    return newItem;
  },
  update(collection, filterFn, updateData) {
    const list = this.get(collection);
    let updatedCount = 0;
    for (let i = 0; i < list.length; i++) {
      if (filterFn(list[i])) {
        list[i] = {
          ...list[i],
          ...updateData,
          updatedAt: new Date().toISOString()
        };
        updatedCount++;
      }
    }
    if (updatedCount > 0) saveData();
    return updatedCount;
  },
  updateById(collection, id, updateData) {
    return this.update(collection, item => item._id === id || item.id === id, updateData);
  },
  delete(collection, filterFn) {
    if (!db[collection]) return 0;
    const initialLen = db[collection].length;
    db[collection] = db[collection].filter(item => !filterFn(item));
    const deletedCount = initialLen - db[collection].length;
    if (deletedCount > 0) saveData();
    return deletedCount;
  },
  deleteById(collection, id) {
    return this.delete(collection, item => item._id === id || item.id === id);
  },
  getSettings() {
    return db.settings || initialData.settings;
  },
  updateSettings(newSettings) {
    db.settings = { ...db.settings, ...newSettings };
    saveData();
    return db.settings;
  },
  reset(data = initialData) {
    db = { ...data };
    saveData();
    return db;
  }
};

loadData();


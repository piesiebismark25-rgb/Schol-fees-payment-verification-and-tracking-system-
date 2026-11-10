import mongoose from 'mongoose';
import { store } from '../config/store.js';
import { isConnectedToMongo } from '../config/db.js';

const systemSettingSchema = new mongoose.Schema({
  institutionName: { type: String, default: "Kwapong Nursing Training College" },
  institutionShortName: { type: String, default: "KNTC" },
  institutionEmail: { type: String, default: "accounts@kntc.edu.gh" },
  institutionPhone: { type: String, default: "+233 24 456 7890" },
  institutionAddress: { type: String, default: "P.O. Box 45, Kwapong, Ahafo Region, Ghana" },
  currency: { type: String, default: "GHS" },
  currencySymbol: { type: String, default: "GH₵" },
  timezone: { type: String, default: "Africa/Accra" },
  logoUrl: { type: String, default: "/logo.jpg" },
  receiptPrefix: { type: String, default: "KNTC-RCP-" },
  invoicePrefix: { type: String, default: "KNTC-INV-" },
  activeChannels: { 
    type: [String], 
    default: ["bank_deposit", "bank_transfer", "mobile_money", "online_card"] 
  },
  smsProviderConfigured: { type: Boolean, default: false },
  emailServiceConfigured: { type: Boolean, default: false },
  bankIntegrationStatus: { type: String, default: "manual_and_statement_reconciliation" }, // 'manual_and_statement_reconciliation', 'sandbox_tested', 'live'
  updatedAt: { type: Date, default: Date.now }
});

export const MongoSystemSetting = mongoose.model('SystemSetting', systemSettingSchema);

export const SystemSettingModel = {
  async getSettings() {
    if (isConnectedToMongo()) {
      let doc = await MongoSystemSetting.findOne();
      if (!doc) {
        doc = new MongoSystemSetting({});
        await doc.save();
      }
      return doc;
    }
    return store.getSettings();
  },

  async updateSettings(updateData) {
    if (isConnectedToMongo()) {
      let doc = await MongoSystemSetting.findOne();
      if (!doc) {
        doc = new MongoSystemSetting(updateData);
      } else {
        Object.assign(doc, updateData, { updatedAt: new Date() });
      }
      await doc.save();
      return doc;
    }
    return store.updateSettings(updateData);
  }
};


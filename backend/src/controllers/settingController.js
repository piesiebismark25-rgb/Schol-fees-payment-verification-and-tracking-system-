import { SystemSettingModel } from '../models/SystemSetting.js';
import { AuditLogModel } from '../models/AuditLog.js';
import { isConnectedToMongo } from '../config/db.js';

export async function getSettings(req, res, next) {
  try {
    const settings = await SystemSettingModel.getSettings();
    res.json({
      success: true,
      settings,
      systemInfo: {
        databaseType: isConnectedToMongo() ? 'MongoDB (Connected)' : 'Embedded JSON Datastore (Active)',
        serverTime: new Date().toISOString(),
        displayTimezone: settings.timezone || 'Africa/Accra',
        currency: settings.currency || 'GHS',
        version: '1.0.0'
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const updated = await SystemSettingModel.updateSettings(req.body);

    await AuditLogModel.log({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'UPDATE_SYSTEM_SETTINGS',
      resource: 'Settings',
      details: 'Updated institutional configuration and payment settings',
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: 'System settings updated successfully.',
      settings: updated
    });
  } catch (err) {
    next(err);
  }
}

export async function getSystemHealth(req, res, next) {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: isConnectedToMongo() ? 'MongoDB Connected' : 'Embedded Datastore Active'
  });
}


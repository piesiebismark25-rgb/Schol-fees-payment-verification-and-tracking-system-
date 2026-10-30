import { AuditLogModel } from '../models/AuditLog.js';

export async function getAuditLogs(req, res, next) {
  try {
    const { action, resource, search, page = 1, limit = 50 } = req.query;
    let logs = await AuditLogModel.find();

    if (action) logs = logs.filter(l => l.action === action);
    if (resource) logs = logs.filter(l => l.resource === resource);
    if (search) {
      const term = search.toLowerCase();
      logs = logs.filter(l => 
        (l.userName && l.userName.toLowerCase().includes(term)) ||
        (l.details && l.details.toLowerCase().includes(term)) ||
        (l.action && l.action.toLowerCase().includes(term))
      );
    }

    const total = logs.length;
    const startIndex = (page - 1) * limit;
    const paginated = logs.slice(startIndex, startIndex + Number(limit));

    res.json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit) || 1,
      logs: paginated
    });
  } catch (err) {
    next(err);
  }
}


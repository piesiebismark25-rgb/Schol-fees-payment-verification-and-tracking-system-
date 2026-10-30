import { UserModel } from '../models/User.js';
import { AuditLogModel } from '../models/AuditLog.js';

export async function getUsers(req, res, next) {
  try {
    const users = await UserModel.find();
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
}

export async function createUser(req, res, next) {
  try {
    const { name, email, password, role, phone, studentId } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'Name, email, password, and role are required.' });
    }

    const existing = await UserModel.findByEmail(email);
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email is already registered.' });
    }

    const newUser = await UserModel.create({
      name,
      email,
      password,
      role,
      phone,
      studentId
    });

    await AuditLogModel.log({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'CREATE_USER',
      resource: 'User',
      resourceId: newUser._id || newUser.id,
      details: `Created new staff/user account for ${name} with role ${role}`,
      ipAddress: req.ip
    });

    res.status(201).json({ success: true, user: newUser });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req, res, next) {
  try {
    const { id } = req.params;
    const { name, email, role, phone, status, studentId } = req.body;

    const updated = await UserModel.updateById(id, {
      ...(name && { name }),
      ...(email && { email }),
      ...(role && { role }),
      ...(phone !== undefined && { phone }),
      ...(status && { status }),
      ...(studentId !== undefined && { studentId })
    });

    await AuditLogModel.log({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'UPDATE_USER',
      resource: 'User',
      resourceId: id,
      details: `Updated user account ${name || id}`,
      ipAddress: req.ip
    });

    res.json({ success: true, user: updated });
  } catch (err) {
    next(err);
  }
}

export async function toggleUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'active' or 'inactive'

    const updated = await UserModel.updateById(id, { status });

    await AuditLogModel.log({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'TOGGLE_USER_STATUS',
      resource: 'User',
      resourceId: id,
      details: `Changed user status to ${status}`,
      ipAddress: req.ip
    });

    res.json({ success: true, user: updated });
  } catch (err) {
    next(err);
  }
}


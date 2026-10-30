import { UserModel } from '../models/User.js';
import { StudentModel } from '../models/Student.js';
import { AuditLogModel } from '../models/AuditLog.js';
import { generateToken } from '../middleware/authMiddleware.js';

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const userWithPassword = await UserModel.findOneWithPassword({ email: email.toLowerCase().trim() });
    if (!userWithPassword) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (userWithPassword.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Please contact the administrator.' });
    }

    const isMatch = await UserModel.verifyPassword(password, userWithPassword.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Update last login
    await UserModel.updateById(userWithPassword._id || userWithPassword.id, {
      lastLogin: new Date().toISOString()
    });

    // If role is student, fetch student details
    let studentDetails = null;
    if (userWithPassword.role === 'student' && userWithPassword.studentId) {
      studentDetails = await StudentModel.findByStudentId(userWithPassword.studentId);
    }

    const token = generateToken(userWithPassword);

    // Audit log
    await AuditLogModel.log({
      userId: userWithPassword._id || userWithPassword.id,
      userName: userWithPassword.name,
      role: userWithPassword.role,
      action: 'LOGIN',
      resource: 'User',
      resourceId: userWithPassword._id || userWithPassword.id,
      details: `User logged in successfully via web interface`,
      ipAddress: req.ip || req.connection?.remoteAddress
    });

    const userResponse = {
      id: userWithPassword._id || userWithPassword.id,
      name: userWithPassword.name,
      email: userWithPassword.email,
      role: userWithPassword.role,
      phone: userWithPassword.phone,
      studentId: userWithPassword.studentId,
      studentDetails
    };

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: userResponse
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    let studentDetails = null;
    if (req.user.role === 'student' && req.user.studentId) {
      studentDetails = await StudentModel.findByStudentId(req.user.studentId);
    }

    res.json({
      success: true,
      user: {
        id: req.user._id || req.user.id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        phone: req.user.phone,
        studentId: req.user.studentId,
        studentDetails
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new password required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }

    const user = await UserModel.findOneWithPassword({ _id: req.user._id || req.user.id });
    const isMatch = await UserModel.verifyPassword(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    await UserModel.updateById(user._id || user.id, { password: newPassword });

    await AuditLogModel.log({
      userId: user._id || user.id,
      userName: user.name,
      role: user.role,
      action: 'CHANGE_PASSWORD',
      resource: 'User',
      resourceId: user._id || user.id,
      details: 'User changed their password',
      ipAddress: req.ip
    });

    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function requestPasswordReset(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email address required.' });
    }

    const user = await UserModel.findByEmail(email);
    // Don't leak if email exists
    res.json({
      success: true,
      message: 'If this email is registered, password reset instructions have been forwarded to the institutional administrator.'
    });
  } catch (err) {
    next(err);
  }
}


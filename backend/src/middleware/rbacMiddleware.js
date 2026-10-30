export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized. Please sign in.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: `Access denied. Role '${req.user.role}' is not authorized to perform this action.` 
      });
    }

    next();
  };
}

// Student ownership guard: ensure a student user can ONLY view or modify their own records
export function requireOwnershipOrStaff(paramName = 'studentId') {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized.' });
    }

    // Administrative staff can view all records
    const staffRoles = ['super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer', 'auditor'];
    if (staffRoles.includes(req.user.role)) {
      return next();
    }

    // Student can only access their own studentId
    const targetStudentId = req.params[paramName] || req.body[paramName] || req.query[paramName];
    if (req.user.role === 'student') {
      if (req.user.studentId && req.user.studentId.toUpperCase() === targetStudentId?.toUpperCase()) {
        return next();
      }
      return res.status(403).json({ 
        success: false, 
        message: 'Security policy: You can only view or manage your own student records.' 
      });
    }

    return res.status(403).json({ success: false, message: 'Access denied.' });
  };
}


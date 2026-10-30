import express from 'express';
import {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  importStudentsFromCSV,
  getStudentStatement
} from '../controllers/studentController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles, requireOwnershipOrStaff } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer', 'auditor'), getStudents);
router.get('/:id', requireOwnershipOrStaff('id'), getStudentById);
router.get('/:id/statement', requireOwnershipOrStaff('id'), getStudentStatement);
router.post('/', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer'), createStudent);
router.put('/:id', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer'), updateStudent);
router.post('/import-csv', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer'), importStudentsFromCSV);

export default router;


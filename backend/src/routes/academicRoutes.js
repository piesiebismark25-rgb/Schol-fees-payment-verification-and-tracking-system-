import express from 'express';
import { 
  getDepartments, createDepartment, 
  getProgrammes, createProgramme, 
  getAcademicYears, createAcademicYear, 
  getSemesters, createSemester 
} from '../controllers/academicController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

// Departments
router.get('/departments', getDepartments);
router.post('/departments', authorizeRoles('super_admin', 'head_of_accounts'), createDepartment);

// Programmes
router.get('/programmes', getProgrammes);
router.post('/programmes', authorizeRoles('super_admin', 'head_of_accounts'), createProgramme);

// Academic Years
router.get('/academic-years', getAcademicYears);
router.post('/academic-years', authorizeRoles('super_admin', 'head_of_accounts'), createAcademicYear);

// Semesters
router.get('/semesters', getSemesters);
router.post('/semesters', authorizeRoles('super_admin', 'head_of_accounts'), createSemester);

export default router;


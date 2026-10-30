import express from 'express';
import { getDashboardStats, getCollectionReport, getOutstandingFeesReport } from '../controllers/reportController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/dashboard-stats', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer', 'auditor'), getDashboardStats);
router.get('/collections', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer', 'auditor'), getCollectionReport);
router.get('/outstanding', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer', 'auditor'), getOutstandingFeesReport);

export default router;


import express from 'express';
import { getSettings, updateSettings, getSystemHealth } from '../controllers/settingController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.get('/health', getSystemHealth);

router.use(authenticateToken);
router.get('/', getSettings);
router.put('/', authorizeRoles('super_admin'), updateSettings);

export default router;


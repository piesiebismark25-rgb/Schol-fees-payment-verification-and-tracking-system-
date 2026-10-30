import express from 'express';
import { 
  getFeeCategories, createFeeCategory, 
  getFeeStructures, createFeeStructure, updateFeeStructure 
} from '../controllers/feeController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

// Categories
router.get('/categories', getFeeCategories);
router.post('/categories', authorizeRoles('super_admin', 'head_of_accounts'), createFeeCategory);

// Structures
router.get('/structures', getFeeStructures);
router.post('/structures', authorizeRoles('super_admin', 'head_of_accounts'), createFeeStructure);
router.put('/structures/:id', authorizeRoles('super_admin', 'head_of_accounts'), updateFeeStructure);

export default router;


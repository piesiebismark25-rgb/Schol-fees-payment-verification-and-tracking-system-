import express from 'express';
import { 
  getReconciliationBatches, 
  getReconciliationBatchById, 
  processBankStatement, 
  resolveDiscrepancyItem, 
  approveReconciliationBatch 
} from '../controllers/reconciliationController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/batches', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer', 'auditor'), getReconciliationBatches);
router.get('/batches/:id', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer', 'auditor'), getReconciliationBatchById);
router.post('/import', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer'), processBankStatement);
router.post('/batches/:batchId/resolve-item', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer'), resolveDiscrepancyItem);
router.post('/batches/:batchId/approve', authorizeRoles('super_admin', 'head_of_accounts'), approveReconciliationBatch);

export default router;


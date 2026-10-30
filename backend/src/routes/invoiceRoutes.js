import express from 'express';
import { 
  getInvoices, 
  getInvoiceById, 
  createSingleInvoice, 
  generateBatchInvoices, 
  addAdjustment 
} from '../controllers/invoiceController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', getInvoices);
router.get('/:id', getInvoiceById);
router.post('/', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer'), createSingleInvoice);
router.post('/batch', authorizeRoles('super_admin', 'head_of_accounts'), generateBatchInvoices);
router.post('/:id/adjustments', authorizeRoles('super_admin', 'head_of_accounts'), addAdjustment);

export default router;


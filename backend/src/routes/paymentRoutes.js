import express from 'express';
import { 
  getPayments, 
  getPaymentById, 
  recordPayment, 
  verifyPayment, 
  rejectPayment, 
  requestReversal, 
  approveReversal, 
  verifyReceiptCode 
} from '../controllers/paymentController.js';
import { ReceiptModel } from '../models/Payment.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

// Public Receipt Verification (QR scan or verification code)
router.get('/receipts/verify/:code', verifyReceiptCode);

// Protected routes below
router.use(authenticateToken);

router.get('/payments', getPayments);
router.get('/payments/:id', getPaymentById);
router.post('/payments/record', recordPayment);
router.post('/payments/:id/verify', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer'), verifyPayment);
router.post('/payments/:id/reject', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer'), rejectPayment);
router.post('/payments/:id/reversal-request', authorizeRoles('super_admin', 'head_of_accounts', 'accounts_officer'), requestReversal);
router.post('/payments/:id/approve-reversal', authorizeRoles('super_admin', 'head_of_accounts'), approveReversal);

// Receipts listing
router.get('/receipts', async (req, res, next) => {
  try {
    let receipts = await ReceiptModel.find();
    if (req.user.role === 'student' && req.user.studentId) {
      receipts = receipts.filter(r => r.studentIndex?.toUpperCase() === req.user.studentId?.toUpperCase() || r.studentId === req.user.studentId);
    }
    res.json({ success: true, receipts });
  } catch (err) {
    next(err);
  }
});

router.get('/receipts/:id', async (req, res, next) => {
  try {
    const receipt = await ReceiptModel.findById(req.params.id) || await ReceiptModel.findByReceiptNumber(req.params.id);
    if (!receipt) {
      return res.status(404).json({ success: false, message: 'Receipt not found.' });
    }
    if (req.user.role === 'student' && req.user.studentId) {
      if (receipt.studentIndex?.toUpperCase() !== req.user.studentId?.toUpperCase()) {
        return res.status(403).json({ success: false, message: 'Unauthorized.' });
      }
    }
    res.json({ success: true, receipt });
  } catch (err) {
    next(err);
  }
});

export default router;


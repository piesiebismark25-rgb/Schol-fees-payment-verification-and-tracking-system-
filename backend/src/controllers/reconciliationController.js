import { ReconciliationModel } from '../models/Reconciliation.js';
import { PaymentModel, ReceiptModel } from '../models/Payment.js';
import { StudentModel } from '../models/Student.js';
import { InvoiceModel } from '../models/Invoice.js';
import { AuditLogModel } from '../models/AuditLog.js';
import { SystemSettingModel } from '../models/SystemSetting.js';

function generateBatchNumber() {
  const d = new Date();
  const yearMonth = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
  const rand = Math.floor(100 + Math.random() * 900);
  return `REC-${yearMonth}-${rand}`;
}

export async function getReconciliationBatches(req, res, next) {
  try {
    const batches = await ReconciliationModel.find();
    res.json({ success: true, batches });
  } catch (err) {
    next(err);
  }
}

export async function getReconciliationBatchById(req, res, next) {
  try {
    const batch = await ReconciliationModel.findById(req.params.id) || await ReconciliationModel.findByBatchNumber(req.params.id);
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Reconciliation batch not found.' });
    }
    res.json({ success: true, batch });
  } catch (err) {
    next(err);
  }
}

// Process bank statement CSV rows and perform auto-matching
export async function processBankStatement(req, res, next) {
  try {
    const { bankName, accountNumber, fileName, rows } = req.body;

    if (!bankName || !accountNumber || !rows || !Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Bank Name, Account Number, and CSV transaction rows are required.' 
      });
    }

    const batchNumber = generateBatchNumber();
    const systemPayments = await PaymentModel.find();

    // Map system payments by uppercase clean reference
    const systemRefMap = new Map();
    systemPayments.forEach(p => {
      if (p.externalReference) {
        systemRefMap.set(p.externalReference.trim().toUpperCase(), p);
      }
    });

    const items = [];
    let matchedCount = 0;
    let matchedAmount = 0;
    let discrepancyCount = 0;
    let totalBankAmount = 0;
    const seenBankRefs = new Set();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const bankRef = (row.reference || row.Reference || row.txnRef || row.txn_id || `ROW-${i + 1}`).toString().trim().toUpperCase();
      const bankAmount = Math.abs(parseFloat(row.amount || row.Amount || row.credit || 0));
      const bankDate = row.date || row.Date || new Date().toISOString().slice(0, 10);
      const bankDesc = row.description || row.Description || row.particulars || 'Bank Transaction';

      totalBankAmount += bankAmount;

      const isDuplicateInStatement = seenBankRefs.has(bankRef);
      seenBankRefs.add(bankRef);

      const sysMatch = systemRefMap.get(bankRef);

      let matchStatus = 'unmatched_bank';
      let systemTransactionId = null;
      let systemAmount = null;
      let studentIndex = null;

      if (isDuplicateInStatement) {
        matchStatus = 'duplicate_reference';
        discrepancyCount++;
      } else if (sysMatch) {
        systemTransactionId = sysMatch.transactionId;
        systemAmount = sysMatch.amount;
        studentIndex = sysMatch.studentIndex;

        // Check if amounts match within 0.01 tolerance
        if (Math.abs(sysMatch.amount - bankAmount) < 0.01) {
          matchStatus = 'matched';
          matchedCount++;
          matchedAmount += bankAmount;
        } else {
          matchStatus = 'amount_mismatch';
          discrepancyCount++;
        }
      } else {
        matchStatus = 'unmatched_bank';
        discrepancyCount++;
      }

      items.push({
        id: `ITEM-${i + 1}`,
        bankDate,
        bankReference: bankRef,
        bankDescription: bankDesc,
        bankAmount,
        systemTransactionId,
        systemAmount,
        studentIndex,
        matchStatus,
        resolutionStatus: matchStatus === 'matched' ? 'verified' : 'pending',
        resolutionNotes: matchStatus === 'matched' ? 'Exact reference and amount match' : ''
      });
    }

    const newBatch = await ReconciliationModel.create({
      batchNumber,
      bankName,
      accountNumber,
      fileName: fileName || 'bank_statement.csv',
      dateRange: {
        startDate: items[0]?.bankDate || '',
        endDate: items[items.length - 1]?.bankDate || ''
      },
      totalBankRecords: items.length,
      totalBankAmount,
      matchedCount,
      matchedAmount,
      discrepancyCount,
      status: discrepancyCount > 0 ? 'pending_approval' : 'approved',
      items,
      importedBy: req.user?._id || req.user?.id || 'system',
      importedByName: req.user?.name || 'Accounts Staff'
    });

    await AuditLogModel.log({
      userId: req.user?._id || req.user?.id,
      userName: req.user?.name,
      role: req.user?.role,
      action: 'IMPORT_BANK_STATEMENT',
      resource: 'Reconciliation',
      resourceId: newBatch._id || newBatch.id,
      details: `Imported bank statement ${batchNumber} (${bankName}) with ${items.length} records. Matched: ${matchedCount}, Discrepancies: ${discrepancyCount}`,
      ipAddress: req.ip
    });

    res.status(201).json({
      success: true,
      message: `Bank statement imported and reconciled: ${matchedCount} matched, ${discrepancyCount} discrepancies flagged.`,
      batch: newBatch
    });
  } catch (err) {
    next(err);
  }
}

// Resolve an individual discrepancy item in a batch
export async function resolveDiscrepancyItem(req, res, next) {
  try {
    const { batchId } = req.params;
    const { itemId, resolution, notes, linkTransactionId } = req.body;

    const batch = await ReconciliationModel.findById(batchId);
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }

    const itemIndex = batch.items.findIndex(it => it.id === itemId);
    if (itemIndex === -1) {
      return res.status(404).json({ success: false, message: 'Discrepancy item not found.' });
    }

    const item = batch.items[itemIndex];
    item.resolutionStatus = resolution || 'resolved'; // 'resolved', 'ignored', 'verified'
    item.resolutionNotes = notes || '';
    item.resolvedBy = req.user.name;
    item.resolvedAt = new Date().toISOString();

    if (linkTransactionId) {
      item.systemTransactionId = linkTransactionId;
    }

    // Recalculate pending discrepancies
    const remainingDiscrepancies = batch.items.filter(it => it.matchStatus !== 'matched' && it.resolutionStatus === 'pending').length;
    batch.discrepancyCount = remainingDiscrepancies;

    const updated = await ReconciliationModel.updateById(batch._id || batch.id, {
      items: batch.items,
      discrepancyCount: remainingDiscrepancies
    });

    await AuditLogModel.log({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'RESOLVE_DISCREPANCY',
      resource: 'Reconciliation',
      resourceId: batchId,
      details: `Resolved item ${itemId} (${item.bankReference}) with resolution '${resolution}': ${notes}`,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: 'Discrepancy resolved.',
      batch: updated
    });
  } catch (err) {
    next(err);
  }
}

// Head of Accounts approves entire reconciliation batch
export async function approveReconciliationBatch(req, res, next) {
  try {
    const { batchId } = req.params;
    const { notes } = req.body;

    const batch = await ReconciliationModel.findById(batchId);
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }

    const updated = await ReconciliationModel.updateById(batch._id || batch.id, {
      status: 'approved',
      approvedBy: req.user._id || req.user.id,
      approvedByName: req.user.name,
      approvalNotes: notes || 'Approved by Head of Accounts',
      approvedAt: new Date().toISOString()
    });

    await AuditLogModel.log({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'APPROVE_RECONCILIATION_BATCH',
      resource: 'Reconciliation',
      resourceId: batchId,
      details: `Approved reconciliation batch ${batch.batchNumber} (${batch.bankName})`,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: 'Reconciliation batch approved successfully.',
      batch: updated
    });
  } catch (err) {
    next(err);
  }
}


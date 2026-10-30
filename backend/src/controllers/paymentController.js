import crypto from 'crypto';
import { PaymentModel, ReceiptModel } from '../models/Payment.js';
import { InvoiceModel } from '../models/Invoice.js';
import { StudentModel } from '../models/Student.js';
import { NotificationModel } from '../models/Notification.js';
import { AuditLogModel } from '../models/AuditLog.js';
import { SystemSettingModel } from '../models/SystemSetting.js';

function generateTransactionId() {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `TXN-${dateStr}-${rand}`;
}

function generateReceiptNumber(prefix = 'RCP-') {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}${year}-${rand}`;
}

function generateVerificationHash(data) {
  return crypto.createHash('sha256').update(JSON.stringify(data) + Date.now().toString()).digest('hex').substring(0, 16).toUpperCase();
}

export async function getPayments(req, res, next) {
  try {
    const { status, channel, studentId, search, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (channel) filter.paymentChannel = channel;
    if (studentId) filter.studentId = studentId;

    let payments = await PaymentModel.find(filter);

    // If student user, enforce viewing only their payments
    if (req.user.role === 'student' && req.user.studentId) {
      payments = payments.filter(p => p.studentIndex?.toUpperCase() === req.user.studentId?.toUpperCase() || p.studentId === req.user.studentId);
    }

    if (search) {
      const term = search.toLowerCase();
      payments = payments.filter(p => 
        (p.transactionId && p.transactionId.toLowerCase().includes(term)) ||
        (p.externalReference && p.externalReference.toLowerCase().includes(term)) ||
        (p.studentName && p.studentName.toLowerCase().includes(term)) ||
        (p.studentIndex && p.studentIndex.toLowerCase().includes(term))
      );
    }

    const total = payments.length;
    const startIndex = (page - 1) * limit;
    const paginated = payments.slice(startIndex, startIndex + Number(limit));

    res.json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit) || 1,
      payments: paginated
    });
  } catch (err) {
    next(err);
  }
}

export async function getPaymentById(req, res, next) {
  try {
    const payment = await PaymentModel.findById(req.params.id) || await PaymentModel.findByTransactionId(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    if (req.user.role === 'student' && req.user.studentId) {
      if (payment.studentIndex?.toUpperCase() !== req.user.studentId?.toUpperCase()) {
        return res.status(403).json({ success: false, message: 'Unauthorized to view this transaction.' });
      }
    }

    let receipt = null;
    if (payment.receiptId) {
      receipt = await ReceiptModel.findById(payment.receiptId);
    }

    res.json({
      success: true,
      payment,
      receipt
    });
  } catch (err) {
    next(err);
  }
}

// Student or Accounts Officer submits a payment record for verification
export async function recordPayment(req, res, next) {
  try {
    const {
      studentIndex,
      invoiceId,
      amount,
      paymentChannel,
      paymentProvider,
      externalReference,
      paymentDate,
      payerName,
      payerPhone,
      proofDocumentUrl
    } = req.body;

    if (!studentIndex || !amount || !paymentChannel || !paymentProvider || !externalReference) {
      return res.status(400).json({ 
        success: false, 
        message: 'Student Index, Amount, Payment Channel, Provider, and Transaction Reference are required.' 
      });
    }

    const cleanRef = externalReference.trim().toUpperCase();

    // Check duplicate reference
    const duplicate = await PaymentModel.findByReference(cleanRef);
    if (duplicate) {
      return res.status(400).json({ 
        success: false, 
        message: `Transaction reference '${cleanRef}' has already been submitted in transaction ${duplicate.transactionId}. Duplicate references are rejected.` 
      });
    }

    const student = await StudentModel.findByStudentId(studentIndex);
    if (!student) {
      return res.status(404).json({ success: false, message: `Student with Index Number '${studentIndex}' not found.` });
    }

    let targetInvoice = null;
    if (invoiceId) {
      targetInvoice = await InvoiceModel.findById(invoiceId);
    } else {
      // Find latest unpaid or partially paid invoice for student
      const studentInvoices = await InvoiceModel.findByStudent(student._id || student.id);
      targetInvoice = studentInvoices.find(i => i.status === 'unpaid' || i.status === 'partially_paid');
    }

    const transactionId = generateTransactionId();

    const newPayment = await PaymentModel.create({
      transactionId,
      externalReference: cleanRef,
      studentId: student._id || student.id,
      studentIndex: student.studentId,
      studentName: student.fullName,
      invoiceId: targetInvoice ? (targetInvoice._id || targetInvoice.id) : null,
      invoiceNumber: targetInvoice ? targetInvoice.invoiceNumber : null,
      academicYearId: targetInvoice ? targetInvoice.academicYearId : null,
      semesterId: targetInvoice ? targetInvoice.semesterId : null,
      amount: Number(amount),
      currency: 'GHS',
      paymentChannel,
      paymentProvider,
      payerName: payerName || student.fullName,
      payerPhone: payerPhone || student.phone || '',
      paymentDate: paymentDate || new Date().toISOString(),
      receivedDate: new Date().toISOString(),
      status: 'pending_verification',
      proofDocumentUrl: proofDocumentUrl || null
    });

    // Notify Accounts Office
    await NotificationModel.create({
      recipientId: 'all',
      role: 'accounts_officer',
      title: 'New Payment Pending Verification',
      message: `Payment of GHS ${Number(amount).toFixed(2)} submitted by ${student.fullName} (${student.studentId}) via ${paymentProvider}. Ref: ${cleanRef}`,
      type: 'balance_reminder',
      referenceId: transactionId
    });

    await AuditLogModel.log({
      userId: req.user?._id || req.user?.id || 'public-portal',
      userName: req.user?.name || payerName || 'Student Self-Service',
      role: req.user?.role || 'student',
      action: 'SUBMIT_PAYMENT',
      resource: 'Payment',
      resourceId: newPayment._id || newPayment.id,
      details: `Submitted payment of GHS ${amount} via ${paymentProvider} (Ref: ${cleanRef}) for student ${student.studentId}`,
      ipAddress: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Payment recorded and submitted for verification. An electronic receipt will be available once verified by the Accounts Office.',
      payment: newPayment
    });
  } catch (err) {
    next(err);
  }
}

// Authorized Verification of a Payment
export async function verifyPayment(req, res, next) {
  try {
    const { id } = req.params;
    const { method = 'manual_slip', notes = '' } = req.body;

    const payment = await PaymentModel.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    if (payment.status === 'verified') {
      return res.status(400).json({ success: false, message: 'This transaction is already verified.' });
    }

    const student = await StudentModel.findById(payment.studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Associated student record not found.' });
    }

    const settings = await SystemSettingModel.getSettings();
    const receiptNumber = generateReceiptNumber(settings.receiptPrefix || 'RCP-');
    const verificationDate = new Date().toISOString();

    // Update target invoice if attached
    let remainingBalance = 0;
    if (payment.invoiceId) {
      const invoice = await InvoiceModel.findById(payment.invoiceId);
      if (invoice) {
        const newAmountPaid = (invoice.amountPaid || 0) + Number(payment.amount);
        const updatedInvoice = await InvoiceModel.updateById(invoice._id || invoice.id, {
          amountPaid: newAmountPaid
        });
        remainingBalance = updatedInvoice ? updatedInvoice.outstandingBalance : 0;
      }
    } else {
      // Find open invoices and apply payment
      const invoices = await InvoiceModel.findByStudent(student._id || student.id);
      let remainingToApply = Number(payment.amount);
      for (const inv of invoices) {
        if (remainingToApply <= 0) break;
        if (inv.status === 'unpaid' || inv.status === 'partially_paid') {
          const needed = inv.outstandingBalance;
          const payPortion = Math.min(needed, remainingToApply);
          await InvoiceModel.updateById(inv._id || inv.id, {
            amountPaid: (inv.amountPaid || 0) + payPortion
          });
          remainingToApply -= payPortion;
        }
      }
    }

    // Update student aggregates
    const newStudentPaid = (student.totalPaid || 0) + Number(payment.amount);
    const newStudentBalance = Math.max(0, (student.totalAssessed || 0) - newStudentPaid);
    await StudentModel.updateById(student._id || student.id, {
      totalPaid: newStudentPaid,
      outstandingBalance: newStudentBalance
    });

    if (!payment.invoiceId) {
      remainingBalance = newStudentBalance;
    }

    // Generate cryptographic verification code
    const verificationCode = generateVerificationHash({
      receiptNumber,
      transactionId: payment.transactionId,
      studentIndex: student.studentId,
      amount: payment.amount,
      verifiedBy: req.user.name,
      verifiedAt: verificationDate
    });

    // Create Receipt
    const newReceipt = await ReceiptModel.create({
      receiptNumber,
      transactionId: payment.transactionId,
      invoiceId: payment.invoiceId,
      invoiceNumber: payment.invoiceNumber,
      studentId: student._id || student.id,
      studentIndex: student.studentId,
      studentName: student.fullName,
      programmeName: student.programmeName || '',
      level: student.currentLevel,
      academicPeriod: `${payment.academicYearName || '2025/2026'}`,
      amountPaid: payment.amount,
      currency: 'GHS',
      paymentChannel: payment.paymentChannel,
      paymentProvider: payment.paymentProvider,
      externalReference: payment.externalReference,
      paymentDate: payment.paymentDate,
      verificationDate,
      remainingBalance,
      generatedBy: req.user.name,
      verificationCode,
      status: 'valid'
    });

    // Update Payment status to verified
    const updatedPayment = await PaymentModel.updateById(payment._id || payment.id, {
      status: 'verified',
      receiptId: newReceipt._id || newReceipt.id,
      receiptNumber: newReceipt.receiptNumber,
      verificationDetails: {
        verifiedBy: req.user._id || req.user.id,
        verifiedByName: req.user.name,
        verifiedAt: verificationDate,
        method,
        source: 'Accounts Office Portal',
        notes
      }
    });

    // Send student notification
    await NotificationModel.create({
      recipientId: student._id || student.id,
      role: 'student',
      title: 'Payment Verified & Receipt Ready',
      message: `Your payment of GHS ${Number(payment.amount).toFixed(2)} (${payment.externalReference}) has been verified. Official Receipt: ${receiptNumber}.`,
      type: 'payment_verified',
      referenceId: newReceipt.receiptNumber
    });

    await AuditLogModel.log({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'VERIFY_PAYMENT',
      resource: 'Payment',
      resourceId: payment._id || payment.id,
      details: `Verified payment ${payment.transactionId} of GHS ${payment.amount} (Ref: ${payment.externalReference}) for ${student.fullName}. Issued Receipt: ${receiptNumber}`,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: `Payment successfully verified. Receipt ${receiptNumber} generated.`,
      payment: updatedPayment,
      receipt: newReceipt
    });
  } catch (err) {
    next(err);
  }
}

// Reject unverified or fraudulent payment
export async function rejectPayment(req, res, next) {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required.' });
    }

    const payment = await PaymentModel.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    if (payment.status === 'verified') {
      return res.status(400).json({ success: false, message: 'Verified transactions cannot be rejected. Use reversal request instead.' });
    }

    const updated = await PaymentModel.updateById(payment._id || payment.id, {
      status: 'rejected',
      rejectionReason: reason
    });

    // Notify student
    await NotificationModel.create({
      recipientId: payment.studentId,
      role: 'student',
      title: 'Payment Verification Rejected',
      message: `Your submitted payment of GHS ${Number(payment.amount).toFixed(2)} (Ref: ${payment.externalReference}) could not be verified. Reason: ${reason}. Please contact Accounts Office.`,
      type: 'payment_rejected',
      referenceId: payment.transactionId
    });

    await AuditLogModel.log({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'REJECT_PAYMENT',
      resource: 'Payment',
      resourceId: id,
      details: `Rejected payment ${payment.transactionId} (Ref: ${payment.externalReference}). Reason: ${reason}`,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: 'Payment rejected successfully.',
      payment: updated
    });
  } catch (err) {
    next(err);
  }
}

// Request Payment Reversal
export async function requestReversal(req, res, next) {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ success: false, message: 'Reversal reason is required.' });
    }

    const payment = await PaymentModel.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    if (payment.status !== 'verified') {
      return res.status(400).json({ success: false, message: 'Only verified transactions can be requested for reversal.' });
    }

    const updated = await PaymentModel.updateById(payment._id || payment.id, {
      status: 'reversal_pending',
      reversalDetails: {
        reason,
        requestedBy: req.user.name,
        requestedAt: new Date().toISOString()
      }
    });

    // Notify Head of Accounts
    await NotificationModel.create({
      recipientId: 'all',
      role: 'head_of_accounts',
      title: 'Payment Reversal Approval Requested',
      message: `Reversal requested for payment ${payment.transactionId} (GHS ${payment.amount}) by ${req.user.name}. Reason: ${reason}`,
      type: 'reconciliation_alert',
      referenceId: payment.transactionId
    });

    await AuditLogModel.log({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'REQUEST_PAYMENT_REVERSAL',
      resource: 'Payment',
      resourceId: id,
      details: `Requested reversal for ${payment.transactionId}. Reason: ${reason}`,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: 'Reversal request submitted. Awaiting approval from Head of Accounts.',
      payment: updated
    });
  } catch (err) {
    next(err);
  }
}

// Approve Reversal (Head of Accounts or Super Admin)
export async function approveReversal(req, res, next) {
  try {
    const { id } = req.params;
    const { approved = true, notes = '' } = req.body;

    const payment = await PaymentModel.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    if (payment.status !== 'reversal_pending') {
      return res.status(400).json({ success: false, message: 'Payment is not in reversal_pending status.' });
    }

    if (!approved) {
      // Rejection of reversal -> restore verified status
      const restored = await PaymentModel.updateById(payment._id || payment.id, {
        status: 'verified',
        reversalDetails: {
          ...payment.reversalDetails,
          rejectedBy: req.user.name,
          rejectedAt: new Date().toISOString(),
          rejectionNotes: notes
        }
      });
      return res.json({ success: true, message: 'Reversal request rejected. Payment remains verified.', payment: restored });
    }

    // Reversal approved: rollback student balance & invoice
    const student = await StudentModel.findById(payment.studentId);
    if (student) {
      const newPaid = Math.max(0, (student.totalPaid || 0) - payment.amount);
      const newBalance = Math.max(0, (student.outstandingBalance || 0) + payment.amount);
      await StudentModel.updateById(student._id || student.id, {
        totalPaid: newPaid,
        outstandingBalance: newBalance
      });
    }

    if (payment.invoiceId) {
      const invoice = await InvoiceModel.findById(payment.invoiceId);
      if (invoice) {
        const newPaid = Math.max(0, (invoice.amountPaid || 0) - payment.amount);
        await InvoiceModel.updateById(invoice._id || invoice.id, {
          amountPaid: newPaid
        });
      }
    }

    // Invalidate receipt
    if (payment.receiptId) {
      await ReceiptModel.updateById(payment.receiptId, {
        status: 'reversed'
      });
    }

    const reversedPayment = await PaymentModel.updateById(payment._id || payment.id, {
      status: 'reversed',
      reversalDetails: {
        ...payment.reversalDetails,
        approvedBy: req.user.name,
        approvedAt: new Date().toISOString(),
        approvalNotes: notes
      }
    });

    await AuditLogModel.log({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'APPROVE_PAYMENT_REVERSAL',
      resource: 'Payment',
      resourceId: id,
      details: `Approved reversal for payment ${payment.transactionId} of GHS ${payment.amount}`,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: 'Payment reversal approved and student balance adjusted.',
      payment: reversedPayment
    });
  } catch (err) {
    next(err);
  }
}

// Public or Protected verification of receipt
export async function verifyReceiptCode(req, res, next) {
  try {
    const { code } = req.params;
    const receipt = store.findOne('receipts', r => r.verificationCode?.toUpperCase() === code.toUpperCase()) ||
                    await ReceiptModel.findByReceiptNumber(code);

    if (!receipt) {
      return res.status(404).json({ success: false, message: 'Official receipt not found or invalid verification code.' });
    }

    const settings = await SystemSettingModel.getSettings();

    res.json({
      success: true,
      verified: receipt.status === 'valid',
      receipt: {
        receiptNumber: receipt.receiptNumber,
        transactionId: receipt.transactionId,
        studentName: receipt.studentName,
        studentIndex: receipt.studentIndex,
        programmeName: receipt.programmeName,
        level: receipt.level,
        amountPaid: receipt.amountPaid,
        currency: receipt.currency,
        paymentChannel: receipt.paymentChannel,
        paymentProvider: receipt.paymentProvider,
        paymentDate: receipt.paymentDate,
        verificationDate: receipt.verificationDate,
        remainingBalance: receipt.remainingBalance,
        status: receipt.status,
        verificationCode: receipt.verificationCode,
        institution: {
          name: settings.institutionName,
          logo: settings.logoUrl,
          email: settings.institutionEmail,
          phone: settings.institutionPhone,
          address: settings.institutionAddress
        }
      }
    });
  } catch (err) {
    next(err);
  }
}


import { StudentModel } from '../models/Student.js';
import { InvoiceModel } from '../models/Invoice.js';
import { PaymentModel, ReceiptModel } from '../models/Payment.js';
import { ProgrammeModel } from '../models/Academic.js';
import { ReconciliationModel } from '../models/Reconciliation.js';
import { AuditLogModel } from '../models/AuditLog.js';

export async function getDashboardStats(req, res, next) {
  try {
    const students = await StudentModel.find();
    const invoices = await InvoiceModel.find();
    const payments = await PaymentModel.find();
    const programmes = await ProgrammeModel.find();
    const reconciliations = await ReconciliationModel.find();

    // Total Assessed Fees (from non-cancelled invoices)
    const validInvoices = invoices.filter(i => i.status !== 'cancelled');
    const totalAssessed = validInvoices.reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);

    // Verified Payments only
    const verifiedPayments = payments.filter(p => p.status === 'verified');
    const totalVerifiedCollections = verifiedPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

    // Outstanding Balance
    const totalOutstandingBalance = Math.max(0, totalAssessed - totalVerifiedCollections);

    // Student payment statuses
    let fullyPaidCount = 0;
    let partiallyPaidCount = 0;
    let noPaymentCount = 0;

    students.forEach(s => {
      const studentPaid = (s.totalPaid || 0);
      const studentAssessed = (s.totalAssessed || 0);
      if (studentAssessed === 0 && studentPaid === 0) {
        // no bill
        noPaymentCount++;
      } else if (studentPaid >= studentAssessed && studentAssessed > 0) {
        fullyPaidCount++;
      } else if (studentPaid > 0 && studentPaid < studentAssessed) {
        partiallyPaidCount++;
      } else {
        noPaymentCount++;
      }
    });

    // Transaction status counts
    const pendingPayments = payments.filter(p => p.status === 'pending_verification');
    const rejectedPayments = payments.filter(p => p.status === 'rejected');
    const reversedPayments = payments.filter(p => p.status === 'reversed');
    const reversalPendingPayments = payments.filter(p => p.status === 'reversal_pending');

    const pendingAmount = pendingPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

    // Channel breakdown
    const channelDistribution = {};
    verifiedPayments.forEach(p => {
      const ch = p.paymentChannel || 'other';
      channelDistribution[ch] = (channelDistribution[ch] || 0) + Number(p.amount || 0);
    });

    // Programme collections
    const progMap = new Map(programmes.map(pr => [pr._id || pr.id, pr.name]));
    const programmeCollections = {};
    students.forEach(s => {
      const progName = progMap.get(s.programmeId) || s.programmeName || 'General';
      programmeCollections[progName] = (programmeCollections[progName] || 0) + (s.totalPaid || 0);
    });

    // Monthly collections (last 6 months)
    const monthlyCollections = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    verifiedPayments.forEach(p => {
      const d = new Date(p.paymentDate || p.createdAt);
      const monthKey = `${months[d.getMonth()]} ${d.getFullYear()}`;
      monthlyCollections[monthKey] = (monthlyCollections[monthKey] || 0) + Number(p.amount || 0);
    });

    // Recent 10 verified transactions
    const recentVerified = verifiedPayments.slice(0, 8);

    // Recent reconciliation
    const recentReconciliations = reconciliations.slice(0, 5);

    res.json({
      success: true,
      stats: {
        totalAssessed,
        totalVerifiedCollections,
        totalOutstandingBalance,
        totalStudents: students.length,
        fullyPaidCount,
        partiallyPaidCount,
        noPaymentCount,
        pendingPaymentsCount: pendingPayments.length,
        pendingAmount,
        rejectedPaymentsCount: rejectedPayments.length,
        reversedPaymentsCount: reversedPayments.length,
        reversalPendingCount: reversalPendingPayments.length,
        reconciliationBatchesCount: reconciliations.length,
        channelDistribution,
        programmeCollections,
        monthlyCollections,
        recentVerified,
        recentReconciliations
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function getCollectionReport(req, res, next) {
  try {
    const { startDate, endDate, channel, programmeId } = req.query;
    let payments = await PaymentModel.find({ status: 'verified' });

    if (startDate) {
      payments = payments.filter(p => new Date(p.paymentDate) >= new Date(startDate));
    }
    if (endDate) {
      payments = payments.filter(p => new Date(p.paymentDate) <= new Date(endDate + 'T23:59:59.999Z'));
    }
    if (channel) {
      payments = payments.filter(p => p.paymentChannel === channel);
    }

    const totalCollected = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

    res.json({
      success: true,
      totalCollected,
      count: payments.length,
      records: payments
    });
  } catch (err) {
    next(err);
  }
}

export async function getOutstandingFeesReport(req, res, next) {
  try {
    const { level, programmeId } = req.query;
    let students = await StudentModel.find({ status: 'active' });

    if (level) {
      students = students.filter(s => Number(s.currentLevel) === Number(level));
    }
    if (programmeId) {
      students = students.filter(s => s.programmeId === programmeId);
    }

    const withBalance = students
      .filter(s => (s.outstandingBalance || 0) > 0)
      .sort((a, b) => (b.outstandingBalance || 0) - (a.outstandingBalance || 0));

    const totalOutstanding = withBalance.reduce((sum, s) => sum + (s.outstandingBalance || 0), 0);

    res.json({
      success: true,
      totalOutstanding,
      count: withBalance.length,
      students: withBalance
    });
  } catch (err) {
    next(err);
  }
}


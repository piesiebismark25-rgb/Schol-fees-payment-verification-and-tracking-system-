import { InvoiceModel } from '../models/Invoice.js';
import { StudentModel } from '../models/Student.js';
import { FeeStructureModel } from '../models/FeeStructure.js';
import { AcademicYearModel, SemesterModel, ProgrammeModel } from '../models/Academic.js';
import { AuditLogModel } from '../models/AuditLog.js';
import { SystemSettingModel } from '../models/SystemSetting.js';

function generateInvoiceNumber(prefix = 'INV-') {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomStr = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}${dateStr}-${randomStr}`;
}

export async function getInvoices(req, res, next) {
  try {
    const { studentId, academicYearId, semesterId, status, search, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (studentId) filter.studentId = studentId;
    if (academicYearId) filter.academicYearId = academicYearId;
    if (semesterId) filter.semesterId = semesterId;
    if (status) filter.status = status;

    let invoices = await InvoiceModel.find(filter);

    // If student role, restrict to own invoices
    if (req.user.role === 'student' && req.user.studentId) {
      invoices = invoices.filter(inv => inv.studentIndex?.toUpperCase() === req.user.studentId?.toUpperCase() || inv.studentId === req.user.studentId);
    }

    if (search) {
      const term = search.toLowerCase();
      invoices = invoices.filter(inv => 
        (inv.invoiceNumber && inv.invoiceNumber.toLowerCase().includes(term)) ||
        (inv.studentName && inv.studentName.toLowerCase().includes(term)) ||
        (inv.studentIndex && inv.studentIndex.toLowerCase().includes(term))
      );
    }

    // Sort by creation date descending
    invoices.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = invoices.length;
    const startIndex = (page - 1) * limit;
    const paginated = invoices.slice(startIndex, startIndex + Number(limit));

    res.json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit) || 1,
      invoices: paginated
    });
  } catch (err) {
    next(err);
  }
}

export async function getInvoiceById(req, res, next) {
  try {
    const invoice = await InvoiceModel.findById(req.params.id) || await InvoiceModel.findByInvoiceNumber(req.params.id);
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    // Check student ownership
    if (req.user.role === 'student' && req.user.studentId) {
      if (invoice.studentIndex?.toUpperCase() !== req.user.studentId?.toUpperCase()) {
        return res.status(403).json({ success: false, message: 'Unauthorized to view this invoice.' });
      }
    }

    const settings = await SystemSettingModel.getSettings();

    res.json({
      success: true,
      invoice,
      institution: {
        name: settings.institutionName,
        logo: settings.logoUrl,
        email: settings.institutionEmail,
        phone: settings.institutionPhone,
        address: settings.institutionAddress,
        currency: settings.currency,
        currencySymbol: settings.currencySymbol
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function createSingleInvoice(req, res, next) {
  try {
    const { studentId, feeStructureId, academicYearId, semesterId, dueDate, notes, items } = req.body;

    const student = await StudentModel.findById(studentId) || await StudentModel.findByStudentId(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student record not found.' });
    }

    const year = await AcademicYearModel.findById(academicYearId);
    const sem = await SemesterModel.findById(semesterId);

    // Check duplicate
    const existing = await InvoiceModel.find({
      studentId: student._id || student.id,
      academicYearId,
      semesterId,
      status: { $ne: 'cancelled' }
    });

    if (existing.length > 0 && !req.body.allowDuplicate) {
      return res.status(400).json({ 
        success: false, 
        message: `An invoice (${existing[0].invoiceNumber}) has already been generated for this student for ${year?.name || 'this academic year'} - ${sem?.name || 'this semester'}.` 
      });
    }

    let invoiceItems = items;
    let feeStructure = null;
    if (feeStructureId) {
      feeStructure = await FeeStructureModel.findById(feeStructureId);
      if (feeStructure && (!invoiceItems || invoiceItems.length === 0)) {
        invoiceItems = feeStructure.items.map(it => ({
          feeCategoryId: it.feeCategoryId,
          categoryName: it.categoryName,
          amount: it.amount
        }));
      }
    }

    if (!invoiceItems || invoiceItems.length === 0) {
      return res.status(400).json({ success: false, message: 'Fee items must be provided or selected from a fee structure.' });
    }

    const settings = await SystemSettingModel.getSettings();
    const invoiceNumber = generateInvoiceNumber(settings.invoicePrefix || 'INV-');

    const subtotal = invoiceItems.reduce((s, it) => s + Number(it.amount || 0), 0);

    const newInvoice = await InvoiceModel.create({
      invoiceNumber,
      studentId: student._id || student.id,
      studentIndex: student.studentId,
      studentName: student.fullName,
      programmeName: student.programmeName || '',
      academicYearId,
      academicYearName: year ? year.name : '',
      semesterId,
      semesterName: sem ? sem.name : '',
      level: student.currentLevel,
      feeStructureId: feeStructure?._id || feeStructure?.id,
      items: invoiceItems,
      subtotal,
      adjustments: [],
      totalAdjustments: 0,
      totalAmount: subtotal,
      amountPaid: 0,
      outstandingBalance: subtotal,
      currency: 'GHS',
      status: 'unpaid',
      dueDate: dueDate || new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
      notes: notes || 'Standard semester fee bill'
    });

    // Update student's total assessed
    await StudentModel.updateById(student._id || student.id, {
      totalAssessed: (student.totalAssessed || 0) + subtotal,
      outstandingBalance: (student.outstandingBalance || 0) + subtotal
    });

    await AuditLogModel.log({
      userId: req.user?._id || req.user?.id,
      userName: req.user?.name,
      role: req.user?.role,
      action: 'CREATE_INVOICE',
      resource: 'Invoice',
      resourceId: newInvoice._id || newInvoice.id,
      details: `Generated invoice ${invoiceNumber} for ${student.fullName} (${student.studentId}), total GHS ${subtotal}`,
      ipAddress: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Invoice created successfully.',
      invoice: newInvoice
    });
  } catch (err) {
    next(err);
  }
}

export async function generateBatchInvoices(req, res, next) {
  try {
    const { academicYearId, semesterId, programmeId, level } = req.body;
    if (!academicYearId || !semesterId) {
      return res.status(400).json({ success: false, message: 'Academic Year and Semester are required.' });
    }

    // Find applicable fee structure
    const feeStructures = await FeeStructureModel.find({
      academicYearId,
      semesterId,
      ...(programmeId && { programmeId }),
      ...(level && { level: Number(level) })
    });

    if (feeStructures.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'No active Fee Structure found for the selected academic year, semester, programme, and level.' 
      });
    }

    const feeStructure = feeStructures[0];
    const year = await AcademicYearModel.findById(academicYearId);
    const sem = await SemesterModel.findById(semesterId);

    // Find matching students
    const studentFilter = { status: 'active' };
    if (programmeId) studentFilter.programmeId = programmeId;
    if (level) studentFilter.currentLevel = Number(level);

    const students = await StudentModel.find(studentFilter);
    const settings = await SystemSettingModel.getSettings();

    let createdCount = 0;
    let skippedCount = 0;

    for (const student of students) {
      // Check existing
      const existing = await InvoiceModel.find({
        studentId: student._id || student.id,
        academicYearId,
        semesterId,
        status: { $ne: 'cancelled' }
      });

      if (existing.length > 0) {
        skippedCount++;
        continue;
      }

      const invoiceNumber = generateInvoiceNumber(settings.invoicePrefix || 'INV-');
      const invoiceItems = feeStructure.items.map(it => ({
        feeCategoryId: it.feeCategoryId,
        categoryName: it.categoryName,
        amount: it.amount
      }));
      const subtotal = feeStructure.totalAmount;

      await InvoiceModel.create({
        invoiceNumber,
        studentId: student._id || student.id,
        studentIndex: student.studentId,
        studentName: student.fullName,
        academicYearId,
        academicYearName: year ? year.name : '',
        semesterId,
        semesterName: sem ? sem.name : '',
        level: student.currentLevel,
        feeStructureId: feeStructure._id || feeStructure.id,
        items: invoiceItems,
        subtotal,
        adjustments: [],
        totalAdjustments: 0,
        totalAmount: subtotal,
        amountPaid: 0,
        outstandingBalance: subtotal,
        currency: 'GHS',
        status: 'unpaid',
        dueDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
        notes: `Batch fee assessment: ${feeStructure.name}`
      });

      await StudentModel.updateById(student._id || student.id, {
        totalAssessed: (student.totalAssessed || 0) + subtotal,
        outstandingBalance: (student.outstandingBalance || 0) + subtotal
      });

      createdCount++;
    }

    await AuditLogModel.log({
      userId: req.user?._id || req.user?.id,
      userName: req.user?.name,
      role: req.user?.role,
      action: 'BATCH_GENERATE_INVOICES',
      resource: 'Invoice',
      details: `Batch generated ${createdCount} invoices (${skippedCount} already had invoices) for ${feeStructure.name}`,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: `Batch invoicing completed: ${createdCount} invoices created, ${skippedCount} skipped (already billed).`,
      createdCount,
      skippedCount
    });
  } catch (err) {
    next(err);
  }
}

export async function addAdjustment(req, res, next) {
  try {
    const { id } = req.params;
    const { type, amount, reason } = req.body;

    if (!type || !amount || !reason) {
      return res.status(400).json({ success: false, message: 'Adjustment type, amount, and reason are required.' });
    }

    const invoice = await InvoiceModel.findById(id);
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    const adjAmount = Number(amount);
    if (isNaN(adjAmount) || adjAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Adjustment amount must be a positive number.' });
    }

    const currentAdjustments = invoice.adjustments || [];
    currentAdjustments.push({
      type, // 'scholarship', 'discount', 'waiver', 'penalty', 'correction'
      amount: adjAmount,
      reason,
      approvedBy: req.user.name,
      approvedAt: new Date().toISOString()
    });

    const updated = await InvoiceModel.updateById(id, {
      adjustments: currentAdjustments
    });

    // Update student balance
    const student = await StudentModel.findById(invoice.studentId);
    if (student) {
      const newTotalAssessed = Math.max(0, (student.totalAssessed || 0) - adjAmount);
      const newBalance = Math.max(0, (student.outstandingBalance || 0) - adjAmount);
      await StudentModel.updateById(student._id || student.id, {
        totalAssessed: newTotalAssessed,
        outstandingBalance: newBalance
      });
    }

    await AuditLogModel.log({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'ADD_FEE_ADJUSTMENT',
      resource: 'Invoice',
      resourceId: id,
      details: `Approved ${type.toUpperCase()} of GHS ${adjAmount} on invoice ${invoice.invoiceNumber}. Reason: ${reason}`,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: `Adjustment applied successfully. New balance: GHS ${updated.outstandingBalance.toFixed(2)}`,
      invoice: updated
    });
  } catch (err) {
    next(err);
  }
}


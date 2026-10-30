import { StudentModel } from '../models/Student.js';
import { ProgrammeModel, DepartmentModel, AcademicYearModel } from '../models/Academic.js';
import { InvoiceModel } from '../models/Invoice.js';
import { PaymentModel, ReceiptModel } from '../models/Payment.js';
import { AuditLogModel } from '../models/AuditLog.js';

export async function getStudents(req, res, next) {
  try {
    const { search, programmeId, currentLevel, status, page = 1, limit = 50 } = req.query;

    const filters = {};
    if (programmeId) filters.programmeId = programmeId;
    if (currentLevel) filters.currentLevel = currentLevel;
    if (status) filters.status = status;

    let students = await StudentModel.search(search, filters);

    // Populate programme & department names
    const programmes = await ProgrammeModel.find();
    const departments = await DepartmentModel.find();
    const progMap = new Map(programmes.map(p => [p._id || p.id, p]));
    const deptMap = new Map(departments.map(d => [d._id || d.id, d]));

    const enriched = students.map(s => {
      const prog = progMap.get(s.programmeId);
      const dept = prog ? deptMap.get(prog.departmentId) : deptMap.get(s.departmentId);
      return {
        ...s,
        programmeName: prog ? prog.name : s.programmeName || 'General Studies',
        programmeCode: prog ? prog.code : '',
        departmentName: dept ? dept.name : s.departmentName || 'General Academic'
      };
    });

    // Pagination
    const total = enriched.length;
    const startIndex = (page - 1) * limit;
    const paginated = enriched.slice(startIndex, startIndex + Number(limit));

    res.json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit) || 1,
      students: paginated
    });
  } catch (err) {
    next(err);
  }
}

export async function getStudentById(req, res, next) {
  try {
    const student = await StudentModel.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const invoices = await InvoiceModel.findByStudent(student._id || student.id);
    const payments = await PaymentModel.findByStudent(student._id || student.id);
    const receipts = await ReceiptModel.findByStudent(student._id || student.id);
    const programme = await ProgrammeModel.findById(student.programmeId);

    // Calculate real totals
    const totalAssessed = invoices.reduce((s, i) => s + Number(i.totalAmount || 0), 0);
    const totalPaid = payments
      .filter(p => p.status === 'verified')
      .reduce((s, p) => s + Number(p.amount || 0), 0);
    const outstandingBalance = Math.max(0, totalAssessed - totalPaid);

    res.json({
      success: true,
      student: {
        ...student,
        programmeName: programme ? programme.name : 'General Programme',
        totalAssessed,
        totalPaid,
        outstandingBalance
      },
      invoices,
      payments,
      receipts
    });
  } catch (err) {
    next(err);
  }
}

export async function createStudent(req, res, next) {
  try {
    const { studentId, fullName, gender, email, phone, programmeId, currentLevel, admissionYear, guardianName, guardianPhone } = req.body;

    if (!studentId || !fullName || !programmeId || !currentLevel) {
      return res.status(400).json({ success: false, message: 'Student ID, Full Name, Programme, and Level are required.' });
    }

    // Check duplicate
    const existing = await StudentModel.findByStudentId(studentId);
    if (existing) {
      return res.status(400).json({ success: false, message: `Student ID '${studentId}' is already registered.` });
    }

    const newStudent = await StudentModel.create({
      studentId,
      fullName,
      gender: gender || 'Male',
      email: email || '',
      phone: phone || '',
      programmeId,
      currentLevel: Number(currentLevel),
      admissionYear: admissionYear || '2025',
      guardianName: guardianName || '',
      guardianPhone: guardianPhone || '',
      status: 'active'
    });

    await AuditLogModel.log({
      userId: req.user?._id || req.user?.id,
      userName: req.user?.name,
      role: req.user?.role,
      action: 'CREATE_STUDENT',
      resource: 'Student',
      resourceId: newStudent._id || newStudent.id,
      details: `Created new student record for ${fullName} (${studentId})`,
      ipAddress: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      student: newStudent
    });
  } catch (err) {
    next(err);
  }
}

export async function updateStudent(req, res, next) {
  try {
    const { id } = req.params;
    const student = await StudentModel.findById(id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const updated = await StudentModel.updateById(id, req.body);

    await AuditLogModel.log({
      userId: req.user?._id || req.user?.id,
      userName: req.user?.name,
      role: req.user?.role,
      action: 'UPDATE_STUDENT',
      resource: 'Student',
      resourceId: id,
      details: `Updated student record for ${student.fullName} (${student.studentId})`,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: 'Student updated successfully.',
      student: updated
    });
  } catch (err) {
    next(err);
  }
}

export async function importStudentsFromCSV(req, res, next) {
  try {
    const { records } = req.body; // Array of student objects passed from frontend parsed CSV
    if (!records || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid records provided in CSV data.' });
    }

    const results = {
      imported: 0,
      skipped: 0,
      errors: []
    };

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const rowNum = i + 2;

      if (!row.studentId || !row.fullName) {
        results.errors.push({ row: rowNum, studentId: row.studentId || 'N/A', error: 'Missing Student ID or Full Name' });
        results.skipped++;
        continue;
      }

      const existing = await StudentModel.findByStudentId(row.studentId);
      if (existing) {
        results.errors.push({ row: rowNum, studentId: row.studentId, error: 'Duplicate student ID already in system' });
        results.skipped++;
        continue;
      }

      await StudentModel.create({
        studentId: row.studentId,
        fullName: row.fullName,
        gender: row.gender || 'Male',
        email: row.email || '',
        phone: row.phone || '',
        programmeId: row.programmeId || 'general',
        currentLevel: Number(row.currentLevel) || 100,
        admissionYear: row.admissionYear || '2025',
        status: 'active'
      });

      results.imported++;
    }

    await AuditLogModel.log({
      userId: req.user?._id || req.user?.id,
      userName: req.user?.name,
      role: req.user?.role,
      action: 'IMPORT_STUDENTS_CSV',
      resource: 'Student',
      details: `Imported ${results.imported} students, skipped ${results.skipped} duplicates/errors`,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: `CSV import completed: ${results.imported} imported, ${results.skipped} skipped.`,
      results
    });
  } catch (err) {
    next(err);
  }
}

export async function getStudentStatement(req, res, next) {
  try {
    const student = await StudentModel.findById(req.params.id) || await StudentModel.findByStudentId(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student record not found.' });
    }

    const invoices = await InvoiceModel.findByStudent(student._id || student.id);
    const payments = await PaymentModel.findByStudent(student._id || student.id);
    const receipts = await ReceiptModel.findByStudent(student._id || student.id);
    const programme = await ProgrammeModel.findById(student.programmeId);

    // Build timeline ledger
    const ledger = [];

    // Add Invoices (Debits)
    invoices.forEach(inv => {
      ledger.push({
        date: inv.issuedDate || inv.createdAt,
        type: 'INVOICE',
        reference: inv.invoiceNumber,
        description: `Fee Assessment: ${inv.semesterName || 'Semester Fees'} (Level ${inv.level})`,
        debit: inv.totalAmount,
        credit: 0
      });

      if (inv.adjustments && inv.adjustments.length > 0) {
        inv.adjustments.forEach(adj => {
          ledger.push({
            date: adj.approvedAt,
            type: 'ADJUSTMENT',
            reference: inv.invoiceNumber,
            description: `Approved ${adj.type.toUpperCase()}: ${adj.reason}`,
            debit: 0,
            credit: adj.amount
          });
        });
      }
    });

    // Add Verified Payments (Credits)
    payments.filter(p => p.status === 'verified').forEach(p => {
      ledger.push({
        date: p.verificationDetails?.verifiedAt || p.paymentDate,
        type: 'PAYMENT',
        reference: p.externalReference || p.transactionId,
        description: `Verified Payment via ${p.paymentProvider} (${p.paymentChannel.replace('_', ' ').toUpperCase()})`,
        debit: 0,
        credit: p.amount
      });
    });

    // Sort chronologically
    ledger.sort((a, b) => new Date(a.date) - new Date(b.date));

    // Calculate running balance
    let runningBalance = 0;
    const ledgerWithBalance = ledger.map(entry => {
      runningBalance += (entry.debit - entry.credit);
      return {
        ...entry,
        balance: runningBalance
      };
    });

    const totalDebits = ledger.reduce((s, it) => s + it.debit, 0);
    const totalCredits = ledger.reduce((s, it) => s + it.credit, 0);
    const closingBalance = Math.max(0, totalDebits - totalCredits);

    res.json({
      success: true,
      statement: {
        student: {
          id: student._id || student.id,
          studentId: student.studentId,
          fullName: student.fullName,
          programme: programme ? programme.name : 'General Programme',
          level: student.currentLevel,
          phone: student.phone,
          email: student.email
        },
        currency: 'GHS',
        generatedAt: new Date().toISOString(),
        totalAssessed: totalDebits,
        totalPaid: totalCredits,
        closingBalance,
        ledger: ledgerWithBalance,
        receipts
      }
    });
  } catch (err) {
    next(err);
  }
}


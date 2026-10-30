import { UserModel } from '../models/User.js';
import { DepartmentModel, ProgrammeModel, AcademicYearModel, SemesterModel } from '../models/Academic.js';
import { FeeCategoryModel, FeeStructureModel } from '../models/FeeStructure.js';
import { StudentModel } from '../models/Student.js';
import { InvoiceModel } from '../models/Invoice.js';
import { PaymentModel, ReceiptModel } from '../models/Payment.js';
import { ReconciliationModel } from '../models/Reconciliation.js';
import { NotificationModel } from '../models/Notification.js';
import { AuditLogModel } from '../models/AuditLog.js';
import { store } from '../config/store.js';

export async function runSeedIfNeeded() {
  const users = await UserModel.find();
  if (users.length > 0) {
    console.log('[Seed] Database already initialized with users. Skipping auto-seed.');
    return;
  }
  console.log('[Seed] Database is empty. Seeding initial demonstration data for Ghanaian Tertiary Institution...');
  await seedDatabase();
}

export async function seedDatabase() {
  console.log('[Seed] Resetting and seeding fresh data...');

  // 1. Academic Structure
  const csDept = await DepartmentModel.create({
    name: 'Department of Computer Science & Information Technology',
    code: 'CSIT',
    faculty: 'Faculty of Computing & Mathematical Sciences',
    description: 'Undergraduate and postgraduate technology programmes'
  });

  const busDept = await DepartmentModel.create({
    name: 'Department of Accounting & Finance',
    code: 'ACCT',
    faculty: 'Business School',
    description: 'Accounting, banking, and commerce education'
  });

  const nurseDept = await DepartmentModel.create({
    name: 'Department of Nursing & Midwifery',
    code: 'NURS',
    faculty: 'Faculty of Health and Allied Sciences',
    description: 'Professional healthcare training'
  });

  // Programmes
  const bscCS = await ProgrammeModel.create({
    name: 'BSc. Computer Science',
    code: 'BCS',
    departmentId: csDept._id || csDept.id,
    durationYears: 4,
    levelRange: [100, 200, 300, 400]
  });

  const bscIT = await ProgrammeModel.create({
    name: 'BSc. Information Technology',
    code: 'BIT',
    departmentId: csDept._id || csDept.id,
    durationYears: 4,
    levelRange: [100, 200, 300, 400]
  });

  const bscAcc = await ProgrammeModel.create({
    name: 'BSc. Accounting & Finance',
    code: 'BAF',
    departmentId: busDept._id || busDept.id,
    durationYears: 4,
    levelRange: [100, 200, 300, 400]
  });

  const bscNurse = await ProgrammeModel.create({
    name: 'BSc. Nursing',
    code: 'BNR',
    departmentId: nurseDept._id || nurseDept.id,
    durationYears: 4,
    levelRange: [100, 200, 300, 400]
  });

  // Academic Year & Semesters
  const acadYear = await AcademicYearModel.create({
    name: '2025/2026 Academic Year',
    startDate: '2025-09-01',
    endDate: '2026-06-30',
    isCurrent: true,
    status: 'active'
  });

  const sem1 = await SemesterModel.create({
    name: 'First Semester',
    academicYearId: acadYear._id || acadYear.id,
    startDate: '2025-09-01',
    endDate: '2026-01-31',
    isCurrent: true,
    status: 'active'
  });

  const sem2 = await SemesterModel.create({
    name: 'Second Semester',
    academicYearId: acadYear._id || acadYear.id,
    startDate: '2026-02-15',
    endDate: '2026-06-30',
    isCurrent: false,
    status: 'upcoming'
  });

  // Fee Categories
  const catTuition = await FeeCategoryModel.create({ name: 'Academic Tuition Fee', code: 'TUIT', isMandatory: true });
  const catExam = await FeeCategoryModel.create({ name: 'Examination Levy', code: 'EXAM', isMandatory: true });
  const catReg = await FeeCategoryModel.create({ name: 'Matriculation & Registration', code: 'REG', isMandatory: true });
  const catLibrary = await FeeCategoryModel.create({ name: 'ICT & Library Facility Fee', code: 'LIB', isMandatory: true });
  const catSRC = await FeeCategoryModel.create({ name: 'SRC & Student Union Dues', code: 'SRC', isMandatory: true });
  const catMedical = await FeeCategoryModel.create({ name: 'Campus Health & Medical Retainer', code: 'MED', isMandatory: true });

  // Fee Structure (e.g. BSc Computer Science Level 100 First Sem: GHS 4,500.00)
  const feeStructureCS100 = await FeeStructureModel.create({
    name: 'BSc. Computer Science - Level 100 (First Semester)',
    academicYearId: acadYear._id || acadYear.id,
    semesterId: sem1._id || sem1.id,
    programmeId: bscCS._id || bscCS.id,
    level: 100,
    currency: 'GHS',
    items: [
      { feeCategoryId: catTuition._id || catTuition.id, categoryName: 'Academic Tuition Fee', amount: 3200 },
      { feeCategoryId: catExam._id || catExam.id, categoryName: 'Examination Levy', amount: 450 },
      { feeCategoryId: catReg._id || catReg.id, categoryName: 'Matriculation & Registration', amount: 350 },
      { feeCategoryId: catLibrary._id || catLibrary.id, categoryName: 'ICT & Library Facility Fee', amount: 300 },
      { feeCategoryId: catSRC._id || catSRC.id, categoryName: 'SRC & Student Union Dues', amount: 120 },
      { feeCategoryId: catMedical._id || catMedical.id, categoryName: 'Campus Health & Medical Retainer', amount: 80 }
    ],
    totalAmount: 4500,
    status: 'active'
  });

  // Fee Structure for Level 200 (GHS 3,900.00)
  const feeStructureCS200 = await FeeStructureModel.create({
    name: 'BSc. Computer Science - Level 200 (First Semester)',
    academicYearId: acadYear._id || acadYear.id,
    semesterId: sem1._id || sem1.id,
    programmeId: bscCS._id || bscCS.id,
    level: 200,
    currency: 'GHS',
    items: [
      { feeCategoryId: catTuition._id || catTuition.id, categoryName: 'Academic Tuition Fee', amount: 2950 },
      { feeCategoryId: catExam._id || catExam.id, categoryName: 'Examination Levy', amount: 450 },
      { feeCategoryId: catLibrary._id || catLibrary.id, categoryName: 'ICT & Library Facility Fee', amount: 300 },
      { feeCategoryId: catSRC._id || catSRC.id, categoryName: 'SRC & Student Union Dues', amount: 120 },
      { feeCategoryId: catMedical._id || catMedical.id, categoryName: 'Campus Health & Medical Retainer', amount: 80 }
    ],
    totalAmount: 3900,
    status: 'active'
  });

  // 2. Demonstration Students
  const student1 = await StudentModel.create({
    studentId: 'AMIT/2025/001',
    fullName: 'Kwame Mensah Boakye',
    gender: 'Male',
    email: 'kwame.mensah@amit.edu.gh',
    phone: '+233 24 411 2233',
    programmeId: bscCS._id || bscCS.id,
    currentLevel: 100,
    admissionYear: '2025',
    status: 'active',
    guardianName: 'Nana Boakye Mensah',
    guardianPhone: '+233 20 811 9900',
    totalAssessed: 4500,
    totalPaid: 4500,
    outstandingBalance: 0
  });

  const student2 = await StudentModel.create({
    studentId: 'AMIT/2025/002',
    fullName: 'Akosua Serwaa Frimpong',
    gender: 'Female',
    email: 'akosua.frimpong@amit.edu.gh',
    phone: '+233 50 123 4567',
    programmeId: bscCS._id || bscCS.id,
    currentLevel: 100,
    admissionYear: '2025',
    status: 'active',
    guardianName: 'Dr. Kwabena Frimpong',
    guardianPhone: '+233 24 900 1122',
    totalAssessed: 4500,
    totalPaid: 2500,
    outstandingBalance: 2000
  });

  const student3 = await StudentModel.create({
    studentId: 'AMIT/2025/003',
    fullName: 'Emmanuel Kofi Boateng',
    gender: 'Male',
    email: 'emmanuel.boateng@amit.edu.gh',
    phone: '+233 27 788 3344',
    programmeId: bscCS._id || bscCS.id,
    currentLevel: 100,
    admissionYear: '2025',
    status: 'active',
    guardianName: 'Grace Boateng',
    guardianPhone: '+233 54 332 2110',
    totalAssessed: 4500,
    totalPaid: 0,
    outstandingBalance: 4500
  });

  const student4 = await StudentModel.create({
    studentId: 'AMIT/2024/048',
    fullName: 'Eunice Abena Osei',
    gender: 'Female',
    email: 'eunice.osei@amit.edu.gh',
    phone: '+233 55 677 8899',
    programmeId: bscCS._id || bscCS.id,
    currentLevel: 200,
    admissionYear: '2024',
    status: 'active',
    guardianName: 'Peter Osei',
    guardianPhone: '+233 24 554 4332',
    totalAssessed: 3900,
    totalPaid: 3900,
    outstandingBalance: 0
  });

  const student5 = await StudentModel.create({
    studentId: 'AMIT/2025/015',
    fullName: 'Prince Yaw Addo',
    gender: 'Male',
    email: 'prince.addo@amit.edu.gh',
    phone: '+233 26 443 3221',
    programmeId: bscAcc._id || bscAcc.id,
    currentLevel: 100,
    admissionYear: '2025',
    status: 'active',
    guardianName: 'Samuel Addo',
    guardianPhone: '+233 20 112 2334',
    totalAssessed: 4200,
    totalPaid: 1500,
    outstandingBalance: 2700
  });

  // 3. User Accounts with Roles
  await UserModel.create({
    name: 'Ing. Dr. Samuel K. Asante',
    email: 'admin@amit.edu.gh',
    password: 'Password@2025',
    role: 'super_admin',
    phone: '+233 24 400 1100',
    status: 'active'
  });

  await UserModel.create({
    name: 'Mrs. Faustina Oduro (CPA)',
    email: 'head.accounts@amit.edu.gh',
    password: 'Password@2025',
    role: 'head_of_accounts',
    phone: '+233 20 500 2200',
    status: 'active'
  });

  await UserModel.create({
    name: 'Mr. Patrick Opuni Yeboah',
    email: 'officer@amit.edu.gh',
    password: 'Password@2025',
    role: 'accounts_officer',
    phone: '+233 54 600 3300',
    status: 'active'
  });

  await UserModel.create({
    name: 'Mr. Richmond Appiah (GCB Liaison)',
    email: 'bank.officer@amit.edu.gh',
    password: 'Password@2025',
    role: 'bank_officer',
    phone: '+233 26 700 4400',
    status: 'active'
  });

  await UserModel.create({
    name: 'Ms. Cynthia Agyeiwaa (Internal Audit)',
    email: 'auditor@amit.edu.gh',
    password: 'Password@2025',
    role: 'auditor',
    phone: '+233 50 800 5500',
    status: 'active'
  });

  // Student portal user (Kwame Mensah)
  await UserModel.create({
    name: 'Kwame Mensah Boakye',
    email: 'kwame.mensah@amit.edu.gh',
    password: 'Password@2025',
    role: 'student',
    studentId: 'AMIT/2025/001',
    phone: '+233 24 411 2233',
    status: 'active'
  });

  // Student portal user 2 (Akosua Serwaa)
  await UserModel.create({
    name: 'Akosua Serwaa Frimpong',
    email: 'akosua.frimpong@amit.edu.gh',
    password: 'Password@2025',
    role: 'student',
    studentId: 'AMIT/2025/002',
    phone: '+233 50 123 4567',
    status: 'active'
  });

  // 4. Invoices
  const inv1 = await InvoiceModel.create({
    invoiceNumber: 'INV-20250915-1001',
    studentId: student1._id || student1.id,
    studentIndex: student1.studentId,
    studentName: student1.fullName,
    programmeName: 'BSc. Computer Science',
    academicYearId: acadYear._id || acadYear.id,
    academicYearName: acadYear.name,
    semesterId: sem1._id || sem1.id,
    semesterName: sem1.name,
    level: 100,
    feeStructureId: feeStructureCS100._id || feeStructureCS100.id,
    items: feeStructureCS100.items,
    subtotal: 4500,
    adjustments: [],
    totalAdjustments: 0,
    totalAmount: 4500,
    amountPaid: 4500,
    outstandingBalance: 0,
    status: 'fully_paid',
    dueDate: '2025-10-31',
    issuedDate: '2025-09-15'
  });

  const inv2 = await InvoiceModel.create({
    invoiceNumber: 'INV-20250915-1002',
    studentId: student2._id || student2.id,
    studentIndex: student2.studentId,
    studentName: student2.fullName,
    programmeName: 'BSc. Computer Science',
    academicYearId: acadYear._id || acadYear.id,
    academicYearName: acadYear.name,
    semesterId: sem1._id || sem1.id,
    semesterName: sem1.name,
    level: 100,
    feeStructureId: feeStructureCS100._id || feeStructureCS100.id,
    items: feeStructureCS100.items,
    subtotal: 4500,
    adjustments: [],
    totalAdjustments: 0,
    totalAmount: 4500,
    amountPaid: 2500,
    outstandingBalance: 2000,
    status: 'partially_paid',
    dueDate: '2025-10-31',
    issuedDate: '2025-09-15'
  });

  const inv3 = await InvoiceModel.create({
    invoiceNumber: 'INV-20250915-1003',
    studentId: student3._id || student3.id,
    studentIndex: student3.studentId,
    studentName: student3.fullName,
    programmeName: 'BSc. Computer Science',
    academicYearId: acadYear._id || acadYear.id,
    academicYearName: acadYear.name,
    semesterId: sem1._id || sem1.id,
    semesterName: sem1.name,
    level: 100,
    feeStructureId: feeStructureCS100._id || feeStructureCS100.id,
    items: feeStructureCS100.items,
    subtotal: 4500,
    adjustments: [],
    totalAdjustments: 0,
    totalAmount: 4500,
    amountPaid: 0,
    outstandingBalance: 4500,
    status: 'unpaid',
    dueDate: '2025-10-31',
    issuedDate: '2025-09-15'
  });

  // 5. Payments & Receipts
  // Verified payment for Kwame Mensah
  const p1 = await PaymentModel.create({
    transactionId: 'TXN-20250920-88410',
    externalReference: 'MM-20250920-948123',
    studentId: student1._id || student1.id,
    studentIndex: student1.studentId,
    studentName: student1.fullName,
    invoiceId: inv1._id || inv1.id,
    invoiceNumber: inv1.invoiceNumber,
    academicYearId: acadYear._id || acadYear.id,
    semesterId: sem1._id || sem1.id,
    amount: 4500,
    currency: 'GHS',
    paymentChannel: 'mobile_money',
    paymentProvider: 'MTN Mobile Money',
    payerName: 'Kwame Mensah Boakye',
    payerPhone: '+233 24 411 2233',
    paymentDate: '2025-09-20',
    receivedDate: '2025-09-20',
    status: 'verified',
    verificationDetails: {
      verifiedBy: 'system-seed',
      verifiedByName: 'Mrs. Faustina Oduro',
      verifiedAt: '2025-09-20T10:30:00Z',
      method: 'bank_api',
      source: 'MTN MoMo Gateway',
      notes: 'Direct API callback verified with transaction reference'
    },
    receiptId: 'RCP-2025-00101',
    receiptNumber: 'RCP-2025-00101'
  });

  await ReceiptModel.create({
    receiptNumber: 'RCP-2025-00101',
    transactionId: p1.transactionId,
    invoiceId: inv1._id || inv1.id,
    invoiceNumber: inv1.invoiceNumber,
    studentId: student1._id || student1.id,
    studentIndex: student1.studentId,
    studentName: student1.fullName,
    programmeName: 'BSc. Computer Science',
    level: 100,
    academicPeriod: '2025/2026 Academic Year - First Semester',
    amountPaid: 4500,
    currency: 'GHS',
    paymentChannel: 'mobile_money',
    paymentProvider: 'MTN Mobile Money',
    externalReference: 'MM-20250920-948123',
    paymentDate: '2025-09-20',
    verificationDate: '2025-09-20T10:30:00Z',
    remainingBalance: 0,
    generatedBy: 'Mrs. Faustina Oduro',
    verificationCode: 'VHASH-998811A1B2C3D4E5',
    status: 'valid'
  });

  // Verified partial payment for Akosua Serwaa
  const p2 = await PaymentModel.create({
    transactionId: 'TXN-20250922-33421',
    externalReference: 'GCB-ACC-20250922-114',
    studentId: student2._id || student2.id,
    studentIndex: student2.studentId,
    studentName: student2.fullName,
    invoiceId: inv2._id || inv2.id,
    invoiceNumber: inv2.invoiceNumber,
    academicYearId: acadYear._id || acadYear.id,
    semesterId: sem1._id || sem1.id,
    amount: 2500,
    currency: 'GHS',
    paymentChannel: 'bank_deposit',
    paymentProvider: 'GCB Bank',
    payerName: 'Dr. Kwabena Frimpong',
    payerPhone: '+233 24 900 1122',
    paymentDate: '2025-09-22',
    receivedDate: '2025-09-22',
    status: 'verified',
    verificationDetails: {
      verifiedBy: 'system-seed',
      verifiedByName: 'Mr. Patrick Opuni Yeboah',
      verifiedAt: '2025-09-23T08:15:00Z',
      method: 'statement_reconciliation',
      source: 'GCB Bank Daily Statement Batch #01',
      notes: 'Matched with bank slip #GCB-ACC-20250922-114'
    },
    receiptId: 'RCP-2025-00102',
    receiptNumber: 'RCP-2025-00102'
  });

  await ReceiptModel.create({
    receiptNumber: 'RCP-2025-00102',
    transactionId: p2.transactionId,
    invoiceId: inv2._id || inv2.id,
    invoiceNumber: inv2.invoiceNumber,
    studentId: student2._id || student2.id,
    studentIndex: student2.studentId,
    studentName: student2.fullName,
    programmeName: 'BSc. Computer Science',
    level: 100,
    academicPeriod: '2025/2026 Academic Year - First Semester',
    amountPaid: 2500,
    currency: 'GHS',
    paymentChannel: 'bank_deposit',
    paymentProvider: 'GCB Bank',
    externalReference: 'GCB-ACC-20250922-114',
    paymentDate: '2025-09-22',
    verificationDate: '2025-09-23T08:15:00Z',
    remainingBalance: 2000,
    generatedBy: 'Mr. Patrick Opuni Yeboah',
    verificationCode: 'VHASH-445522E1F2G3H4J5',
    status: 'valid'
  });

  // Pending payment for Akosua (submitted remaining balance)
  await PaymentModel.create({
    transactionId: 'TXN-20251025-77981',
    externalReference: 'TELECEL-9928371',
    studentId: student2._id || student2.id,
    studentIndex: student2.studentId,
    studentName: student2.fullName,
    invoiceId: inv2._id || inv2.id,
    invoiceNumber: inv2.invoiceNumber,
    academicYearId: acadYear._id || acadYear.id,
    semesterId: sem1._id || sem1.id,
    amount: 2000,
    currency: 'GHS',
    paymentChannel: 'mobile_money',
    paymentProvider: 'Telecel Cash',
    payerName: 'Akosua Serwaa Frimpong',
    payerPhone: '+233 50 123 4567',
    paymentDate: '2025-10-25',
    receivedDate: '2025-10-25',
    status: 'pending_verification'
  });

  // Pending payment for Emmanuel Boateng
  await PaymentModel.create({
    transactionId: 'TXN-20251028-11239',
    externalReference: 'ECOBANK-DEPOSIT-88319',
    studentId: student3._id || student3.id,
    studentIndex: student3.studentId,
    studentName: student3.fullName,
    invoiceId: inv3._id || inv3.id,
    invoiceNumber: inv3.invoiceNumber,
    academicYearId: acadYear._id || acadYear.id,
    semesterId: sem1._id || sem1.id,
    amount: 4500,
    currency: 'GHS',
    paymentChannel: 'bank_deposit',
    paymentProvider: 'Ecobank Ghana',
    payerName: 'Grace Boateng',
    payerPhone: '+233 54 332 2110',
    paymentDate: '2025-10-28',
    receivedDate: '2025-10-28',
    status: 'pending_verification'
  });

  // Rejected payment example
  await PaymentModel.create({
    transactionId: 'TXN-20251010-44910',
    externalReference: 'FAKE-SLIP-00912',
    studentId: student3._id || student3.id,
    studentIndex: student3.studentId,
    studentName: student3.fullName,
    amount: 4500,
    currency: 'GHS',
    paymentChannel: 'bank_deposit',
    paymentProvider: 'GCB Bank',
    payerName: 'Unknown Depositor',
    paymentDate: '2025-10-10',
    status: 'rejected',
    rejectionReason: 'Deposit slip reference not found in bank clearing ledger'
  });

  // 6. Bank Reconciliation Batch
  await ReconciliationModel.create({
    batchNumber: 'REC-202509-01',
    bankName: 'GCB Bank (Legon Branch)',
    accountNumber: '1011130004921',
    fileName: 'GCB_Statement_Sept2025.csv',
    dateRange: { startDate: '2025-09-01', endDate: '2025-09-30' },
    totalBankRecords: 4,
    totalBankAmount: 11500,
    matchedCount: 2,
    matchedAmount: 7000,
    discrepancyCount: 2,
    status: 'pending_approval',
    items: [
      {
        id: 'ITEM-1',
        bankDate: '2025-09-20',
        bankReference: 'MM-20250920-948123',
        bankDescription: 'MTN Mobile Money Aggregation Settlement',
        bankAmount: 4500,
        systemTransactionId: 'TXN-20250920-88410',
        systemAmount: 4500,
        studentIndex: 'AMIT/2025/001',
        matchStatus: 'matched',
        resolutionStatus: 'verified',
        resolutionNotes: 'Verified exact reference and amount'
      },
      {
        id: 'ITEM-2',
        bankDate: '2025-09-22',
        bankReference: 'GCB-ACC-20250922-114',
        bankDescription: 'Direct Branch Cash Deposit - Student Fees',
        bankAmount: 2500,
        systemTransactionId: 'TXN-20250922-33421',
        systemAmount: 2500,
        studentIndex: 'AMIT/2025/002',
        matchStatus: 'matched',
        resolutionStatus: 'verified',
        resolutionNotes: 'Bank teller credit verified'
      },
      {
        id: 'ITEM-3',
        bankDate: '2025-09-24',
        bankReference: 'GCB-BRANCH-DIRECT-9901',
        bankDescription: 'Counter Deposit without Student Index',
        bankAmount: 3000,
        systemTransactionId: null,
        systemAmount: null,
        matchStatus: 'unmatched_bank',
        resolutionStatus: 'pending',
        resolutionNotes: 'Awaiting student to report this payment with teller receipt'
      },
      {
        id: 'ITEM-4',
        bankDate: '2025-09-26',
        bankReference: 'TELECEL-9928371',
        bankDescription: 'Telecel MoMo Settlement',
        bankAmount: 1500, // Bank says 1500, student claimed 2000
        systemTransactionId: 'TXN-20251025-77981',
        systemAmount: 2000,
        studentIndex: 'AMIT/2025/002',
        matchStatus: 'amount_mismatch',
        resolutionStatus: 'pending',
        resolutionNotes: 'Student submitted 2,000 GHS but bank credit is 1,500 GHS'
      }
    ],
    importedBy: 'sys-seed',
    importedByName: 'Mr. Patrick Opuni Yeboah'
  });

  // 7. Initial Notifications
  await NotificationModel.create({
    recipientId: 'all',
    role: 'accounts_officer',
    title: 'System Demonstration Ready',
    message: 'Welcome to the School Fees Payment Verification and Tracking System. Fictional demonstration data has been initialized.',
    type: 'system_notice'
  });

  // 8. Initial Audit Log
  await AuditLogModel.log({
    userId: 'system',
    userName: 'Demonstration Seeder',
    role: 'system',
    action: 'INITIALIZE_DEMO_DATA',
    resource: 'System',
    details: 'Database seeded with demonstration students, fee structures, invoices, payments, and reconciliation batches.',
    ipAddress: '127.0.0.1'
  });

  console.log('[Seed] Demonstration data seeding completed successfully!');
}


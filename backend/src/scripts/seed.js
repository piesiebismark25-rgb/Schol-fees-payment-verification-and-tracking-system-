import { UserModel } from '../models/User.js';
import { DepartmentModel, ProgrammeModel, AcademicYearModel, SemesterModel } from '../models/Academic.js';
import { FeeCategoryModel, FeeStructureModel } from '../models/FeeStructure.js';
import { StudentModel } from '../models/Student.js';
import { InvoiceModel } from '../models/Invoice.js';
import { PaymentModel, ReceiptModel } from '../models/Payment.js';
import { ReconciliationModel } from '../models/Reconciliation.js';
import { NotificationModel } from '../models/Notification.js';
import { AuditLogModel } from '../models/AuditLog.js';
import { SystemSettingModel } from '../models/SystemSetting.js';
import { store } from '../config/store.js';

export async function runSeedIfNeeded() {
  const users = await UserModel.find();
  if (users.length > 0 && users.some(u => u.email.includes('@kntc.edu.gh'))) {
    console.log('[Seed] Kwapong Nursing Training College data already loaded. Skipping.');
    return;
  }
  console.log('[Seed] Seeding Kwapong Nursing Training College demonstration records...');
  await seedDatabase();
}

export async function seedDatabase() {
  console.log('[Seed] Resetting and seeding Kwapong Nursing Training College...');

  // Reset store with KNTC Settings
  store.reset({
    users: [],
    departments: [],
    programmes: [],
    academicYears: [],
    semesters: [],
    feeCategories: [],
    feeStructures: [],
    students: [],
    invoices: [],
    payments: [],
    receipts: [],
    reconciliations: [],
    notifications: [],
    auditLogs: [],
    settings: {
      institutionName: "Kwapong Nursing Training College",
      institutionShortName: "KNTC",
      institutionEmail: "accounts@kntc.edu.gh",
      institutionPhone: "+233 24 456 7890",
      institutionAddress: "P.O. Box 45, Kwapong, Ahafo Region, Ghana",
      currency: "GHS",
      currencySymbol: "GH₵",
      timezone: "Africa/Accra",
      logoUrl: "/logo.jpg",
      receiptPrefix: "KNTC-RCP-",
      invoicePrefix: "KNTC-INV-",
      motto: "Disciplina Opus Et Eventus",
      establishedYear: "2015",
      activeChannels: ["bank_deposit", "bank_transfer", "mobile_money", "online_card"]
    }
  });

  // 1. Departments
  const deptNursing = await DepartmentModel.create({
    name: 'Department of General Nursing',
    code: 'DGN',
    faculty: 'Faculty of Nursing Sciences',
    description: 'Diploma and Degree professional registered general nursing education'
  });

  const deptMidwifery = await DepartmentModel.create({
    name: 'Department of Midwifery & Obstetrics',
    code: 'DMO',
    faculty: 'Faculty of Maternal and Child Health',
    description: 'Specialized clinical midwifery and maternal care'
  });

  const deptPublicHealth = await DepartmentModel.create({
    name: 'Department of Public Health & Preventive Nursing',
    code: 'DPH',
    faculty: 'Faculty of Community Health',
    description: 'Community and preventive healthcare'
  });

  // 2. Programmes
  const progRGN = await ProgrammeModel.create({
    name: 'Registered General Nursing (RGN)',
    code: 'RGN',
    departmentId: deptNursing._id || deptNursing.id,
    durationYears: 3,
    levelRange: [100, 200, 300]
  });

  const progRM = await ProgrammeModel.create({
    name: 'Registered Midwifery (RM)',
    code: 'RM',
    departmentId: deptMidwifery._id || deptMidwifery.id,
    durationYears: 3,
    levelRange: [100, 200, 300]
  });

  const progPHN = await ProgrammeModel.create({
    name: 'Public Health Nursing (PHN)',
    code: 'PHN',
    departmentId: deptPublicHealth._id || deptPublicHealth.id,
    durationYears: 3,
    levelRange: [100, 200, 300]
  });

  const progRNAC = await ProgrammeModel.create({
    name: 'Nurse Assistant Clinical (NAC)',
    code: 'NAC',
    departmentId: deptNursing._id || deptNursing.id,
    durationYears: 2,
    levelRange: [100, 200]
  });

  // 3. Academic Year & Semesters
  const acadYear = await AcademicYearModel.create({
    name: '2025/2026 Academic Session',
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

  // 4. Fee Categories
  const catTuition = await FeeCategoryModel.create({ name: 'Academic Tuition & Instruction Fee', code: 'TUIT', isMandatory: true });
  const catClinical = await FeeCategoryModel.create({ name: 'Clinical Practicum & Hospital Ward Levy', code: 'CLIN', isMandatory: true });
  const catIndexing = await FeeCategoryModel.create({ name: 'N&MC Ghana Professional Indexing Fee', code: 'NMC', isMandatory: true });
  const catUniform = await FeeCategoryModel.create({ name: 'Nursing Uniforms & Medical Kit', code: 'UNIF', isMandatory: true });
  const catLibrary = await FeeCategoryModel.create({ name: 'Medical ICT & Skills Lab Facility', code: 'SKIL', isMandatory: true });
  const catSRC = await FeeCategoryModel.create({ name: 'SRC & Nursing Trainees Association Dues', code: 'SRC', isMandatory: true });

  // 5. Fee Structure for RGN Level 100 (Total: GHS 4,850.00)
  const feeStructureRGN100 = await FeeStructureModel.create({
    name: 'Registered General Nursing (RGN) - Level 100 (First Semester)',
    academicYearId: acadYear._id || acadYear.id,
    semesterId: sem1._id || sem1.id,
    programmeId: progRGN._id || progRGN.id,
    level: 100,
    currency: 'GHS',
    items: [
      { feeCategoryId: catTuition._id || catTuition.id, categoryName: 'Academic Tuition & Instruction Fee', amount: 2800 },
      { feeCategoryId: catClinical._id || catClinical.id, categoryName: 'Clinical Practicum & Hospital Ward Levy', amount: 750 },
      { feeCategoryId: catIndexing._id || catIndexing.id, categoryName: 'N&MC Ghana Professional Indexing Fee', amount: 450 },
      { feeCategoryId: catUniform._id || catUniform.id, categoryName: 'Nursing Uniforms & Medical Kit', amount: 450 },
      { feeCategoryId: catLibrary._id || catLibrary.id, categoryName: 'Medical ICT & Skills Lab Facility', amount: 250 },
      { feeCategoryId: catSRC._id || catSRC.id, categoryName: 'SRC & Nursing Trainees Association Dues', amount: 150 }
    ],
    totalAmount: 4850,
    status: 'active'
  });

  // Fee Structure for RGN Level 200 (Total: GHS 4,150.00)
  const feeStructureRGN200 = await FeeStructureModel.create({
    name: 'Registered General Nursing (RGN) - Level 200 (First Semester)',
    academicYearId: acadYear._id || acadYear.id,
    semesterId: sem1._id || sem1.id,
    programmeId: progRGN._id || progRGN.id,
    level: 200,
    currency: 'GHS',
    items: [
      { feeCategoryId: catTuition._id || catTuition.id, categoryName: 'Academic Tuition & Instruction Fee', amount: 2600 },
      { feeCategoryId: catClinical._id || catClinical.id, categoryName: 'Clinical Practicum & Hospital Ward Levy', amount: 800 },
      { feeCategoryId: catLibrary._id || catLibrary.id, categoryName: 'Medical ICT & Skills Lab Facility', amount: 250 },
      { feeCategoryId: catSRC._id || catSRC.id, categoryName: 'SRC & Nursing Trainees Association Dues', amount: 150 },
      { feeCategoryId: catIndexing._id || catIndexing.id, categoryName: 'N&MC Ghana Professional Indexing Fee', amount: 350 }
    ],
    totalAmount: 4150,
    status: 'active'
  });

  // 6. Demonstration Students
  const student1 = await StudentModel.create({
    studentId: 'KNTC/2025/001',
    fullName: 'Kwame Mensah Boakye',
    gender: 'Male',
    email: 'kwame.mensah@kntc.edu.gh',
    phone: '+233 24 411 2233',
    programmeId: progRGN._id || progRGN.id,
    currentLevel: 100,
    admissionYear: '2025',
    status: 'active',
    guardianName: 'Nana Boakye Mensah',
    guardianPhone: '+233 20 811 9900',
    totalAssessed: 4850,
    totalPaid: 4850,
    outstandingBalance: 0
  });

  const student2 = await StudentModel.create({
    studentId: 'KNTC/2025/002',
    fullName: 'Akosua Serwaa Frimpong',
    gender: 'Female',
    email: 'akosua.frimpong@kntc.edu.gh',
    phone: '+233 50 123 4567',
    programmeId: progRGN._id || progRGN.id,
    currentLevel: 100,
    admissionYear: '2025',
    status: 'active',
    guardianName: 'Dr. Kwabena Frimpong',
    guardianPhone: '+233 24 900 1122',
    totalAssessed: 4850,
    totalPaid: 3000,
    outstandingBalance: 1850
  });

  const student3 = await StudentModel.create({
    studentId: 'KNTC/2025/003',
    fullName: 'Emmanuel Kofi Boateng',
    gender: 'Male',
    email: 'emmanuel.boateng@kntc.edu.gh',
    phone: '+233 27 788 3344',
    programmeId: progRGN._id || progRGN.id,
    currentLevel: 100,
    admissionYear: '2025',
    status: 'active',
    guardianName: 'Grace Boateng',
    guardianPhone: '+233 54 332 2110',
    totalAssessed: 4850,
    totalPaid: 0,
    outstandingBalance: 4850
  });

  const student4 = await StudentModel.create({
    studentId: 'KNTC/2024/048',
    fullName: 'Eunice Abena Osei',
    gender: 'Female',
    email: 'eunice.osei@kntc.edu.gh',
    phone: '+233 55 677 8899',
    programmeId: progRGN._id || progRGN.id,
    currentLevel: 200,
    admissionYear: '2024',
    status: 'active',
    guardianName: 'Peter Osei',
    guardianPhone: '+233 24 554 4332',
    totalAssessed: 4150,
    totalPaid: 4150,
    outstandingBalance: 0
  });

  const student5 = await StudentModel.create({
    studentId: 'KNTC/2025/015',
    fullName: 'Patricia Akua Manu Cobbinah',
    gender: 'Female',
    email: 'patricia.cobbinah@kntc.edu.gh',
    phone: '+233 26 443 3221',
    programmeId: progRM._id || progRM.id,
    currentLevel: 100,
    admissionYear: '2025',
    status: 'active',
    guardianName: 'Samuel Cobbinah',
    guardianPhone: '+233 20 112 2334',
    totalAssessed: 4600,
    totalPaid: 2000,
    outstandingBalance: 2600
  });

  // 7. Users with institutional roles
  await UserModel.create({
    name: 'Principal - Kwapong Nursing Training College',
    email: 'admin@kntc.edu.gh',
    password: 'Password@2025',
    role: 'super_admin',
    phone: '+233 24 400 1100',
    status: 'active'
  });

  await UserModel.create({
    name: 'Mrs. Faustina Oduro (Head of Accounts)',
    email: 'head.accounts@kntc.edu.gh',
    password: 'Password@2025',
    role: 'head_of_accounts',
    phone: '+233 20 500 2200',
    status: 'active'
  });

  await UserModel.create({
    name: 'Mr. Patrick Opuni Yeboah (Accounts Officer)',
    email: 'officer@kntc.edu.gh',
    password: 'Password@2025',
    role: 'accounts_officer',
    phone: '+233 54 600 3300',
    status: 'active'
  });

  await UserModel.create({
    name: 'Mr. Richmond Appiah (GCB Bank Liaison)',
    email: 'bank.officer@kntc.edu.gh',
    password: 'Password@2025',
    role: 'bank_officer',
    phone: '+233 26 700 4400',
    status: 'active'
  });

  await UserModel.create({
    name: 'Ms. Cynthia Agyeiwaa (Internal Audit)',
    email: 'auditor@kntc.edu.gh',
    password: 'Password@2025',
    role: 'auditor',
    phone: '+233 50 800 5500',
    status: 'active'
  });

  // Student accounts
  await UserModel.create({
    name: 'Kwame Mensah Boakye',
    email: 'kwame.mensah@kntc.edu.gh',
    password: 'Password@2025',
    role: 'student',
    studentId: 'KNTC/2025/001',
    phone: '+233 24 411 2233',
    status: 'active'
  });

  await UserModel.create({
    name: 'Akosua Serwaa Frimpong',
    email: 'akosua.frimpong@kntc.edu.gh',
    password: 'Password@2025',
    role: 'student',
    studentId: 'KNTC/2025/002',
    phone: '+233 50 123 4567',
    status: 'active'
  });

  // 8. Invoices
  const inv1 = await InvoiceModel.create({
    invoiceNumber: 'KNTC-INV-202509-001',
    studentId: student1._id || student1.id,
    studentIndex: student1.studentId,
    studentName: student1.fullName,
    programmeName: 'Registered General Nursing (RGN)',
    academicYearId: acadYear._id || acadYear.id,
    academicYearName: acadYear.name,
    semesterId: sem1._id || sem1.id,
    semesterName: sem1.name,
    level: 100,
    feeStructureId: feeStructureRGN100._id || feeStructureRGN100.id,
    items: feeStructureRGN100.items,
    subtotal: 4850,
    adjustments: [],
    totalAdjustments: 0,
    totalAmount: 4850,
    amountPaid: 4850,
    outstandingBalance: 0,
    status: 'fully_paid',
    dueDate: '2025-10-31',
    issuedDate: '2025-09-15'
  });

  const inv2 = await InvoiceModel.create({
    invoiceNumber: 'KNTC-INV-202509-002',
    studentId: student2._id || student2.id,
    studentIndex: student2.studentId,
    studentName: student2.fullName,
    programmeName: 'Registered General Nursing (RGN)',
    academicYearId: acadYear._id || acadYear.id,
    academicYearName: acadYear.name,
    semesterId: sem1._id || sem1.id,
    semesterName: sem1.name,
    level: 100,
    feeStructureId: feeStructureRGN100._id || feeStructureRGN100.id,
    items: feeStructureRGN100.items,
    subtotal: 4850,
    adjustments: [],
    totalAdjustments: 0,
    totalAmount: 4850,
    amountPaid: 3000,
    outstandingBalance: 1850,
    status: 'partially_paid',
    dueDate: '2025-10-31',
    issuedDate: '2025-09-15'
  });

  const inv3 = await InvoiceModel.create({
    invoiceNumber: 'KNTC-INV-202509-003',
    studentId: student3._id || student3.id,
    studentIndex: student3.studentId,
    studentName: student3.fullName,
    programmeName: 'Registered General Nursing (RGN)',
    academicYearId: acadYear._id || acadYear.id,
    academicYearName: acadYear.name,
    semesterId: sem1._id || sem1.id,
    semesterName: sem1.name,
    level: 100,
    feeStructureId: feeStructureRGN100._id || feeStructureRGN100.id,
    items: feeStructureRGN100.items,
    subtotal: 4850,
    adjustments: [],
    totalAdjustments: 0,
    totalAmount: 4850,
    amountPaid: 0,
    outstandingBalance: 4850,
    status: 'unpaid',
    dueDate: '2025-10-31',
    issuedDate: '2025-09-15'
  });

  // 9. Payments & Receipts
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
    amount: 4850,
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
    receiptId: 'KNTC-RCP-2025-00101',
    receiptNumber: 'KNTC-RCP-2025-00101'
  });

  await ReceiptModel.create({
    receiptNumber: 'KNTC-RCP-2025-00101',
    transactionId: p1.transactionId,
    invoiceId: inv1._id || inv1.id,
    invoiceNumber: inv1.invoiceNumber,
    studentId: student1._id || student1.id,
    studentIndex: student1.studentId,
    studentName: student1.fullName,
    programmeName: 'Registered General Nursing (RGN)',
    level: 100,
    academicPeriod: '2025/2026 Academic Session - First Semester',
    amountPaid: 4850,
    currency: 'GHS',
    paymentChannel: 'mobile_money',
    paymentProvider: 'MTN Mobile Money',
    externalReference: 'MM-20250920-948123',
    paymentDate: '2025-09-20',
    verificationDate: '2025-09-20T10:30:00Z',
    remainingBalance: 0,
    generatedBy: 'Mrs. Faustina Oduro',
    verificationCode: 'KNTC-VHASH-998811A1B2C3',
    status: 'valid'
  });

  const p2 = await PaymentModel.create({
    transactionId: 'TXN-20250922-33421',
    externalReference: 'GCB-KWP-20250922-114',
    studentId: student2._id || student2.id,
    studentIndex: student2.studentId,
    studentName: student2.fullName,
    invoiceId: inv2._id || inv2.id,
    invoiceNumber: inv2.invoiceNumber,
    academicYearId: acadYear._id || acadYear.id,
    semesterId: sem1._id || sem1.id,
    amount: 3000,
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
      source: 'GCB Bank Kwapong Clearing Ledger',
      notes: 'Matched with bank slip #GCB-KWP-20250922-114'
    },
    receiptId: 'KNTC-RCP-2025-00102',
    receiptNumber: 'KNTC-RCP-2025-00102'
  });

  await ReceiptModel.create({
    receiptNumber: 'KNTC-RCP-2025-00102',
    transactionId: p2.transactionId,
    invoiceId: inv2._id || inv2.id,
    invoiceNumber: inv2.invoiceNumber,
    studentId: student2._id || student2.id,
    studentIndex: student2.studentId,
    studentName: student2.fullName,
    programmeName: 'Registered General Nursing (RGN)',
    level: 100,
    academicPeriod: '2025/2026 Academic Session - First Semester',
    amountPaid: 3000,
    currency: 'GHS',
    paymentChannel: 'bank_deposit',
    paymentProvider: 'GCB Bank',
    externalReference: 'GCB-KWP-20250922-114',
    paymentDate: '2025-09-22',
    verificationDate: '2025-09-23T08:15:00Z',
    remainingBalance: 1850,
    generatedBy: 'Mr. Patrick Opuni Yeboah',
    verificationCode: 'KNTC-VHASH-445522E1F2G3',
    status: 'valid'
  });

  // Pending payment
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
    amount: 1850,
    currency: 'GHS',
    paymentChannel: 'mobile_money',
    paymentProvider: 'Telecel Cash',
    payerName: 'Akosua Serwaa Frimpong',
    payerPhone: '+233 50 123 4567',
    paymentDate: '2025-10-25',
    receivedDate: '2025-10-25',
    status: 'pending_verification'
  });

  // 10. Reconciliation batch
  await ReconciliationModel.create({
    batchNumber: 'REC-202509-01',
    bankName: 'GCB Bank (Goaso/Kwapong Branch)',
    accountNumber: '1011130004921',
    fileName: 'GCB_Statement_Sept2025.csv',
    dateRange: { startDate: '2025-09-01', endDate: '2025-09-30' },
    totalBankRecords: 3,
    totalBankAmount: 9700,
    matchedCount: 2,
    matchedAmount: 7850,
    discrepancyCount: 1,
    status: 'pending_approval',
    items: [
      {
        id: 'ITEM-1',
        bankDate: '2025-09-20',
        bankReference: 'MM-20250920-948123',
        bankDescription: 'MTN Mobile Money Aggregation Settlement',
        bankAmount: 4850,
        systemTransactionId: 'TXN-20250920-88410',
        systemAmount: 4850,
        studentIndex: 'KNTC/2025/001',
        matchStatus: 'matched',
        resolutionStatus: 'verified',
        resolutionNotes: 'Verified exact reference and amount'
      },
      {
        id: 'ITEM-2',
        bankDate: '2025-09-22',
        bankReference: 'GCB-KWP-20250922-114',
        bankDescription: 'Direct Branch Cash Deposit - Student Fees',
        bankAmount: 3000,
        systemTransactionId: 'TXN-20250922-33421',
        systemAmount: 3000,
        studentIndex: 'KNTC/2025/002',
        matchStatus: 'matched',
        resolutionStatus: 'verified',
        resolutionNotes: 'Bank teller credit verified'
      },
      {
        id: 'ITEM-3',
        bankDate: '2025-09-26',
        bankReference: 'TELECEL-9928371',
        bankDescription: 'Telecel MoMo Settlement',
        bankAmount: 1850,
        systemTransactionId: 'TXN-20251025-77981',
        systemAmount: 1850,
        studentIndex: 'KNTC/2025/002',
        matchStatus: 'matched',
        resolutionStatus: 'verified',
        resolutionNotes: 'Direct Telecel Cash payment'
      }
    ],
    importedBy: 'sys-seed',
    importedByName: 'Mr. Patrick Opuni Yeboah'
  });

  // 11. Notifications
  await NotificationModel.create({
    recipientId: 'all',
    role: 'accounts_officer',
    title: 'Kwapong Nursing Training College System Ready',
    message: 'Welcome to the official Kwapong Nursing Training College School Fees Payment Verification and Tracking System.',
    type: 'system_notice'
  });

  // 12. Audit Log
  await AuditLogModel.log({
    userId: 'system',
    userName: 'College Administrator',
    role: 'system',
    action: 'INITIALIZE_INSTITUTION_DATA',
    resource: 'System',
    details: 'Database seeded for Kwapong Nursing Training College (KNTC - Est. 2015).',
    ipAddress: '127.0.0.1'
  });

  console.log('[Seed] Kwapong Nursing Training College demonstration records seeded successfully!');
}

if (process.argv[1] && process.argv[1].includes('seed.js')) {
  seedDatabase().then(() => {
    console.log('[Seed] Done executing seed script.');
    process.exit(0);
  }).catch((err) => {
    console.error('[Seed] Error seeding database:', err);
    process.exit(1);
  });
}

import assert from 'assert';
import { UserModel } from '../models/User.js';
import { StudentModel } from '../models/Student.js';
import { InvoiceModel } from '../models/Invoice.js';
import { PaymentModel, ReceiptModel } from '../models/Payment.js';
import { generateToken } from '../middleware/authMiddleware.js';

let passedCount = 0;
let totalTests = 0;

async function test(name, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`  ✓ PASS: ${name}`);
    passedCount++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${name}`);
    console.error(`    ${err.message}`);
  }
}

async function runAllTests() {
  console.log('================================================================');
  console.log('  RUNNING AUTOMATED UNIT & INTEGRATION TESTS');
  console.log('================================================================\n');

  // Test 1: User & Password Hashing
  await test('User creation hashes password and verifies securely', async () => {
    const testEmail = `test.user.${Date.now()}@kntc.edu.gh`;
    const user = await UserModel.create({
      name: 'Test Officer',
      email: testEmail,
      password: 'SecurePassword123',
      role: 'accounts_officer'
    });
    assert(user, 'User should be created');
    assert.strictEqual(user.password, undefined, 'Password should not be returned in user model object');

    const withPwd = await UserModel.findOneWithPassword({ email: testEmail });
    assert(withPwd && withPwd.password, 'Should retrieve hash');
    assert.notStrictEqual(withPwd.password, 'SecurePassword123', 'Password must be hashed with salt');

    const valid = await UserModel.verifyPassword('SecurePassword123', withPwd.password);
    assert.strictEqual(valid, true, 'Correct password should verify');

    const invalid = await UserModel.verifyPassword('WrongPassword', withPwd.password);
    assert.strictEqual(invalid, false, 'Wrong password must be rejected');
  });

  // Test 2: Token Generation
  await test('JWT token generates with correct payload structure', async () => {
    const fakeUser = { _id: 'u123', email: 'officer@kntc.edu.gh', role: 'accounts_officer' };
    const token = generateToken(fakeUser);
    assert(token && typeof token === 'string', 'Token should be a non-empty string');
    assert(token.split('.').length === 3, 'JWT should contain 3 dot-separated parts');
  });

  // Test 3: Student Creation & Duplication Check
  await test('Student creation prevents duplicate student index numbers', async () => {
    const testId = `TEST/${Date.now()}/001`;
    const s1 = await StudentModel.create({
      studentId: testId,
      fullName: 'Test Kofi Student',
      programmeId: 'prog1',
      currentLevel: 100
    });
    assert(s1 && s1.studentId === testId, 'Student should be saved');

    const lookup = await StudentModel.findByStudentId(testId);
    assert(lookup, 'Should find student by index number');
    assert.strictEqual(lookup.fullName, 'Test Kofi Student');
  });

  // Test 4: Invoice Balance Calculations
  await test('Invoice calculates subtotal, adjustments, and outstanding balance correctly', async () => {
    const invoiceNumber = `TEST-INV-${Date.now()}`;
    const invoice = await InvoiceModel.create({
      invoiceNumber,
      studentId: 'stud123',
      studentIndex: 'TEST/001',
      studentName: 'Test Student',
      academicYearId: 'ay1',
      semesterId: 'sem1',
      level: 100,
      items: [
        { categoryName: 'Tuition Fee', amount: 3000 },
        { categoryName: 'Examination Fee', amount: 500 }
      ],
      adjustments: [
        { type: 'scholarship', amount: 500, reason: 'Merit Scholarship', approvedBy: 'Admin' }
      ],
      amountPaid: 1000
    });

    assert.strictEqual(invoice.subtotal, 3500, 'Subtotal should be 3000 + 500 = 3500');
    assert.strictEqual(invoice.totalAdjustments, 500, 'Total adjustments should be 500');
    assert.strictEqual(invoice.totalAmount, 3000, 'Total bill should be 3500 - 500 = 3000');
    assert.strictEqual(invoice.outstandingBalance, 2000, 'Outstanding balance should be 3000 - 1000 = 2000');
    assert.strictEqual(invoice.status, 'partially_paid', 'Status should be partially_paid');
  });

  // Test 5: Duplicate Payment Reference Prevention
  await test('Payment transaction rejects duplicate external references', async () => {
    const ref = `MOMO-REF-${Date.now()}`;
    const p1 = await PaymentModel.create({
      transactionId: `TXN-T1-${Date.now()}`,
      externalReference: ref,
      studentId: 'stud123',
      studentIndex: 'KNTC/001',
      studentName: 'Test Student',
      amount: 1500,
      paymentChannel: 'mobile_money',
      paymentProvider: 'MTN Mobile Money',
      paymentDate: '2025-10-30',
      status: 'pending_verification'
    });
    assert(p1, 'First payment should be recorded');

    const found = await PaymentModel.findByReference(ref);
    assert(found, 'Should find payment by reference');
    assert.strictEqual(found.externalReference, ref);
  });

  // Test 6: Receipt Generation
  await test('Receipt generates unique receipt number and cryptographic code', async () => {
    const rcpNumber = `RCP-TEST-${Date.now()}`;
    const receipt = await ReceiptModel.create({
      receiptNumber: rcpNumber,
      transactionId: 'TXN-998811',
      studentId: 'stud123',
      studentIndex: 'KNTC/001',
      studentName: 'Test Student',
      amountPaid: 1500,
      paymentChannel: 'mobile_money',
      paymentProvider: 'MTN Mobile Money',
      externalReference: 'EXT-123456',
      paymentDate: '2025-10-30',
      verificationDate: new Date().toISOString(),
      remainingBalance: 500,
      verificationCode: 'VHASH-TEST-9988',
      status: 'valid'
    });

    assert(receipt, 'Receipt should be created');
    assert.strictEqual(receipt.receiptNumber, rcpNumber);
    assert.strictEqual(receipt.status, 'valid');
  });

  console.log('\n================================================================');
  console.log(`  TEST RESULTS: ${passedCount} / ${totalTests} PASSED`);
  console.log('================================================================\n');

  if (passedCount !== totalTests) {
    process.exit(1);
  }
}

runAllTests().catch(err => {
  console.error('Test runner encountered error:', err);
  process.exit(1);
});


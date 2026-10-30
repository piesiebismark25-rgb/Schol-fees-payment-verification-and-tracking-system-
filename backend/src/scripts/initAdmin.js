import { UserModel } from '../models/User.js';
import { connectDB } from '../config/db.js';

async function initAdmin() {
  await connectDB();
  const email = process.argv[2] || 'admin@amit.edu.gh';
  const password = process.argv[3] || 'Password@2025';
  const name = process.argv[4] || 'System Administrator';

  const existing = await UserModel.findByEmail(email);
  if (existing) {
    console.log(`Administrator account with email '${email}' already exists.`);
    process.exit(0);
  }

  const created = await UserModel.create({
    name,
    email,
    password,
    role: 'super_admin',
    phone: '+233 24 000 0000',
    status: 'active'
  });

  console.log('Administrator account successfully created:');
  console.log(`Name: ${created.name}`);
  console.log(`Email: ${created.email}`);
  console.log(`Role: ${created.role}`);
  process.exit(0);
}

initAdmin().catch(err => {
  console.error('Failed to create admin:', err);
  process.exit(1);
});


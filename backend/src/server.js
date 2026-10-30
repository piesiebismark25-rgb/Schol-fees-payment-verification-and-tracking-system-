import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

// Route imports
import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import academicRoutes from './routes/academicRoutes.js';
import feeRoutes from './routes/feeRoutes.js';
import invoiceRoutes from './routes/invoiceRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import reconciliationRoutes from './routes/reconciliationRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import settingRoutes from './routes/settingRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { runSeedIfNeeded } from './scripts/seed.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Utility Middleware
app.use(helmet({
  contentSecurityPolicy: false, // Allows flexible integration and previews
  crossOriginEmbedderPolicy: false
}));

app.use(cors({
  origin: '*', // Allow frontend dev server and direct API calls
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));

// Rate Limiting for Authentication Endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per 15 minutes
  message: { success: false, message: 'Too many login attempts. Please try again after 15 minutes.' }
});
app.use('/api/auth/login', authLimiter);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/academic', academicRoutes);
app.use('/api/fees', feeRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api', paymentRoutes); // mounts /api/payments and /api/receipts
app.use('/api/reconciliation', reconciliationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/users', userRoutes);

// Root & Health
app.get('/', (req, res) => {
  res.json({
    name: 'School Fees Payment Verification and Tracking System API',
    status: 'online',
    version: '1.0.0',
    documentation: '/docs',
    timestamp: new Date().toISOString()
  });
});

// Fallback & Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server
async function startServer() {
  await connectDB();
  await runSeedIfNeeded();

  app.listen(PORT, () => {
    console.log(`================================================================`);
    console.log(`  School Fees Payment Verification and Tracking System`);
    console.log(`  Backend Server running on: http://localhost:${PORT}`);
    console.log(`  Health Check: http://localhost:${PORT}/api/settings/health`);
    console.log(`================================================================`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});

export default app;


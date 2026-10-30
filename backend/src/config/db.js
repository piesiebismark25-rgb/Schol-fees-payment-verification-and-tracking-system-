import mongoose from 'mongoose';
import { store } from './store.js';

let isMongoConnected = false;

export async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/school_fees_tracker';
  try {
    console.log(`[Database] Attempting connection to MongoDB at: ${uri}`);
    // Set a 3 second timeout for local connection attempt
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    isMongoConnected = true;
    console.log('[Database] MongoDB connected successfully.');
  } catch (err) {
    isMongoConnected = false;
    console.warn(`[Database] MongoDB not available (${err.message}). Using local embedded JSON datastore in ./data/db.json.`);
  }
}

export function isConnectedToMongo() {
  return isMongoConnected;
}


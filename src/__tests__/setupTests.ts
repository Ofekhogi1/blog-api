import dotenv from 'dotenv';
import path from 'path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Load test environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env.test') });

let mongoServer: MongoMemoryServer | null = null;

beforeAll(async () => {
  try {
    // Try to create in-memory MongoDB instance
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
  } catch (error: any) {
    // If mongodb-memory-server fails (e.g., unsupported architecture),
    // fall back to using the MongoDB URI from environment
    console.warn('Failed to start mongodb-memory-server, using real MongoDB:', error.message);
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error('MONGODB_URI environment variable is not set');
    }
    await mongoose.connect(mongoUri);
  }
}, 60000);

afterAll(async () => {
  // Disconnect and stop MongoDB instance
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}, 60000);

afterEach(async () => {
  // Clear all collections between tests
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}, 30000);

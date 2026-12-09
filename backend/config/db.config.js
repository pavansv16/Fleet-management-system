import mongoose from 'mongoose';
import dns from 'dns';

// Set reliable public DNS servers to resolve MongoDB SRV records
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch (e) {
  // Ignore if unsupported
}

export const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: 'fleet_management',
    });

    console.log('MongoDB connected successfully');
  } catch (error) {
    // No fallback: the only database is the Atlas URI from the environment.
    // Never hardcode database credentials or cluster addresses in source code.
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

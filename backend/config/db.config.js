import mongoose from 'mongoose';

// Cache the connection promise so warm Lambda invocations reuse the
// existing MongoDB connection instead of reconnecting on every request.
let connectionPromise = null;

export const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  // Already connected — reuse it.
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGODB_URI, {
        dbName: 'fleet_management',
        // Fail fast with a clear error instead of hanging until the
        // Lambda timeout if Atlas is unreachable.
        serverSelectionTimeoutMS: 10000,
      })
      .then(() => {
        console.log('MongoDB connected successfully');
        return mongoose.connection;
      })
      .catch((error) => {
        // Reset so the next invocation can retry, then throw.
        // Never process.exit() in Lambda — it kills the environment.
        connectionPromise = null;
        console.error('MongoDB connection failed:', error.message);
        throw error;
      });
  }

  return connectionPromise;
};

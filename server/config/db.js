import mongoose from 'mongoose';

/**
 * Connect to MongoDB using the provided URI or MONGODB_URI env variable.
 * @param {string} [uri]
 * @returns {Promise<typeof mongoose>}
 */
export async function connectDB(uri) {
  const connectionUri = uri || process.env.MONGODB_URI;

  if (!connectionUri) {
    throw new Error('MongoDB connection string is not configured. Set MONGODB_URI in your .env file.');
  }

  const conn = await mongoose.connect(connectionUri, {
    serverSelectionTimeoutMS: 10000
  });

  if (process.env.NODE_ENV !== 'test') {
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  }

  return conn;
}

/**
 * Close the active MongoDB connection.
 * @returns {Promise<void>}
 */
export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

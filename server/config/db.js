const mongoose = require('mongoose');

// Global connection cache for serverless environments
let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI || "mongodb+srv://REDACTED_USER:REDACTED_PASSWORD@forms.trrmzp5.mongodb.net/codelabs_forms_db?retryWrites=true&w=majority&appName=forms";

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000
    };

    cached.promise = mongoose.connect(mongoUri, opts).then((mongooseInstance) => {
      console.log(`[Forms DB] Connected to Cluster Host: ${mongooseInstance.connection.host}`);
      return mongooseInstance;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error('[Forms DB Error] Connection Failed:', e.message);
    throw e;
  }

  return cached.conn;
};

module.exports = connectDB;

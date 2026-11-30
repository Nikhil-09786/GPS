import mongoose from "mongoose";

const DIRECT_SHARD_URI = "mongodb://nikhilyadavug23_db_user:qG7srxXnllYNMero@ac-sb8kyk8-shard-00-00.4bkn1qr.mongodb.net:27017,ac-sb8kyk8-shard-00-01.4bkn1qr.mongodb.net:27017,ac-sb8kyk8-shard-00-02.4bkn1qr.mongodb.net:27017/databaseroom?ssl=true&replicaSet=atlas-q6c42h-shard-0&authSource=admin&retryWrites=true&w=majority";

const DATABASE_URL = process.env.DATABASE_CONNECTION_STRING || DIRECT_SHARD_URI;

let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = { conn: null, promise: null };
}

const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(DATABASE_URL, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000
      })
      .then((mongooseInstance) => mongooseInstance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
};

export default connectDB;
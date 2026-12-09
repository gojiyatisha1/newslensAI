import mongoose from 'mongoose';

let isConnected = false;

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/newslens';
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2500,
    });
    isConnected = true;
    console.log(`[MongoDB] Connected to database: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    isConnected = false;
    console.warn(`[MongoDB Notice] MongoDB not reachable at ${uri} (${error.message}).`);
    console.warn('[MongoDB Notice] NewsLens AI is activating resilient in-memory storage fallback. All auth, bookmarks, analytics, and chat endpoints will continue working seamlessly.');
  }
};

export const getDBStatus = () => ({
  connected: isConnected,
  provider: isConnected ? 'MongoDB' : 'Memory-Fallback',
});

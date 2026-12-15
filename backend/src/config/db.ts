import mongoose from 'mongoose';
import { env } from './env';
import './../models';

export async function connectDb(): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10_000 });
  // Make sure every index (including the unique partial slot index) exists before serving traffic.
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  console.log('MongoDB connected');
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}

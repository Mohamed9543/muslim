import mongoose from 'mongoose';
import { env } from './env';

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 3000;

export async function connectDB(retries = MAX_RETRIES): Promise<void> {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.mongodbUri);
    // eslint-disable-next-line no-console
    console.log(`[db] connected to MongoDB at ${env.mongodbUri}`);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`[db] connection failed: ${(err as Error).message}`);
    if (retries > 0) {
      // eslint-disable-next-line no-console
      console.log(`[db] retrying in ${RETRY_DELAY_MS}ms... (${retries} retries left)`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      return connectDB(retries - 1);
    }
    throw err;
  }
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}

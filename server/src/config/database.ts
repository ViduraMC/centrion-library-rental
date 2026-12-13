import mongoose from 'mongoose';

const SERVER_SELECTION_TIMEOUT_MS = 5_000;

export const connectDatabase = async (uri: string): Promise<void> => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS });
};

export const disconnectDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
};

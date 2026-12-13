import mongoose from 'mongoose';

const SERVER_SELECTION_TIMEOUT_MS = 5_000;

/** Checkout needs transactions, which a standalone MongoDB server does not support. */
const assertTransactionSupport = async (): Promise<void> => {
  const hello = await mongoose.connection.db?.admin().command({ hello: 1 });
  const isReplicaSet = Boolean(hello?.setName);
  const isShardedCluster = hello?.msg === 'isdbgrid';
  if (!isReplicaSet && !isShardedCluster) {
    throw new Error('MongoDB must run as a replica set. See "Database" in the README');
  }
};

export const connectDatabase = async (uri: string): Promise<void> => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS });
  await assertTransactionSupport();
};

export const disconnectDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
};

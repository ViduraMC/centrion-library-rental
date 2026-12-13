/**
 * Starts a real MongoDB replica set without Docker, for local development only.
 * The MongoDB binary is downloaded once; data is kept in server/.data.
 */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const PORT = 27_017;
const dbPath = fileURLToPath(new URL('../.data/db', import.meta.url));

mkdirSync(dbPath, { recursive: true });

const database = await MongoMemoryReplSet.create({
  replSet: { name: 'rs0', count: 1, storageEngine: 'wiredTiger' },
  instanceOpts: [{ port: PORT, dbPath }],
});
console.info(`MongoDB is running on port ${PORT}. Press Ctrl+C to stop it.`);

const stop = () => void database.stop({ doCleanup: false }).finally(() => process.exit(0));
process.once('SIGINT', stop);
process.once('SIGTERM', stop);

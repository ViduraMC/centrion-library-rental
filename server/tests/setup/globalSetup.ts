import { MongoMemoryReplSet } from 'mongodb-memory-server';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    mongoUri: string;
  }
}

export default async (project: TestProject) => {
  // A replica set is needed because checkout uses a transaction.
  const database = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  project.provide('mongoUri', database.getUri('library_rental_test'));
  return async () => {
    await database.stop();
  };
};

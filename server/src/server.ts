import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';

const start = async (): Promise<void> => {
  await connectDatabase(env.MONGO_URI);
  console.info('Connected to MongoDB');

  const server = createApp().listen(env.PORT, () => {
    console.info(`API listening on http://localhost:${env.PORT}/api`);
  });

  const shutDown = () => {
    server.close(() => void disconnectDatabase().finally(() => process.exit(0)));
  };
  process.once('SIGINT', shutDown);
  process.once('SIGTERM', shutDown);
};

start().catch((error: unknown) => {
  console.error('The server could not start:', error);
  process.exit(1);
});

import { env } from '#config/environment.ts';
import { createApp } from './create-app.ts';

console.info(`${'='.repeat(30)}`);
console.info(`NODE_ENV: ${env.NODE_ENV}`);
console.info(`${'='.repeat(30)}`);

const { httpServer, stop } = await createApp();

const shutdown = async (signal: NodeJS.Signals) => {
  console.info(`${signal} received, server is starting cleanup`);

  await stop();

  process.exit(0);
};
process.once('SIGTERM', (signal) => void shutdown(signal));
process.once('SIGINT', (signal) => void shutdown(signal));

httpServer.listen(env.PORT, () => {
  console.info(`Server is now up @ ${env.PORT}`);
});

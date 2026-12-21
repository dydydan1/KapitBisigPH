import { createApp } from './app';
import { loadConfig } from './config/env';

const config = loadConfig();
const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`Kapit-Bisig API listening on port ${config.port} (${config.nodeEnv}).`);
});

function shutdown(signal: string): void {
  console.log(`${signal} received. Shutting down.`);
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

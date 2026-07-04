const env = require('./src/config/env');
const connectDB = require('./src/config/db');
const app = require('./src/app');
const bootstrapAdmin = require('./src/utils/bootstrapAdmin');

async function start() {
  await connectDB();
  await bootstrapAdmin();

  const server = app.listen(env.port, () => {
    console.log(`Neristay backend running in ${env.nodeEnv} mode on port ${env.port}`);
  });

  process.on('unhandledRejection', (err) => {
    console.error('UNHANDLED REJECTION! Shutting down...', err);
    server.close(() => process.exit(1));
  });

  process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    server.close(() => process.exit(0));
  });
}

start();

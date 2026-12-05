import http from 'http';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env, isEmailConfigured, isGithubOAuthConfigured } from './config/env.js';
import { initSocketServer } from './socket/socketHandler.js';

async function startServer() {
  try {
    await connectDatabase();

    const app = createApp();
    const httpServer = http.createServer(app);
    initSocketServer(httpServer);

    httpServer.listen(env.port, () => {
      console.log(`[server] Neon Nights running on ${env.serverUrl} (${env.nodeEnv})`);
      console.log(
        `[auth]   GitHub OAuth: ${isGithubOAuthConfigured() ? 'enabled' : 'not configured (optional)'}`
      );
      console.log(
        `[email]  SMTP Mailer:  ${isEmailConfigured() ? 'enabled' : 'not configured (optional)'}`
      );
    });
  } catch (err) {
    console.error('[server] Failed to start:', err);
    process.exit(1);
  }
}

startServer();

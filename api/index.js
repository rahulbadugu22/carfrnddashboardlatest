import 'dotenv/config';
import { createApp } from '../server/app.js';

let appPromise = null;

async function getApp() {
  if (!appPromise) {
    appPromise = createApp()
      .then(({ app }) => app)
      .catch((err) => {
        appPromise = null;
        throw err;
      });
  }
  return appPromise;
}

export default async function handler(req, res) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (err) {
    console.error('[Vercel API Handler Error]', err);
    return res.status(500).json({ error: err?.message || 'Failed to initialize API server' });
  }
}

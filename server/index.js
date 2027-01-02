import dotenv from 'dotenv';
dotenv.config({ override: true });
import { createApp } from './app.js';

const PORT = process.env.PORT || 5100;

createApp()
  .then(({ app }) => {
    app.listen(PORT, () => {
      console.log(`CarFrnd PostgreSQL API Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start CarFrnd server:', err);
    process.exit(1);
  });

import dotenv from 'dotenv';
dotenv.config({ override: true });
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 5100);
const { app } = await createApp();

app.listen(PORT, () => {
  console.log(`CarFrnd PostgreSQL API Server running on http://localhost:${PORT}`);
});

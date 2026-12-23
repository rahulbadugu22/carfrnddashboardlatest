import 'dotenv/config';
import { initDatabase } from './db.js';

const pool = await initDatabase({ forceMigrate: true });
const tables = await pool.query(`
  SELECT
    (SELECT COUNT(*)::int FROM users) AS users_count,
    (SELECT COUNT(*)::int FROM roles) AS roles_count,
    (SELECT COUNT(*)::int FROM permissions) AS permissions_count,
    (SELECT COUNT(*)::int FROM sectors) AS sectors_count,
    (SELECT COUNT(*)::int FROM parking_reasons) AS parking_reasons_count,
    (SELECT COUNT(*)::int FROM platform_settings) AS settings_count,
    (SELECT COUNT(*)::int FROM commission_rules) AS commission_rules_count
`);

console.log('Supabase / PostgreSQL schema & seed verified:', tables.rows[0]);
await pool.end();

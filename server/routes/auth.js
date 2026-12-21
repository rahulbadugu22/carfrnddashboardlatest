import express from 'express';
import { hashPassword, loadUserContext, signToken, verifyPassword, writeAuditLog } from '../auth.js';

export function createAuthRouter(db, { requireAuth }) {
  const router = express.Router();

  router.post('/login', async (req, res) => {
    const { identifier, username, email, phone, password } = req.body || {};
    const rawId = String(identifier || username || email || phone || '').trim();
    const loginId = rawId.toLowerCase();
    const phone10 = rawId.replace(/\D/g, '').slice(-10);

    if (!loginId || !password) {
      return res.status(400).json({ error: 'Email, mobile number, or username and password are required.' });
    }

    const rowRes = await db.query(
      `SELECT id, password_hash, is_active FROM users
       WHERE LOWER(username) = $1
          OR LOWER(email) = $1
          OR ($2 != '' AND LENGTH($2) = 10 AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $2)
       LIMIT 1`,
      [loginId, phone10]
    );
    const row = rowRes.rows[0];

    if (!row || !verifyPassword(String(password), row.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials. Please check your email/mobile and password.' });
    }

    if (!row.is_active) {
      return res.status(403).json({ error: 'This account is deactivated. Please contact the Super Admin.' });
    }

    await db.query(`UPDATE users SET last_login_at = NOW() WHERE id = $1`, [row.id]);

    const user = await loadUserContext(db, row.id);
    const token = signToken({ sub: user.id, role: user.role_key });

    await writeAuditLog(db, user, 'USER_LOGIN', 'user', user.id, {
      username: user.username,
      role: user.role_key,
    });

    res.json({ token, user });
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  router.post('/change-password', requireAuth, async (req, res) => {
    const { current_password, new_password } = req.body || {};
    if (!current_password || !new_password || String(new_password).length < 6) {
      return res.status(400).json({ error: 'Current password and a new password (min 6 characters) are required.' });
    }

    const rowRes = await db.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const row = rowRes.rows[0];
    if (!row || !verifyPassword(String(current_password), row.password_hash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    await db.query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [
      hashPassword(String(new_password)),
      req.user.id,
    ]);

    await writeAuditLog(db, req.user, 'SELF_PASSWORD_CHANGED', 'user', req.user.id);
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  return router;
}

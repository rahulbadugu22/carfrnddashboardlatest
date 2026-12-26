import crypto from 'node:crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'carfrnd_website_super_secret_change_in_production_2026';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHash] = storedHash.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHash, 'hex');
  if (derived.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derived, originalBuf);
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function signToken(payload, expiresInSeconds = 60 * 60 * 24) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(JSON.stringify({ ...payload, iat: now, exp: now + expiresInSeconds }));
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(base64UrlDecode(body));
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function resolveUserPermissions(db, userId, roleId) {
  const roleRes = await db.query(
    'SELECT permission_key FROM role_permissions WHERE role_id = $1',
    [roleId]
  );
  const permSet = new Set(roleRes.rows.map((r) => r.permission_key));

  const ovRes = await db.query(
    'SELECT permission_key, effect FROM user_permission_overrides WHERE user_id = $1',
    [userId]
  );

  for (const ov of ovRes.rows) {
    if (ov.effect === 'allow') {
      permSet.add(ov.permission_key);
    } else if (ov.effect === 'deny') {
      permSet.delete(ov.permission_key);
    }
  }
  return Array.from(permSet).sort();
}

export async function loadUserContext(db, userId) {
  const userRes = await db.query(
    `SELECT u.id, u.username, u.email, u.full_name, u.phone, u.emergency_stations_json, u.role_id, u.apartment_id,
            u.is_active, u.last_login_at, u.created_at,
            r.key AS role_key, r.name AS role_name, r.scope_type AS role_scope_type,
            a.name AS apartment_name, a.code AS apartment_code
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN apartments a ON a.id = u.apartment_id
     WHERE u.id = $1`,
    [userId]
  );

  const user = userRes.rows[0];
  if (!user) return null;

  const permissions = await resolveUserPermissions(db, user.id, user.role_id);
  const ovRes = await db.query(
    'SELECT permission_key, effect FROM user_permission_overrides WHERE user_id = $1',
    [user.id]
  );

  return {
    ...user,
    emergency_stations: Array.isArray(user.emergency_stations_json) ? user.emergency_stations_json : [],
    is_active: Boolean(user.is_active),
    is_super_admin: user.role_key === 'super_admin' || user.role_scope_type === 'global',
    permissions,
    overrides: ovRes.rows,
  };
}

export function createAuthMiddleware(db) {
  async function requireAuth(req, res, next) {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const decoded = verifyToken(token);
      if (!decoded || !decoded.sub) {
        return res.status(401).json({ error: 'Authentication required. Please log in.' });
      }

      const user = await loadUserContext(db, decoded.sub);
      if (!user) {
        return res.status(401).json({ error: 'Account not found.' });
      }
      if (!user.is_active) {
        return res.status(403).json({ error: 'Your account has been deactivated by the Super Admin.' });
      }

      req.user = user;
      next();
    } catch (err) {
      next(err);
    }
  }

  function requirePermission(...requiredPerms) {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required.' });
      }
      const hasAll = requiredPerms.every((perm) => req.user.permissions.includes(perm));
      if (!hasAll) {
        return res.status(403).json({
          error: 'Access denied. You do not have permission to perform this action.',
          missing_permissions: requiredPerms.filter((p) => !req.user.permissions.includes(p)),
        });
      }
      next();
    };
  }

  function requireAnyPermission(...anyPerms) {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required.' });
      }
      const hasOne = anyPerms.some((perm) => req.user.permissions.includes(perm));
      if (!hasOne) {
        return res.status(403).json({
          error: 'Access denied. You do not have permission to access this resource.',
        });
      }
      next();
    };
  }

  return { requireAuth, requirePermission, requireAnyPermission };
}

export async function writeAuditLog(db, actor, action, targetType, targetId, details = {}) {
  await db.query(
    `INSERT INTO audit_logs (actor_user_id, actor_username, action, target_type, target_id, details_json)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      actor?.id ?? null,
      actor?.username ?? 'system',
      action,
      targetType,
      String(targetId),
      JSON.stringify(details),
    ]
  );
}

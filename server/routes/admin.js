import express from 'express';
import { hashPassword, loadUserContext, writeAuditLog } from '../auth.js';
import { withTransaction } from '../db.js';
import { isValidPhone, normalizePhone, sanitizeEmergencyStations } from '../utils/helpers.js';

export function createAdminRouter(db, { requireAuth, requirePermission, requireAnyPermission }) {
  const router = express.Router();

  router.get('/permissions', requireAuth, requireAnyPermission('users.view', 'users.manage', 'roles.manage'), async (req, res) => {
    const permissions = (await db.query('SELECT * FROM permissions ORDER BY category, key')).rows;
    res.json({ permissions });
  });

  router.get('/roles', requireAuth, requireAnyPermission('users.view', 'users.manage', 'roles.manage'), async (req, res) => {
    const roles = (await db.query('SELECT * FROM roles ORDER BY id ASC')).rows;

    const enriched = await Promise.all(
      roles.map(async (r) => {
        const permsRes = await db.query('SELECT permission_key FROM role_permissions WHERE role_id = $1', [r.id]);
        const cntRes = await db.query('SELECT COUNT(*)::int AS cnt FROM users WHERE role_id = $1', [r.id]);
        return {
          ...r,
          is_system: Boolean(r.is_system),
          permissions: permsRes.rows.map((p) => p.permission_key),
          user_count: cntRes.rows[0].cnt,
        };
      })
    );
    res.json({ roles: enriched });
  });

  router.post('/roles', requireAuth, requirePermission('roles.manage'), async (req, res) => {
    const { name, key, description = '', scope_type = 'apartment', permissions = [] } = req.body || {};
    if (!name || !key) {
      return res.status(400).json({ error: 'Role name and key are required.' });
    }
    const cleanKey = String(key).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!['global', 'apartment'].includes(scope_type)) {
      return res.status(400).json({ error: 'scope_type must be global or apartment.' });
    }

    const exists = (await db.query('SELECT id FROM roles WHERE key = $1', [cleanKey])).rows[0];
    if (exists) {
      return res.status(409).json({ error: `Role key "${cleanKey}" already exists.` });
    }

    try {
      const created = await withTransaction(db, async (client) => {
        const roleRes = await client.query(
          `INSERT INTO roles (key, name, description, is_system, scope_type)
           VALUES ($1, $2, $3, FALSE, $4) RETURNING *`,
          [cleanKey, String(name).trim(), String(description).trim(), scope_type]
        );
        const role = roleRes.rows[0];
        for (const p of permissions) {
          await client.query(
            'INSERT INTO role_permissions (role_id, permission_key) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [role.id, p]
          );
        }
        await client.query(
          `INSERT INTO audit_logs (actor_user_id, actor_username, action, target_type, target_id, details_json)
           VALUES ($1, $2, 'ROLE_CREATED', 'role', $3, $4)`,
          [req.user.id, req.user.username, cleanKey, JSON.stringify({ permissions })]
        );
        return role;
      });

      res.status(201).json({
        role: {
          ...created,
          is_system: false,
          permissions,
          user_count: 0,
        },
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.put('/roles/:id/permissions', requireAuth, requirePermission('roles.manage'), async (req, res) => {
    const id = Number(req.params.id);
    const { permissions = [], name, description } = req.body || {};
    const role = (await db.query('SELECT * FROM roles WHERE id = $1', [id])).rows[0];
    if (!role) {
      return res.status(404).json({ error: 'Role not found.' });
    }

    const finalPerms = new Set(Array.isArray(permissions) ? permissions : []);
    if (role.key === 'super_admin') {
      finalPerms.add('dashboard.super_admin');
      finalPerms.add('users.view');
      finalPerms.add('users.manage');
      finalPerms.add('users.change_password');
      finalPerms.add('roles.manage');
    }

    try {
      await withTransaction(db, async (client) => {
        if (name !== undefined || description !== undefined) {
          await client.query('UPDATE roles SET name = $1, description = $2 WHERE id = $3', [
            name !== undefined ? String(name).trim() : role.name,
            description !== undefined ? String(description).trim() : role.description,
            id,
          ]);
        }
        await client.query('DELETE FROM role_permissions WHERE role_id = $1', [id]);
        for (const permKey of finalPerms) {
          await client.query(
            'INSERT INTO role_permissions (role_id, permission_key) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [id, permKey]
          );
        }
        await client.query(
          `INSERT INTO audit_logs (actor_user_id, actor_username, action, target_type, target_id, details_json)
           VALUES ($1, $2, 'ROLE_PERMISSIONS_UPDATED', 'role', $3, $4)`,
          [req.user.id, req.user.username, role.key, JSON.stringify({ permissions: Array.from(finalPerms) })]
        );
      });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }

    res.json({ ok: true, permissions: Array.from(finalPerms) });
  });

  router.get('/users', requireAuth, requirePermission('users.view'), async (req, res) => {
    let rows;
    if (req.user.is_super_admin) {
      rows = (await db.query('SELECT id FROM users ORDER BY id ASC')).rows;
    } else if (req.user.apartment_id) {
      rows = (
        await db.query(
          `SELECT u.id FROM users u
           JOIN roles r ON r.id = u.role_id
           WHERE u.apartment_id = $1 AND r.key != 'super_admin'
           ORDER BY u.id ASC`,
          [req.user.apartment_id]
        )
      ).rows;
    } else {
      rows = [];
    }

    const users = await Promise.all(rows.map((r) => loadUserContext(db, r.id)));
    res.json({ users });
  });

  router.post('/users', requireAuth, requirePermission('users.manage'), async (req, res) => {
    const {
      username,
      email = null,
      full_name,
      phone = '',
      password,
      role_id,
      role_key,
      apartment_id = null,
      is_active = true,
      overrides = [],
      emergency_stations = [],
    } = req.body || {};

    if (!username || !full_name || !password || String(password).length < 6) {
      return res.status(400).json({
        error: 'Username, full name, and a password (min 6 characters) are required.',
      });
    }

    let role = null;
    if (role_id) {
      role = (await db.query('SELECT * FROM roles WHERE id = $1', [Number(role_id)])).rows[0];
    } else if (role_key) {
      role = (await db.query('SELECT * FROM roles WHERE key = $1', [String(role_key)])).rows[0];
    }

    if (!role) {
      return res.status(400).json({ error: 'A valid role is required.' });
    }

    if (role.scope_type === 'apartment' && !apartment_id) {
      return res.status(400).json({ error: `Role "${role.name}" requires an assigned apartment.` });
    }

    const cleanPhone = phone ? normalizePhone(phone) : '';
    if (cleanPhone && !isValidPhone(cleanPhone)) {
      return res.status(400).json({ error: 'Please provide a valid 10-digit phone number.' });
    }

    const cleanUsername = String(username).trim().toLowerCase();
    const cleanEmail = email ? String(email).trim().toLowerCase() : null;

    let cleanStations = [];
    try {
      cleanStations = sanitizeEmergencyStations(emergency_stations);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }

    try {
      const newUserId = await withTransaction(db, async (client) => {
        const userRes = await client.query(
          `INSERT INTO users (username, email, full_name, phone, emergency_stations_json, password_hash, role_id, apartment_id, is_active)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9) RETURNING id`,
          [
            cleanUsername,
            cleanEmail,
            String(full_name).trim(),
            cleanPhone,
            JSON.stringify(cleanStations),
            hashPassword(String(password)),
            role.id,
            role.scope_type === 'global' ? null : Number(apartment_id),
            Boolean(is_active),
          ]
        );

        const uid = userRes.rows[0].id;
        if (Array.isArray(overrides) && overrides.length > 0) {
          for (const ov of overrides) {
            if (ov.permission_key && ['allow', 'deny'].includes(ov.effect)) {
              await client.query(
                `INSERT INTO user_permission_overrides (user_id, permission_key, effect)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (user_id, permission_key) DO UPDATE SET effect = EXCLUDED.effect`,
                [uid, ov.permission_key, ov.effect]
              );
            }
          }
        }

        await client.query(
          `INSERT INTO audit_logs (actor_user_id, actor_username, action, target_type, target_id, details_json)
           VALUES ($1, $2, 'USER_CREATED', 'user', $3, $4)`,
          [req.user.id, req.user.username, String(uid), JSON.stringify({ username: cleanUsername, role: role.key, apartment_id })]
        );

        return uid;
      });

      const created = await loadUserContext(db, newUserId);
      res.status(201).json({ user: created });
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'Username or email is already taken.' });
      }
      return res.status(400).json({ error: err.message });
    }
  });

  router.patch('/users/:id', requireAuth, requirePermission('users.manage'), async (req, res) => {
    const id = Number(req.params.id);
    const existing = (await db.query('SELECT * FROM users WHERE id = $1', [id])).rows[0];
    if (!existing) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const { full_name, email, phone, role_id, apartment_id, is_active, overrides, emergency_stations } = req.body || {};

    let nextRoleId = existing.role_id;
    if (role_id !== undefined) {
      const roleRow = (await db.query('SELECT * FROM roles WHERE id = $1', [Number(role_id)])).rows[0];
      if (!roleRow) {
        return res.status(400).json({ error: 'Invalid role_id.' });
      }
      nextRoleId = roleRow.id;
    }

    const roleMeta = (await db.query('SELECT * FROM roles WHERE id = $1', [nextRoleId])).rows[0];
    let nextApartmentId =
      apartment_id !== undefined ? (apartment_id ? Number(apartment_id) : null) : existing.apartment_id;
    if (roleMeta.scope_type === 'global') {
      nextApartmentId = null;
    } else if (!nextApartmentId) {
      return res.status(400).json({ error: `Role "${roleMeta.name}" requires an assigned apartment.` });
    }

    if (id === req.user.id && is_active === false) {
      return res.status(400).json({ error: 'You cannot deactivate your own active Super Admin account.' });
    }

    const cleanPhone = phone !== undefined ? normalizePhone(phone) : existing.phone;
    if (phone && cleanPhone && !isValidPhone(cleanPhone)) {
      return res.status(400).json({ error: 'Please provide a valid phone number.' });
    }

    let nextStations = Array.isArray(existing.emergency_stations_json) ? existing.emergency_stations_json : [];
    if (emergency_stations !== undefined) {
      try {
        nextStations = sanitizeEmergencyStations(emergency_stations);
      } catch (err) {
        return res.status(400).json({ error: err.message });
      }
    }

    try {
      await withTransaction(db, async (client) => {
        await client.query(
          `UPDATE users
           SET full_name = $1, email = $2, phone = $3, role_id = $4, apartment_id = $5, is_active = $6, emergency_stations_json = $7::jsonb, updated_at = NOW()
           WHERE id = $8`,
          [
            full_name !== undefined ? String(full_name).trim() : existing.full_name,
            email !== undefined ? (email ? String(email).trim().toLowerCase() : null) : existing.email,
            cleanPhone,
            nextRoleId,
            nextApartmentId,
            is_active !== undefined ? Boolean(is_active) : existing.is_active,
            JSON.stringify(nextStations),
            id,
          ]
        );

        if (Array.isArray(overrides)) {
          await client.query('DELETE FROM user_permission_overrides WHERE user_id = $1', [id]);
          for (const ov of overrides) {
            if (ov.permission_key && ['allow', 'deny'].includes(ov.effect)) {
              if (
                id === req.user.id &&
                ov.effect === 'deny' &&
                ['users.manage', 'dashboard.super_admin'].includes(ov.permission_key)
              ) {
                continue;
              }
              await client.query(
                `INSERT INTO user_permission_overrides (user_id, permission_key, effect)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (user_id, permission_key) DO UPDATE SET effect = EXCLUDED.effect`,
                [id, ov.permission_key, ov.effect]
              );
            }
          }
        }

        await client.query(
          `INSERT INTO audit_logs (actor_user_id, actor_username, action, target_type, target_id, details_json)
           VALUES ($1, $2, 'USER_UPDATED', 'user', $3, $4)`,
          [
            req.user.id,
            req.user.username,
            String(id),
            JSON.stringify({
              role_id: nextRoleId,
              apartment_id: nextApartmentId,
              is_active,
              overrides_updated: Array.isArray(overrides),
            }),
          ]
        );
      });
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'Email already in use by another account.' });
      }
      return res.status(400).json({ error: err.message });
    }

    res.json({ user: await loadUserContext(db, id) });
  });

  router.put('/users/:id/emergency-stations', requireAuth, requirePermission('users.manage'), async (req, res) => {
    const id = Number(req.params.id);
    const existing = (await db.query('SELECT id, username FROM users WHERE id = $1', [id])).rows[0];
    if (!existing) {
      return res.status(404).json({ error: 'User not found.' });
    }

    let stations = [];
    try {
      stations = sanitizeEmergencyStations(req.body?.emergency_stations);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }

    await db.query(
      `UPDATE users SET emergency_stations_json = $1::jsonb, updated_at = NOW() WHERE id = $2`,
      [JSON.stringify(stations), id]
    );

    await writeAuditLog(db, req.user, 'SECURITY_EMERGENCY_STATIONS_UPDATED', 'user', id, {
      target_username: existing.username,
      station_count: stations.length,
    });

    res.json({ ok: true, user: await loadUserContext(db, id) });
  });

  router.post('/users/:id/change-password', requireAuth, requirePermission('users.change_password'), async (req, res) => {
    const id = Number(req.params.id);
    const { new_password } = req.body || {};

    if (!new_password || String(new_password).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const user = (await db.query('SELECT id, username FROM users WHERE id = $1', [id])).rows[0];
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    await db.query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [
      hashPassword(String(new_password)),
      id,
    ]);

    await writeAuditLog(db, req.user, 'ADMIN_PASSWORD_RESET', 'user', id, { target_username: user.username });
    res.json({ ok: true, message: `Password updated for ${user.username}.` });
  });

  router.get('/audit-logs', requireAuth, requirePermission('audit.view'), async (req, res) => {
    const logs = (
      await db.query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 150')
    ).rows.map((l) => ({
      ...l,
      details: l.details_json || {},
    }));
    res.json({ logs });
  });

  return router;
}

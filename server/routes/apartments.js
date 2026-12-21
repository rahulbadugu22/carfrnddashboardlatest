import express from 'express';
import { writeAuditLog } from '../auth.js';

export function createApartmentsRouter(db, { requireAuth, requirePermission }) {
  const router = express.Router();

  router.get('/', requireAuth, requirePermission('apartments.view'), async (req, res) => {
    let aptRes;
    if (req.user.is_super_admin) {
      aptRes = await db.query('SELECT * FROM apartments ORDER BY id ASC');
    } else if (req.user.apartment_id) {
      aptRes = await db.query('SELECT * FROM apartments WHERE id = $1', [req.user.apartment_id]);
    } else {
      aptRes = { rows: [] };
    }

    const apartments = await Promise.all(
      aptRes.rows.map(async (a) => {
        const statsRes = await db.query(
          `SELECT
             (SELECT COUNT(*)::int FROM qr_stickers WHERE apartment_id = $1 AND status = 'active') AS active_qrs,
             (SELECT COUNT(DISTINCT customer_id)::int FROM qr_stickers WHERE apartment_id = $1 AND status = 'active' AND customer_id IS NOT NULL) AS total_customers,
             (SELECT COUNT(*)::int FROM users u JOIN roles r ON r.id = u.role_id WHERE u.apartment_id = $1 AND r.key = 'security' AND u.is_active = TRUE) AS security_count,
             (SELECT COUNT(*)::int FROM sos_alerts WHERE apartment_id = $1 AND status != 'Resolved') AS open_sos`,
          [a.id]
        );
        return {
          ...a,
          is_active: Boolean(a.is_active),
          blocks: Array.isArray(a.blocks_json) ? a.blocks_json : [],
          ...statsRes.rows[0],
        };
      })
    );

    res.json({ apartments });
  });

  router.post('/', requireAuth, requirePermission('apartments.manage'), async (req, res) => {
    const { name, code, city = '', address = '', blocks = [] } = req.body || {};
    if (!name || !code) {
      return res.status(400).json({ error: 'Apartment name and code are required.' });
    }

    const cleanCode = String(code).trim().toUpperCase().replace(/\s+/g, '-');
    const cleanBlocks = Array.isArray(blocks)
      ? blocks.map((b) => String(b).trim()).filter(Boolean)
      : String(blocks || '')
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean);

    try {
      const insertRes = await db.query(
        `INSERT INTO apartments (name, code, city, address, blocks_json)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [String(name).trim(), cleanCode, String(city).trim(), String(address).trim(), JSON.stringify(cleanBlocks)]
      );
      const created = insertRes.rows[0];

      await writeAuditLog(db, req.user, 'APARTMENT_CREATED', 'apartment', created.id, {
        name: created.name,
        code: created.code,
      });

      res.status(201).json({
        apartment: {
          ...created,
          is_active: Boolean(created.is_active),
          blocks: Array.isArray(created.blocks_json) ? created.blocks_json : [],
        },
      });
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'An apartment with this name or code already exists.' });
      }
      return res.status(500).json({ error: err.message });
    }
  });

  router.patch('/:id', requireAuth, requirePermission('apartments.manage'), async (req, res) => {
    const id = Number(req.params.id);
    const existing = (await db.query('SELECT * FROM apartments WHERE id = $1', [id])).rows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Apartment not found.' });
    }

    const { name, code, city, address, blocks, is_active } = req.body || {};
    const cleanBlocks =
      blocks === undefined
        ? existing.blocks_json
        : Array.isArray(blocks)
        ? blocks.map((b) => String(b).trim()).filter(Boolean)
        : String(blocks || '')
            .split(',')
            .map((b) => b.trim())
            .filter(Boolean);

    try {
      const updatedRes = await db.query(
        `UPDATE apartments
         SET name = $1, code = $2, city = $3, address = $4, blocks_json = $5, is_active = $6
         WHERE id = $7 RETURNING *`,
        [
          name !== undefined ? String(name).trim() : existing.name,
          code !== undefined ? String(code).trim().toUpperCase().replace(/\s+/g, '-') : existing.code,
          city !== undefined ? String(city).trim() : existing.city,
          address !== undefined ? String(address).trim() : existing.address,
          JSON.stringify(cleanBlocks),
          is_active !== undefined ? Boolean(is_active) : existing.is_active,
          id,
        ]
      );
      const updated = updatedRes.rows[0];

      await writeAuditLog(db, req.user, 'APARTMENT_UPDATED', 'apartment', id, { name: updated.name });
      res.json({
        apartment: {
          ...updated,
          is_active: Boolean(updated.is_active),
          blocks: Array.isArray(updated.blocks_json) ? updated.blocks_json : [],
        },
      });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  });

  return router;
}

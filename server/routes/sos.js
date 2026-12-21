import express from 'express';
import { writeAuditLog } from '../auth.js';
import { UNAUTHORIZED_APARTMENT_ERROR } from './security.js';

export function createSosRouter(db, { requireAuth, requirePermission }) {
  const router = express.Router();

  router.post('/', requireAuth, requirePermission('sos.create'), async (req, res) => {
    const { sticker_id, alert_type, notes = '' } = req.body || {};

    if (!sticker_id || !['medical', 'fire', 'police'].includes(alert_type)) {
      return res.status(400).json({ error: 'sticker_id and alert_type (medical | fire | police) are required.' });
    }

    const row = (
      await db.query(
        `SELECT q.*, c.full_name AS customer_name, c.phone AS customer_phone, c.emergency_contact,
                a.name AS apartment_name
         FROM qr_stickers q
         LEFT JOIN customers c ON c.id = q.customer_id
         LEFT JOIN apartments a ON a.id = q.apartment_id
         WHERE q.sticker_id = $1`,
        [String(sticker_id).trim()]
      )
    ).rows[0];

    if (!row) {
      return res.status(404).json({ error: 'QR sticker not found.' });
    }
    if (row.status === 'deactivated') {
      return res.status(403).json({ error: 'Cannot create SOS for a deactivated QR code.' });
    }
    if (row.status !== 'active' || !row.customer_id) {
      return res.status(400).json({ error: 'QR sticker is not active.' });
    }

    if (!req.user.is_super_admin) {
      if (!req.user.apartment_id || row.apartment_id !== req.user.apartment_id) {
        return res.status(403).json({ error: UNAUTHORIZED_APARTMENT_ERROR });
      }
    }

    const maxId = (await db.query('SELECT COALESCE(MAX(id), 0)::int AS max_id FROM sos_alerts')).rows[0].max_id;
    const alertCode = `SOS-${1001 + maxId}`;

    const insertRes = await db.query(
      `INSERT INTO sos_alerts (
        alert_code, alert_type, status, apartment_id, qr_sticker_id, sticker_id, customer_id,
        customer_name, customer_phone, emergency_contact, block, flat_number,
        vehicle_reg_number, vehicle_make, vehicle_model, notes,
        triggered_by, triggered_by_name, triggered_by_phone
      ) VALUES ($1, $2, 'New', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
      RETURNING id`,
      [
        alertCode,
        alert_type,
        row.apartment_id,
        row.id,
        row.sticker_id,
        row.customer_id,
        row.customer_name,
        row.customer_phone,
        row.emergency_contact,
        row.block,
        row.flat_number,
        row.vehicle_reg_number,
        row.vehicle_make,
        row.vehicle_model,
        String(notes || '').trim(),
        req.user.id,
        req.user.full_name,
        req.user.phone || '',
      ]
    );

    const created = (
      await db.query(
        `SELECT s.*, a.name AS apartment_name, a.code AS apartment_code
         FROM sos_alerts s
         JOIN apartments a ON a.id = s.apartment_id
         WHERE s.id = $1`,
        [insertRes.rows[0].id]
      )
    ).rows[0];

    await writeAuditLog(db, req.user, 'SOS_ALERT_CREATED', 'sos_alert', created.alert_code, {
      alert_type,
      apartment_id: row.apartment_id,
      sticker_id: row.sticker_id,
      vehicle_reg_number: row.vehicle_reg_number,
    });

    res.status(201).json({ alert: created });
  });

  router.get('/', requireAuth, requirePermission('sos.view'), async (req, res) => {
    const { apartment_id, status, alert_type } = req.query;
    const conditions = [];
    const params = [];
    const addParam = (val) => {
      params.push(val);
      return `$${params.length}`;
    };

    if (!req.user.is_super_admin) {
      if (!req.user.apartment_id) {
        return res.json({ alerts: [] });
      }
      conditions.push(`s.apartment_id = ${addParam(req.user.apartment_id)}`);
    } else if (apartment_id) {
      conditions.push(`s.apartment_id = ${addParam(Number(apartment_id))}`);
    }

    if (status) {
      conditions.push(`s.status = ${addParam(String(status))}`);
    }

    if (alert_type) {
      conditions.push(`s.alert_type = ${addParam(String(alert_type))}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const alerts = (
      await db.query(
        `SELECT s.*, a.name AS apartment_name, a.code AS apartment_code,
                ack.full_name AS acknowledged_by_name,
                res.full_name AS resolved_by_name
         FROM sos_alerts s
         JOIN apartments a ON a.id = s.apartment_id
         LEFT JOIN users ack ON ack.id = s.acknowledged_by
         LEFT JOIN users res ON res.id = s.resolved_by
         ${where}
         ORDER BY CASE s.status WHEN 'New' THEN 0 WHEN 'Acknowledged' THEN 1 ELSE 2 END, s.id DESC`,
        params
      )
    ).rows;

    res.json({ alerts });
  });

  router.patch('/:id/status', requireAuth, requirePermission('sos.manage_status'), async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body || {};

    if (!['New', 'Acknowledged', 'Resolved'].includes(status)) {
      return res.status(400).json({ error: 'Status must be New, Acknowledged, or Resolved.' });
    }

    const existing = (await db.query('SELECT * FROM sos_alerts WHERE id = $1', [id])).rows[0];
    if (!existing) {
      return res.status(404).json({ error: 'SOS alert not found.' });
    }

    if (!req.user.is_super_admin && existing.apartment_id !== req.user.apartment_id) {
      return res.status(403).json({ error: 'You are not authorized to update SOS alerts for another apartment.' });
    }

    if (status === 'Acknowledged') {
      await db.query(
        `UPDATE sos_alerts
         SET status = 'Acknowledged', acknowledged_by = $1, acknowledged_at = NOW(), updated_at = NOW()
         WHERE id = $2`,
        [req.user.id, id]
      );
    } else if (status === 'Resolved') {
      await db.query(
        `UPDATE sos_alerts
         SET status = 'Resolved',
             acknowledged_by = COALESCE(acknowledged_by, $1),
             acknowledged_at = COALESCE(acknowledged_at, NOW()),
             resolved_by = $1,
             resolved_at = NOW(),
             updated_at = NOW()
         WHERE id = $2`,
        [req.user.id, id]
      );
    } else {
      await db.query(
        `UPDATE sos_alerts
         SET status = 'New', acknowledged_by = NULL, acknowledged_at = NULL, resolved_by = NULL, resolved_at = NULL, updated_at = NOW()
         WHERE id = $1`,
        [id]
      );
    }

    const updated = (
      await db.query(
        `SELECT s.*, a.name AS apartment_name, a.code AS apartment_code,
                ack.full_name AS acknowledged_by_name,
                res.full_name AS resolved_by_name
         FROM sos_alerts s
         JOIN apartments a ON a.id = s.apartment_id
         LEFT JOIN users ack ON ack.id = s.acknowledged_by
         LEFT JOIN users res ON res.id = s.resolved_by
         WHERE s.id = $1`,
        [id]
      )
    ).rows[0];

    await writeAuditLog(db, req.user, 'SOS_STATUS_UPDATED', 'sos_alert', updated.alert_code, {
      from_status: existing.status,
      to_status: status,
    });

    res.json({ alert: updated });
  });

  return router;
}

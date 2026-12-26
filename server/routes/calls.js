import express from 'express';
import { writeAuditLog } from '../auth.js';
import { triggerExotelCall, getExotelCallStatus, isExotelConfigured } from '../services/exotel.js';
import { normalizePhone, isValidPhone, extractCallDurationSeconds } from '../utils/helpers.js';
import { UNAUTHORIZED_APARTMENT_ERROR } from './security.js';

export function createCallsRouter(db, { requireAuth, requirePermission }) {
  const router = express.Router();

  router.post('/exotel', requireAuth, requirePermission('calls.initiate'), async (req, res) => {
    const { sticker_id, target_type = 'customer', caller_phone } = req.body || {};

    if (!sticker_id || !['customer', 'emergency_contact'].includes(target_type)) {
      return res.status(400).json({ error: 'sticker_id and valid target_type (customer | emergency_contact) are required.' });
    }

    const row = (
      await db.query(
        `SELECT q.*, c.phone AS customer_phone, c.emergency_contact, c.apartment_id AS customer_apartment_id
         FROM qr_stickers q
         LEFT JOIN customers c ON c.id = q.customer_id
         WHERE UPPER(q.sticker_id) = UPPER($1)
            OR UPPER(COALESCE(q.serial_number, '')) = UPPER($1)`,
        [String(sticker_id).trim()]
      )
    ).rows[0];

    if (!row) {
      return res.status(404).json({ error: 'QR sticker not found.' });
    }
    if (row.status === 'deactivated') {
      return res.status(403).json({ error: 'This QR code has been deactivated and cannot be called.' });
    }
    if (row.status !== 'active' || !row.customer_phone) {
      return res.status(400).json({ error: 'This QR sticker is not active.' });
    }

    const effectiveApartmentId = row.apartment_id || row.customer_apartment_id || null;
    if (!req.user.is_super_admin) {
      if (!req.user.apartment_id || effectiveApartmentId !== req.user.apartment_id) {
        return res.status(403).json({ error: UNAUTHORIZED_APARTMENT_ERROR });
      }
    }

    const rawCallerPhone = caller_phone || req.user.phone || '';
    const callerPhone = normalizePhone(rawCallerPhone).slice(-10);
    if (!isValidPhone(callerPhone) || callerPhone.length < 10) {
      return res.status(400).json({
        error: 'A valid 10-digit caller mobile number is required on your Security / Admin profile to bridge the Exotel call.',
      });
    }

    const calleePhone = target_type === 'emergency_contact' ? row.emergency_contact : row.customer_phone;
    if (!calleePhone) {
      return res.status(400).json({
        error: `No ${target_type === 'emergency_contact' ? 'emergency contact' : 'owner'} phone number is saved on this sticker.`,
      });
    }

    try {
      const call = await triggerExotelCall(db, {
        callerRole: req.user.role_key,
        callerUserId: req.user.id,
        callerPhone,
        calleeType: target_type,
        calleePhone,
        stickerId: row.sticker_id,
        apartmentId: effectiveApartmentId,
        customField: `GateDesk:${row.sticker_id}:${target_type}`,
      });

      await writeAuditLog(db, req.user, 'EXOTEL_CALL_INITIATED', 'qr_sticker', row.sticker_id, {
        target_type,
        call_sid: call.call_sid,
        mode: call.mode,
      });

      res.json({ ok: true, call });
    } catch (err) {
      res.status(502).json({ error: err.message || 'Exotel call initiation failed.' });
    }
  });

  router.get('/:callSid/status', requireAuth, requirePermission('calls.initiate'), async (req, res) => {
    try {
      const statusRes = await getExotelCallStatus(db, req.params.callSid);
      return res.json(statusRes);
    } catch (err) {
      return res.status(502).json({ error: err.message || 'Failed to fetch Exotel call status.' });
    }
  });

  router.get('/logs', requireAuth, requirePermission('calls.view_logs'), async (req, res) => {
    const conditions = [];
    const params = [];

    if (!req.user.is_super_admin) {
      if (!req.user.apartment_id) return res.json({ logs: [] });
      params.push(req.user.apartment_id);
      conditions.push(`l.apartment_id = $${params.length}`);
    } else if (req.query.apartment_id && /^\d+$/.test(String(req.query.apartment_id))) {
      params.push(Number(req.query.apartment_id));
      conditions.push(`l.apartment_id = $${params.length}`);
    }

    const statusFilter = String(req.query.status || '').trim();
    if (statusFilter) {
      params.push(statusFilter);
      conditions.push(`LOWER(l.status) = LOWER($${params.length})`);
    }

    const fromDate = String(req.query.from_date || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(fromDate)) {
      params.push(fromDate);
      conditions.push(`(l.created_at AT TIME ZONE 'Asia/Kolkata')::date >= $${params.length}::date`);
    }

    const toDate = String(req.query.to_date || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
      params.push(toDate);
      conditions.push(`(l.created_at AT TIME ZONE 'Asia/Kolkata')::date <= $${params.length}::date`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    // Optionally refresh recent non-terminal live Exotel calls so status & duration stay accurate
    if (req.query.sync === 'true' && isExotelConfigured()) {
      const pendingRes = await db.query(
        `SELECT l.call_sid
         FROM call_logs l
         ${where ? `${where} AND` : 'WHERE'} l.mode = 'live'
           AND LOWER(l.status) IN ('queued', 'in-progress', 'ringing', 'initiated')
           AND l.created_at >= NOW() - INTERVAL '48 hours'
         ORDER BY l.created_at DESC, l.id DESC
         LIMIT 5`,
        params
      );
      if (pendingRes.rows.length > 0) {
        await Promise.allSettled(
          pendingRes.rows.map((r) => getExotelCallStatus(db, r.call_sid))
        );
      }
    }

    const rawLogs = (
      await db.query(
        `SELECT l.*, a.name AS apartment_name, u.full_name AS caller_user_name
         FROM call_logs l
         LEFT JOIN apartments a ON a.id = l.apartment_id
         LEFT JOIN users u ON u.id = l.caller_user_id
         ${where}
         ORDER BY l.created_at DESC, l.id DESC
         LIMIT 200`,
        params
      )
    ).rows;

    const logs = rawLogs.map((l) => ({
      ...l,
      duration_seconds: extractCallDurationSeconds(l.response_json),
    }));

    res.json({ logs });
  });

  return router;
}

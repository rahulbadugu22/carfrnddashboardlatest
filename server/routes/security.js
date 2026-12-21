import express from 'express';
import { writeAuditLog } from '../auth.js';
import { normalizeVehicleReg } from '../utils/helpers.js';

export const UNAUTHORIZED_APARTMENT_ERROR =
  'You are not authorized to access this QR code. This apartment is not assigned to your account.';

export function createSecurityRouter(db, { requireAuth, requirePermission }) {
  const router = express.Router();

  function formatStickerPopup(row) {
    return {
      qr_sticker_id: row.id,
      sticker_id: row.sticker_id,
      status: row.status,
      customer_id: row.customer_id,
      customer_name: row.customer_name,
      customer_phone: row.customer_phone,
      emergency_contact: row.emergency_contact,
      apartment_id: row.apartment_id,
      apartment_name: row.apartment_name,
      apartment_code: row.apartment_code,
      block: row.block,
      flat_number: row.flat_number,
      vehicle_reg_number: row.vehicle_reg_number,
      vehicle_make: row.vehicle_make,
      vehicle_model: row.vehicle_model,
      activated_at: row.activated_at,
    };
  }

  async function validateAndRespond(req, res, row, lookupType, lookupValue) {
    if (!row) {
      return res.status(404).json({
        error:
          lookupType === 'qr'
            ? `No QR sticker found with ID "${lookupValue}".`
            : `No vehicle found with registration number "${lookupValue}".`,
      });
    }

    if (row.status === 'deactivated') {
      return res.status(403).json({
        error: 'This QR code has been deactivated and no longer provides access to customer information.',
        status: 'deactivated',
      });
    }

    if (row.status === 'pending_registration' || !row.customer_id) {
      return res.status(404).json({
        error: `QR Sticker #${row.sticker_id} has not been registered by a customer yet.`,
        status: 'pending_registration',
      });
    }

    const effectiveApartmentId = row.apartment_id || row.customer_apartment_id || null;
    if (!req.user.is_super_admin) {
      if (!req.user.apartment_id || effectiveApartmentId !== req.user.apartment_id) {
        await writeAuditLog(db, req.user, 'SECURITY_UNAUTHORIZED_APARTMENT_ACCESS', 'qr_sticker', row.sticker_id, {
          user_apartment_id: req.user.apartment_id,
          target_apartment_id: effectiveApartmentId,
          lookup_type: lookupType,
          lookup_value: lookupValue,
        });
        return res.status(403).json({
          error: UNAUTHORIZED_APARTMENT_ERROR,
          code: 'APARTMENT_NOT_ASSIGNED',
        });
      }
    }

    return res.json({ record: formatStickerPopup(row) });
  }

  router.get('/scan/:stickerId', requireAuth, requirePermission('security.scan_qr'), async (req, res) => {
    const stickerId = String(req.params.stickerId || '').trim();
    const row = (
      await db.query(
        `SELECT q.*, c.full_name AS customer_name, c.phone AS customer_phone, c.emergency_contact,
                c.apartment_id AS customer_apartment_id,
                a.name AS apartment_name, a.code AS apartment_code
         FROM qr_stickers q
         LEFT JOIN customers c ON c.id = q.customer_id
         LEFT JOIN apartments a ON a.id = COALESCE(q.apartment_id, c.apartment_id)
         WHERE UPPER(q.sticker_id) = UPPER($1)
            OR UPPER(COALESCE(q.serial_number, '')) = UPPER($1)`,
        [stickerId]
      )
    ).rows[0];

    return validateAndRespond(req, res, row, 'qr', stickerId);
  });

  router.get('/vehicle/:regNumber', requireAuth, requirePermission('security.search_vehicle'), async (req, res) => {
    const cleanReg = normalizeVehicleReg(req.params.regNumber);
    if (!cleanReg) {
      return res.status(400).json({ error: 'Please enter a valid vehicle registration number.' });
    }

    const row = (
      await db.query(
        `SELECT q.*, c.full_name AS customer_name, c.phone AS customer_phone, c.emergency_contact,
                c.apartment_id AS customer_apartment_id,
                a.name AS apartment_name, a.code AS apartment_code
         FROM qr_stickers q
         LEFT JOIN customers c ON c.id = q.customer_id
         LEFT JOIN apartments a ON a.id = COALESCE(q.apartment_id, c.apartment_id)
         WHERE q.vehicle_reg_number = $1
         ORDER BY CASE q.status WHEN 'active' THEN 0 WHEN 'deactivated' THEN 1 ELSE 2 END, q.id DESC
         LIMIT 1`,
        [cleanReg]
      )
    ).rows[0];

    return validateAndRespond(req, res, row, 'vehicle', cleanReg);
  });

  return router;
}

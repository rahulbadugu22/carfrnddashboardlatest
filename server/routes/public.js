import express from 'express';
import { writeAuditLog } from '../auth.js';
import { withTransaction } from '../db.js';
import { createRegistrationOtp, verifyRegistrationOtp } from '../services/otp.js';
import { triggerExotelCall, getExotelCallStatus } from '../services/exotel.js';
import { calculateSectorPricing, expandTagAliases, isValidPhone, isValidVehicleReg, normalizePhone, normalizeVehicleReg } from '../utils/helpers.js';

export function createPublicRouter(db) {
  const router = express.Router();

  router.get('/sectors', async (req, res) => {
    const [secRes, priceRow] = await Promise.all([
      db.query(
        `SELECT id, name, code, description, accent_color, default_tagline,
                sticker_price, mrp, b2b_price, gst_rate, gst_enabled, gst_inclusive,
                delivery_fee, bulk_discount_qty, bulk_discount_percent
         FROM sectors
         WHERE is_active = TRUE
         ORDER BY id ASC`
      ),
      db.query(`SELECT value_json FROM platform_settings WHERE key = 'pricing'`),
    ]);
    const globalPricing = priceRow.rows[0]?.value_json || {};
    const sectors = secRes.rows.map((s) => ({
      ...s,
      sticker_price: Number(s.sticker_price ?? globalPricing.customer_price ?? 490),
      mrp: Number(s.mrp ?? globalPricing.mrp ?? 549),
      b2b_price: Number(s.b2b_price ?? globalPricing.base_price ?? 25),
      gst_rate: Number(s.gst_rate ?? globalPricing.gst_rate ?? 0),
      gst_enabled: Boolean(s.gst_enabled),
      gst_inclusive: s.gst_inclusive !== false,
      delivery_fee: Number(s.delivery_fee ?? globalPricing.delivery_fee ?? 0),
      bulk_discount_qty: Number(s.bulk_discount_qty || 0),
      bulk_discount_percent: Number(s.bulk_discount_percent || 0),
    }));
    res.json({ sectors });
  });

  router.post('/pricing/calculate', async (req, res) => {
    const { sector_id, sector_code, quantity = 1 } = req.body || {};
    const priceRow = (await db.query(`SELECT value_json FROM platform_settings WHERE key = 'pricing'`)).rows[0];
    const globalPricing = priceRow?.value_json || {};
    let sector = null;
    if (sector_id) {
      sector = (await db.query(`SELECT * FROM sectors WHERE id = $1 AND is_active = TRUE`, [Number(sector_id)])).rows[0];
    } else if (sector_code) {
      sector = (
        await db.query(`SELECT * FROM sectors WHERE UPPER(code) = UPPER($1) AND is_active = TRUE`, [String(sector_code).trim()])
      ).rows[0];
    }
    const breakdown = calculateSectorPricing(sector, quantity, globalPricing);
    res.json({ ok: true, pricing: breakdown });
  });

  router.get('/apartments', async (req, res) => {
    const result = await db.query(
      'SELECT id, name, code, city, blocks_json FROM apartments WHERE is_active = TRUE ORDER BY name ASC'
    );
    const apartments = result.rows.map((a) => ({
      id: a.id,
      name: a.name,
      code: a.code,
      city: a.city,
      blocks: Array.isArray(a.blocks_json) ? a.blocks_json : [],
    }));
    res.json({ apartments });
  });

  router.get('/qr/:stickerId', async (req, res) => {
    const stickerId = String(req.params.stickerId || '').trim();
    const aliases = expandTagAliases(stickerId);
    const stickerRes = await db.query(
      `SELECT q.id, q.sticker_id, q.serial_number, q.status, q.sector_id, q.sector_name, q.sector_code,
              q.location_name, q.apartment_id,
              COALESCE(q.call_forwarding_enabled, TRUE) AS call_forwarding_enabled,
              COALESCE(q.towing_alerts_enabled, TRUE) AS towing_alerts_enabled,
              s.accent_color AS sector_accent_color, s.fields_json AS sector_fields_json,
              COALESCE(a.id, a_name.id) AS resolved_apartment_id,
              COALESCE(a.name, a_name.name, q.location_name, '') AS resolved_apartment_name,
              COALESCE(a.city, a_name.city, '') AS resolved_apartment_city,
              COALESCE(a.blocks_json, a_name.blocks_json, '[]'::jsonb) AS resolved_apartment_blocks
       FROM qr_stickers q
       LEFT JOIN sectors s ON s.id = q.sector_id
       LEFT JOIN apartments a ON a.id = q.apartment_id
       LEFT JOIN apartments a_name ON q.apartment_id IS NULL
         AND q.location_name != ''
         AND LOWER(a_name.name) = LOWER(q.location_name)
       WHERE UPPER(q.sticker_id) = ANY($1::text[])
          OR UPPER(COALESCE(q.serial_number, '')) = ANY($1::text[])
       LIMIT 1`,
      [aliases]
    );
    const sticker = stickerRes.rows[0];

    if (!sticker) {
      return res.status(404).json({
        error: 'QR sticker not found. Please check the Sticker ID and try again.',
      });
    }

    if (sticker.status === 'deactivated') {
      return res.json({
        sticker_id: sticker.sticker_id,
        status: 'deactivated',
        accessible: false,
        call_only: false,
        requires_registration: false,
        message: 'This QR code has been deactivated and no longer provides access.',
      });
    }

    if (sticker.status === 'pending_registration') {
      return res.json({
        sticker_id: sticker.sticker_id,
        serialNumber: sticker.serial_number || sticker.sticker_id,
        status: 'pending_registration',
        accessible: true,
        requires_registration: true,
        call_only: false,
        location_name: sticker.location_name || '',
        apartment_id: sticker.resolved_apartment_id || null,
        apartment_name: sticker.resolved_apartment_name || '',
        apartment_city: sticker.resolved_apartment_city || '',
        apartment_blocks: Array.isArray(sticker.resolved_apartment_blocks) ? sticker.resolved_apartment_blocks : [],
        sector: sticker.sector_id
          ? {
              id: sticker.sector_id,
              name: sticker.sector_name,
              code: sticker.sector_code,
              accent_color: sticker.sector_accent_color || '#FF2B85',
              fields: Array.isArray(sticker.sector_fields_json) ? sticker.sector_fields_json : [],
            }
          : null,
      });
    }

    const reasonsRes = await db.query(
      `SELECT id, code, title, description, category, icon, severity
       FROM parking_reasons
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, id ASC`
    );

    return res.json({
      sticker_id: sticker.sticker_id,
      status: 'active',
      accessible: true,
      requires_registration: false,
      call_only: true,
      call_forwarding_enabled: sticker.call_forwarding_enabled !== false,
      towing_alerts_enabled: sticker.towing_alerts_enabled !== false,
      reasons: reasonsRes.rows,
    });
  });

  router.post('/qr/:stickerId/send-otp', async (req, res) => {
    const stickerId = String(req.params.stickerId || '').trim();
    const sticker = (await db.query('SELECT * FROM qr_stickers WHERE sticker_id = $1', [stickerId])).rows[0];

    if (!sticker) {
      return res.status(404).json({ error: 'QR sticker not found.' });
    }
    if (sticker.status === 'deactivated') {
      return res.status(403).json({ error: 'This QR code is deactivated and cannot be registered.' });
    }
    if (sticker.status === 'active') {
      return res.status(409).json({ error: 'This QR sticker is already registered and active.' });
    }

    const {
      full_name,
      phone,
      emergency_contact,
      apartment_id,
      apartment_name,
      block,
      flat_number,
      vehicle_reg_number,
      vehicle_make,
      vehicle_model,
    } = req.body || {};

    if (
      !full_name ||
      !phone ||
      !emergency_contact ||
      (!apartment_id && !apartment_name) ||
      !block ||
      !flat_number ||
      !vehicle_reg_number ||
      !vehicle_make ||
      !vehicle_model
    ) {
      return res.status(400).json({
        error: 'All fields are required: Full Name, Phone, Emergency Contact, Apartment, Block, Flat Number, Vehicle Registration Number, Make, and Model.',
      });
    }

    const normalizedPhone = normalizePhone(phone);
    const normalizedEmergency = normalizePhone(emergency_contact);
    if (!isValidPhone(normalizedPhone) || !isValidPhone(normalizedEmergency)) {
      return res.status(400).json({ error: 'Please enter valid 10-digit mobile numbers for Phone and Emergency Contact.' });
    }

    let apartment = null;
    if (apartment_id) {
      apartment = (
        await db.query('SELECT * FROM apartments WHERE id = $1 AND is_active = TRUE', [Number(apartment_id)])
      ).rows[0];
    } else if (apartment_name) {
      apartment = (
        await db.query('SELECT * FROM apartments WHERE LOWER(name) = LOWER($1) AND is_active = TRUE', [
          String(apartment_name).trim(),
        ])
      ).rows[0];
    }

    if (!apartment) {
      return res.status(400).json({ error: 'Selected apartment was not found or is inactive.' });
    }

    const cleanReg = normalizeVehicleReg(vehicle_reg_number);
    if (!isValidVehicleReg(cleanReg)) {
      return res.status(400).json({ error: 'Please enter a valid Vehicle Registration Number (e.g. MH01AB1234 or 22BH1234AA).' });
    }

    const dupVehicle = (
      await db.query(
        `SELECT sticker_id FROM qr_stickers
         WHERE vehicle_reg_number = $1 AND status = 'active' AND sticker_id != $2`,
        [cleanReg, stickerId]
      )
    ).rows[0];

    if (dupVehicle) {
      return res.status(409).json({
        error: `Vehicle ${cleanReg} is already registered to active Sticker #${dupVehicle.sticker_id}.`,
      });
    }

    const payload = {
      full_name: String(full_name).trim(),
      phone: normalizedPhone,
      emergency_contact: normalizedEmergency,
      apartment_id: apartment.id,
      block: String(block).trim(),
      flat_number: String(flat_number).trim(),
      vehicle_reg_number: cleanReg,
      vehicle_make: String(vehicle_make).trim(),
      vehicle_model: String(vehicle_model).trim(),
    };

    try {
      const otpResult = await createRegistrationOtp(db, stickerId, normalizedPhone, payload);
      return res.json({
        ok: true,
        message: `OTP sent to ${normalizedPhone}. Valid for ${otpResult.expires_in_seconds}s.`,
        ...otpResult,
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        error: err.message || 'Failed to send OTP.',
        ...(err.code ? { code: err.code } : {}),
        ...(err.retryAfterSeconds ? { retryAfterSeconds: err.retryAfterSeconds, resendAfterSeconds: err.retryAfterSeconds } : {}),
      });
    }
  });

  router.post('/qr/:stickerId/verify-otp', async (req, res) => {
    const stickerId = String(req.params.stickerId || '').trim();
    const { phone, otp_code } = req.body || {};

    if (!phone || !otp_code) {
      return res.status(400).json({ error: 'Phone number and OTP code are required.' });
    }

    const verification = await verifyRegistrationOtp(db, stickerId, phone, otp_code);
    if (!verification.ok) {
      return res.status(400).json({ error: verification.error });
    }

    const data = verification.payload;
    try {
      await withTransaction(db, async (client) => {
        const stickerRes = await client.query(
          'SELECT * FROM qr_stickers WHERE sticker_id = $1 FOR UPDATE',
          [stickerId]
        );
        const sticker = stickerRes.rows[0];
        if (!sticker || sticker.status !== 'pending_registration') {
          const err = new Error('This QR sticker is no longer available for registration.');
          err.statusCode = 409;
          throw err;
        }

        const custRes = await client.query('SELECT * FROM customers WHERE phone = $1', [data.phone]);
        let customerId;
        if (custRes.rows[0]) {
          customerId = custRes.rows[0].id;
          await client.query(
            `UPDATE customers
             SET full_name = $1, emergency_contact = $2, apartment_id = $3, block = $4, flat_number = $5, updated_at = NOW()
             WHERE id = $6`,
            [data.full_name, data.emergency_contact, data.apartment_id, data.block, data.flat_number, customerId]
          );
        } else {
          const inserted = await client.query(
            `INSERT INTO customers (full_name, phone, emergency_contact, apartment_id, block, flat_number)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
            [data.full_name, data.phone, data.emergency_contact, data.apartment_id, data.block, data.flat_number]
          );
          customerId = inserted.rows[0].id;
        }

        await client.query(
          `UPDATE qr_stickers
           SET status = 'active',
               customer_id = $1,
               apartment_id = $2,
               block = $3,
               flat_number = $4,
               vehicle_reg_number = $5,
               vehicle_make = $6,
               vehicle_model = $7,
               activated_at = NOW(),
               deactivated_at = NULL,
               deactivated_by = NULL,
               updated_at = NOW()
           WHERE sticker_id = $8`,
          [
            customerId,
            data.apartment_id,
            data.block,
            data.flat_number,
            data.vehicle_reg_number,
            data.vehicle_make,
            data.vehicle_model,
            stickerId,
          ]
        );

        await client.query(
          `INSERT INTO audit_logs (actor_user_id, actor_username, action, target_type, target_id, details_json)
           VALUES (NULL, $1, 'QR_ACTIVATED_BY_OTP', 'qr_sticker', $2, $3)`,
          [
            `customer:${data.phone}`,
            stickerId,
            JSON.stringify({ vehicle_reg_number: data.vehicle_reg_number, apartment_id: data.apartment_id }),
          ]
        );
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ error: err.message || 'Registration failed.' });
    }

    res.json({
      ok: true,
      sticker_id: stickerId,
      status: 'active',
      call_only: true,
      message: `QR Sticker #${stickerId} verified and activated successfully.`,
    });
  });

  async function initiatePublicStickerCall(req, res, rawStickerId, rawCallerPhone, reason = '') {
    const stickerId = String(rawStickerId || '').trim();
    const callerPhone = normalizePhone(rawCallerPhone || '');

    if (!stickerId) {
      return res.status(400).json({ error: 'QR Sticker / Tag ID is required.' });
    }
    if (!isValidPhone(callerPhone)) {
      return res.status(400).json({ error: 'Please enter your valid 10-digit mobile number to connect via Exotel.' });
    }

    const stickerRes = await db.query(
      `SELECT q.id, q.sticker_id, q.status, q.apartment_id, q.vehicle_reg_number,
              COALESCE(q.call_forwarding_enabled, TRUE) AS call_forwarding_enabled,
              c.phone AS customer_phone, c.apartment_id AS customer_apartment_id
       FROM qr_stickers q
       LEFT JOIN customers c ON c.id = q.customer_id
       WHERE UPPER(q.sticker_id) = ANY($1::text[])
          OR UPPER(COALESCE(q.serial_number, '')) = ANY($1::text[])
       LIMIT 1`,
      [expandTagAliases(stickerId)]
    );
    const sticker = stickerRes.rows[0];

    if (!sticker) {
      return res.status(404).json({ error: 'QR sticker not found.' });
    }
    if (sticker.status === 'deactivated') {
      return res.status(403).json({ error: 'This QR code has been deactivated and cannot be called.' });
    }
    if (sticker.status !== 'active' || !sticker.customer_phone) {
      return res.status(400).json({ error: 'This QR sticker is not registered yet.' });
    }
    if (sticker.call_forwarding_enabled === false) {
      return res.status(403).json({
        error: 'Anonymous masked call forwarding is currently disabled by the owner for this CarFrnd Tag.',
        code: 'CALL_FORWARDING_DISABLED_BY_OWNER',
      });
    }

    try {
      const callResult = await triggerExotelCall(db, {
        callerRole: 'customer',
        callerPhone,
        calleeType: 'customer',
        calleePhone: sticker.customer_phone,
        stickerId: sticker.sticker_id,
        apartmentId: sticker.apartment_id || sticker.customer_apartment_id || null,
        customField: reason ? `PublicScan:${sticker.sticker_id}:${String(reason).slice(0, 40)}` : `PublicScan:${sticker.sticker_id}`,
      });

      return res.json({
        ok: true,
        success: true,
        callSid: callResult.call_sid,
        virtualNumber: callResult.virtual_number,
        timeLimitSeconds: callResult.time_limit_seconds || 90,
        mode: callResult.mode,
        status: callResult.status,
        message: callResult.message,
        call: {
          call_sid: callResult.call_sid,
          provider: callResult.provider,
          mode: callResult.mode,
          status: callResult.status,
          virtual_number: callResult.virtual_number,
          time_limit_seconds: callResult.time_limit_seconds || 90,
          message: callResult.message,
        },
      });
    } catch (err) {
      return res.status(502).json({ error: err.message || 'Failed to initiate Exotel call.' });
    }
  }

  router.post('/qr/:stickerId/call', async (req, res) => {
    return initiatePublicStickerCall(req, res, req.params.stickerId, req.body?.caller_phone || req.body?.callerPhone || '', req.body?.reason || '');
  });

  router.post('/calls/masked-connect', async (req, res) => {
    const b = req.body || {};
    const tokenOrId = b.stickerId || b.serialNumber || b.token || b.secureToken || '';
    const phone = b.callerPhone || b.caller_phone || '';
    return initiatePublicStickerCall(req, res, tokenOrId, phone, b.reason || '');
  });

  router.get('/calls/:callSid/status', async (req, res) => {
    try {
      const statusRes = await getExotelCallStatus(db, req.params.callSid);
      return res.json(statusRes);
    } catch (err) {
      return res.status(502).json({ error: err.message || 'Unable to fetch call status.' });
    }
  });

  router.post('/notify', async (req, res) => {
    const b = req.body || {};
    const rawContact = String(b.contact || b.emailOrPhone || b.email || b.phone || '').trim();
    if (!rawContact) {
      return res.status(400).json({ error: 'Please enter a valid email address or mobile number.' });
    }

    const looksLikeEmail = rawContact.includes('@');
    const cleanEmail = String(b.email || (looksLikeEmail ? rawContact : '')).trim().toLowerCase();
    const digits = rawContact.replace(/\D/g, '');
    const cleanPhone = String(b.phone || (!looksLikeEmail && digits.length >= 10 ? digits.slice(-10) : '')).trim();

    if (!looksLikeEmail && digits.length < 10) {
      return res.status(400).json({ error: 'Please enter a valid email address or 10-digit mobile number.' });
    }

    const serviceName = String(b.serviceName || b.service_name || 'CarFrnd Auto Services').trim();
    const sourceSection = String(b.sourceSection || b.source_section || 'website').trim();

    const inserted = await db.query(
      `INSERT INTO notify_subscribers (contact, email, phone, service_name, source_section, status)
       VALUES ($1, $2, $3, $4, $5, 'subscribed')
       RETURNING *`,
      [rawContact, cleanEmail, cleanPhone, serviceName, sourceSection]
    );

    res.status(201).json({
      ok: true,
      success: true,
      subscriber: inserted.rows[0],
      message: 'Added to the CarFrnd priority launch list.',
    });
  });

  return router;
}

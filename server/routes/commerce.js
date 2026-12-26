import express from 'express';
import crypto from 'node:crypto';
import { verifyToken, createAuthMiddleware } from '../auth.js';
import { withTransaction } from '../db.js';
import {
  calculateSectorPricing,
  normalizePhone,
  isValidPhone,
  isValidTextOnly,
  isValidEmail,
  isValidVehicleReg,
  normalizeWebsiteOrdersSettings,
} from '../utils/helpers.js';

export function createCommerceRouter(db) {
  const router = express.Router();
  const { requireAuth } = createAuthMiddleware(db);

  const getCustomerPhoneFromReq = async (req) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const decoded = verifyToken(token);
    if (!decoded || !decoded.customerPhone) return '';
    const clean = String(decoded.customerPhone).replace(/\D/g, '').slice(-10);
    if (!clean) return '';
    const active = await db.query(
      `SELECT 1 FROM customer_accounts WHERE phone = $1
       UNION ALL
       SELECT 1 FROM customers WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1
       LIMIT 1`,
      [clean]
    );
    return active.rows[0] ? clean : '';
  };

  // Helper: read active Razorpay credentials from DB (or Vercel env overrides if DB still holds unverified placeholder)
  async function getRazorpayConfig() {
    const row = (await db.query(`SELECT value_json FROM platform_settings WHERE key = 'payment_gateway'`)).rows[0];
    const cfg = row?.value_json || {};
    const mode = cfg.mode === 'live' || cfg.mode === 'production' || process.env.RAZORPAY_MODE === 'live' ? 'live' : 'test';
    const envTestId = String(process.env.RAZORPAY_TEST_KEY_ID || process.env.RAZORPAY_KEY_ID || '').trim();
    const envTestSecret = String(process.env.RAZORPAY_TEST_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET || '').trim();
    const testKeyId = String(cfg.test_key_id || cfg.razorpayKeyId || envTestId).trim();
    const testKeySecret = String(cfg.test_key_secret || envTestSecret).trim();
    const liveKeyId = String(cfg.live_key_id || process.env.RAZORPAY_LIVE_KEY_ID || '').trim();
    const liveKeySecret = String(cfg.live_key_secret || process.env.RAZORPAY_LIVE_KEY_SECRET || '').trim();
    const keyId = mode === 'live' && liveKeyId ? liveKeyId : testKeyId;
    const keySecret = mode === 'live' && liveKeySecret ? liveKeySecret : testKeySecret;
    return { mode, keyId, keySecret, isActive: cfg.is_active !== false };
  }

  async function resolveOrderSectorAndPricing(b = {}) {
    const pricingRow = (await db.query(`SELECT value_json FROM platform_settings WHERE key = 'pricing'`)).rows[0];
    const globalPricing = pricingRow?.value_json || {};
    const sectorIdNum = b.sectorId || b.sector_id ? Number(b.sectorId || b.sector_id) : null;
    const sectorCodeStr = String(b.sectorCode || b.sector_code || '').trim();

    let sector = null;
    if (sectorIdNum) {
      sector = (await db.query(`SELECT * FROM sectors WHERE id = $1`, [sectorIdNum])).rows[0];
    } else if (sectorCodeStr) {
      sector = (await db.query(`SELECT * FROM sectors WHERE UPPER(code) = UPPER($1)`, [sectorCodeStr])).rows[0];
    }
    if (!sector) {
      sector = (await db.query(`SELECT * FROM sectors WHERE code = 'WEB' LIMIT 1`)).rows[0];
    }
    const qty = Math.max(1, Number.parseInt(String(b.quantity || 1), 10) || 1);
    const calc = calculateSectorPricing(sector, qty, globalPricing);
    return { sector, calc };
  }

  // Helper: allocate sequential CF-${CODE}-XXXXXX (6-digit) stickers safely under concurrency
  async function allocateWebsiteOrderStickers(qty, { orderId, vehicleNo, address, buyerName, sectorId, sectorCode }, existingClient = null) {
    const run = async (client) => {
      let targetSector = null;
      if (sectorId) {
        targetSector = (await client.query(`SELECT * FROM sectors WHERE id = $1`, [Number(sectorId)])).rows[0];
      } else if (sectorCode) {
        targetSector = (
          await client.query(`SELECT * FROM sectors WHERE UPPER(code) = UPPER($1)`, [String(sectorCode).trim()])
        ).rows[0];
      }
      if (!targetSector) {
        targetSector = (await client.query(`SELECT * FROM sectors WHERE code = 'WEB'`)).rows[0];
      }
      if (!targetSector) {
        targetSector = (
          await client.query(
            `INSERT INTO sectors (name, code, description, accent_color, default_tagline)
             VALUES ('Website Orders', 'WEB', 'Online tag orders paid via Website & Razorpay', '#FF2B85', 'Website Smart Safety Tag')
             ON CONFLICT (code) DO UPDATE SET is_active = TRUE
             RETURNING *`
          )
        ).rows[0];
      }

      const prefix = `CF-${targetSector.code}-`;
      await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`sector_serial:${prefix}`]);

      const maxRes = await client.query(
        `SELECT COALESCE(MAX((REGEXP_MATCH(sticker_id, '([0-9]+)$'))[1]::bigint), 0) AS max_num
         FROM qr_stickers
         WHERE sticker_id LIKE $1`,
        [`${prefix}%`]
      );
      const nextNum = Number(maxRes.rows[0]?.max_num || 0) + 1;

      const designRow = (await client.query(`SELECT value_json FROM platform_settings WHERE key = 'qr_design'`)).rows[0];
      const designJsonStr = JSON.stringify(designRow?.value_json || {});
      const locName = String(address || buyerName || `${targetSector.name} Order`).slice(0, 120);
      const orderVehicle = String(vehicleNo || '').toUpperCase().trim();

      const allocated = [];
      for (let i = 0; i < qty; i++) {
        const padded = String(nextNum + i).padStart(6, '0');
        allocated.push(`${prefix}${padded}`);
      }

      const startSerial = allocated[0] || '';
      const endSerial = allocated[allocated.length - 1] || startSerial;
      const batchCode = String(orderId || `WEB-${startSerial}-${endSerial}`).trim();
      const batchRes = await client.query(
        `INSERT INTO qr_batches (
          batch_code, district, dealer_name, showroom_name, quantity,
          start_serial, end_serial, tokens_json, downloaded_by,
          sector_id, sector_name, sector_code, location_name,
          design_json, source
        ) VALUES ($1, '', $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12, $13::jsonb, 'website_order')
        ON CONFLICT (batch_code) DO UPDATE SET
          quantity = EXCLUDED.quantity,
          start_serial = EXCLUDED.start_serial,
          end_serial = EXCLUDED.end_serial,
          tokens_json = EXCLUDED.tokens_json
        RETURNING id`,
        [
          batchCode,
          targetSector.name,
          orderVehicle ? `${orderVehicle} • ${locName}` : locName,
          qty,
          startSerial,
          endSerial,
          JSON.stringify(allocated),
          String(buyerName || 'Website Customer'),
          targetSector.id,
          targetSector.name,
          targetSector.code,
          locName,
          designJsonStr,
        ]
      );
      const batchId = batchRes.rows[0]?.id || null;

      await client.query(
        `INSERT INTO qr_stickers (
          sticker_id, serial_number, sector_id, sector_name, sector_code,
          location_name, vehicle_reg_number, batch_id, design_json, status
        )
        SELECT t.tag_id, t.tag_id, $2, $3, $4, $5, '', $6, $7::jsonb, 'pending_registration'
        FROM UNNEST($1::text[]) AS t(tag_id)`,
        [allocated, targetSector.id, targetSector.name, targetSector.code, locName, batchId, designJsonStr]
      );

      return { allocated, sector: targetSector, batchId, batchCode };
    };
    return existingClient ? run(existingClient) : withTransaction(db, run);
  }

  async function getWebsiteOrdersConfig() {
    const row = (await db.query(`SELECT value_json FROM platform_settings WHERE key = 'website_orders'`)).rows[0];
    return normalizeWebsiteOrdersSettings(row?.value_json || {});
  }

  // ── Razorpay / Website Customer Orders ─────────────────────────────────────
  router.get('/payments/key', async (req, res) => {
    const { keyId, mode, isActive } = await getRazorpayConfig();
    res.json({ keyId, mode, isActive });
  });

  router.post('/payments/create-order', async (req, res) => {
    const authPhone = await getCustomerPhoneFromReq(req);
    if (!authPhone) {
      return res.status(401).json({
        error: 'Please sign in with your mobile number before placing an order.',
        code: 'CUSTOMER_AUTH_REQUIRED',
      });
    }
    const b = req.body || {};
    const buyerName = String(b.name || '').trim();
    const buyerPhone = normalizePhone(b.phone || '').slice(-10);
    const buyerEmail = String(b.email || '').trim().toLowerCase();
    const buyerVehicle = String(b.vehicleNo || '').trim();
    const buyerAddress = String(b.address || '').trim();

    if (!buyerName || !isValidTextOnly(buyerName)) {
      return res.status(400).json({ error: 'Full Name is required and must contain letters only.' });
    }
    if (!/^\d{10}$/.test(buyerPhone) || !isValidPhone(buyerPhone)) {
      return res.status(400).json({ error: 'Mobile Number is required (10 digits).' });
    }
    if (buyerEmail && !isValidEmail(buyerEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (buyerVehicle && !isValidVehicleReg(buyerVehicle)) {
      return res.status(400).json({ error: 'Vehicle Number must be valid if provided (e.g. MH01AB1234 or 22BH1234AA).' });
    }
    if (!buyerAddress || buyerAddress.length < 8) {
      return res.status(400).json({ error: 'Complete Shipping Address is required for physical sticker delivery.' });
    }

    const siteOrderCfg = await getWebsiteOrdersConfig();
    if (siteOrderCfg.orders_enabled === false) {
      return res.status(403).json({
        error: siteOrderCfg.popup_message || 'Website orders are currently paused.',
        code: 'WEBSITE_ORDERS_DISABLED',
        popup: siteOrderCfg,
      });
    }

    const { calc } = await resolveOrderSectorAndPricing({ ...b, sectorId: null, sectorCode: 'WEB' });
    const totalAmount = calc.totalPayable;
    const amountInPaise = Math.max(100, Math.round(totalAmount * 100));
    const { keyId, keySecret, mode, isActive } = await getRazorpayConfig();

    if (!isActive) {
      return res.status(503).json({ error: 'Online payments are currently disabled by administrator.' });
    }

    if (!keyId || !keySecret) {
      return res.status(503).json({
        error: 'Razorpay Key ID and Key Secret are not configured. Please save valid keys in Admin Dashboard → Settings → Razorpay Payment Gateway.',
        code: 'RAZORPAY_NOT_CONFIGURED',
      });
    }

    const receipt = `rcpt_${Date.now().toString().slice(-8)}`;
    let orderId = '';
    let currency = 'INR';
    let razorpayOrderCreated = false;
    let rzpErrorDetail = '';
    let rzpStatus = 0;

    if (process.env.RAZORPAY_SIMULATION_MODE === 'true') {
      orderId = `order_sim_${crypto.randomBytes(6).toString('hex')}`;
      razorpayOrderCreated = true;
    } else {
      try {
        const authBasic = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${authBasic}`,
          },
          body: JSON.stringify({
            amount: amountInPaise,
            currency: 'INR',
            receipt,
            payment_capture: 1,
            notes: {
              sector: String(calc.sectorCode || 'WEB'),
              phone: String(b.phone || ''),
              vehicleNo: String(b.vehicleNo || ''),
              quantity: String(calc.quantity),
              name: String(b.name || ''),
              email: String(b.email || ''),
            },
          }),
        });
        rzpStatus = rzpRes.status;
        const rzpData = await rzpRes.json().catch(() => ({}));
        if (rzpRes.ok && rzpData.id) {
          orderId = rzpData.id;
          currency = rzpData.currency || 'INR';
          razorpayOrderCreated = true;
        } else {
          rzpErrorDetail = rzpData.error?.description || `Razorpay API returned HTTP ${rzpRes.status}`;
          console.error('[Razorpay create-order API non-200]', rzpRes.status, rzpErrorDetail);
        }
      } catch (err) {
        rzpErrorDetail = err.message || 'Network error connecting to Razorpay API';
        console.error('[Razorpay network error]', rzpErrorDetail);
      }
    }

    if (!razorpayOrderCreated || !orderId) {
      return res.status(502).json({
        error:
          rzpStatus === 401
            ? `Payment gateway authentication failed for ${mode.toUpperCase()} key (${keyId}). Please update valid Razorpay API Key ID & Secret in Admin Dashboard → Settings → Razorpay Payment Gateway.`
            : `Unable to initialize Razorpay order: ${rzpErrorDetail || 'Gateway unreachable'}`,
        code: rzpStatus === 401 ? 'RAZORPAY_AUTH_FAILED' : 'RAZORPAY_ORDER_FAILED',
        razorpayStatus: rzpStatus || 502,
      });
    }

    res.json({
      success: true,
      orderId,
      amount: amountInPaise,
      currency,
      keyId,
      mode,
      razorpayOrderCreated: true,
      pricing: calc,
    });
  });

  router.post('/payments/verify', async (req, res) => {
    const authPhone = await getCustomerPhoneFromReq(req);
    if (!authPhone) {
      return res.status(401).json({
        error: 'Please sign in with your mobile number to verify and place your order.',
        code: 'CUSTOMER_AUTH_REQUIRED',
      });
    }
    const b = req.body || {};
    const rzpOrderId = String(b.razorpay_order_id || '').trim();
    const rzpPaymentId = String(b.razorpay_payment_id || '').trim();
    const rzpSig = String(b.razorpay_signature || '').trim();
    const { keySecret } = await getRazorpayConfig();

    if (!rzpOrderId || !rzpPaymentId) {
      return res.status(400).json({ error: 'Missing Razorpay order ID or payment ID.' });
    }

    if (keySecret) {
      if (!rzpSig) {
        return res.status(400).json({ error: 'Missing Razorpay payment signature. Verification failed.' });
      }
      const expected = crypto
        .createHmac('sha256', keySecret)
        .update(`${rzpOrderId}|${rzpPaymentId}`)
        .digest('hex');
      const a = Buffer.from(expected, 'utf8');
      const sigBuf = Buffer.from(rzpSig, 'utf8');
      const valid = a.length === sigBuf.length && crypto.timingSafeEqual(a, sigBuf);
      if (!valid) {
        return res.status(400).json({ error: 'Invalid Razorpay payment signature. Verification failed.' });
      }
    }

    const siteOrderCfg = await getWebsiteOrdersConfig();
    if (siteOrderCfg.orders_enabled === false) {
      return res.status(403).json({
        error: siteOrderCfg.popup_message || 'Website orders are currently paused.',
        code: 'WEBSITE_ORDERS_DISABLED',
        popup: siteOrderCfg,
      });
    }

    const { calc } = await resolveOrderSectorAndPricing({ ...b, sectorId: null, sectorCode: 'WEB' });
    const qty = calc.quantity;
    const totalPrice = calc.totalPayable;
    const unitPrice = calc.unitPrice;
    const cleanPhone = String(b.phone || '').replace(/\D/g, '').slice(-10);
    const cleanName = String(b.name || 'Customer').trim();
    const cleanEmail = String(b.email || '').trim().toLowerCase();
    const cleanAddress = String(b.address || '').trim();
    const cleanVehicle = String(b.vehicleNo || '').toUpperCase().trim();

    const result = await withTransaction(db, async (client) => {
      await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`rzp_verify:${rzpPaymentId}`]);

      // Idempotency check: never create duplicate order or QR stickers on retry
      const existingRes = await client.query(
        `SELECT * FROM customer_orders
         WHERE razorpay_payment_id = $1
            OR (razorpay_order_id != '' AND razorpay_order_id = $2)
         LIMIT 1`,
        [rzpPaymentId, rzpOrderId]
      );
      if (existingRes.rows[0]) {
        return { existing: true, row: existingRes.rows[0], serialNumbers: existingRes.rows[0].serial_numbers_json || [] };
      }

      const orderId = `CF-${Math.floor(100000 + Math.random() * 900000)}`;
      const trackingNumber = `TRK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

      const { allocated: serialNumbers, sector: allocatedSector } = await allocateWebsiteOrderStickers(
        qty,
        {
          orderId,
          vehicleNo: cleanVehicle,
          address: cleanAddress,
          buyerName: cleanName,
          sectorId: null,
          sectorCode: 'WEB',
        },
        client
      );
      const primarySerial = serialNumbers[0] || '';

      const inserted = await client.query(
        `INSERT INTO customer_orders (
          order_id, razorpay_order_id, razorpay_payment_id, name, phone, account_phone, email,
          vehicle_no, quantity, unit_price, total_price, address, tracking_number,
          primary_serial, serial_numbers_json, sector_id, sector_code, sector_name,
          discount_amount, gst_amount, delivery_fee, status, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb, $16, $17, $18, $19, $20, $21, 'Confirmed', NOW())
        RETURNING *`,
        [
          orderId,
          rzpOrderId,
          rzpPaymentId,
          cleanName,
          cleanPhone || authPhone || String(b.phone || ''),
          authPhone || cleanPhone,
          cleanEmail,
          cleanVehicle,
          qty,
          unitPrice,
          totalPrice,
          cleanAddress,
          trackingNumber,
          primarySerial,
          JSON.stringify(serialNumbers),
          allocatedSector?.id || null,
          allocatedSector?.code || calc.sectorCode || 'WEB',
          allocatedSector?.name || calc.sectorName || 'Website Orders',
          calc.discountAmount,
          calc.gstAmount,
          calc.deliveryFee,
        ]
      );

      const accountOwnerPhone = authPhone || cleanPhone;
      if (accountOwnerPhone.length === 10) {
        const cityGuess = cleanAddress.split(',').slice(-2, -1)[0]?.trim() || '';
        await client.query(
          `INSERT INTO customer_accounts (phone, name, email, city)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (phone) DO UPDATE SET
             name = COALESCE(NULLIF(EXCLUDED.name, ''), customer_accounts.name),
             email = COALESCE(NULLIF(EXCLUDED.email, ''), customer_accounts.email),
             city = COALESCE(NULLIF(EXCLUDED.city, ''), customer_accounts.city),
             updated_at = NOW()`,
          [accountOwnerPhone, cleanName, cleanEmail, cityGuess]
        );
      }

      return { existing: false, row: inserted.rows[0], serialNumbers };
    });

    const row = result.row;
    const serialList = Array.isArray(row.serial_numbers_json) ? row.serial_numbers_json : result.serialNumbers;
    res.json({
      success: true,
      ok: true,
      duplicatePrevented: Boolean(result.existing),
      order: {
        id: row.id,
        orderId: row.order_id,
        paymentId: row.razorpay_payment_id,
        paymentStatus: 'PAID',
        name: row.name,
        phone: row.phone,
        email: row.email || '',
        vehicleNo: row.vehicle_no,
        quantity: row.quantity,
        unitPrice: Number(row.unit_price),
        discountAmount: Number(row.discount_amount || 0),
        gstAmount: Number(row.gst_amount || 0),
        deliveryFee: Number(row.delivery_fee || 0),
        totalPrice: Number(row.total_price),
        sectorId: row.sector_id,
        sectorCode: row.sector_code || 'WEB',
        sectorName: row.sector_name || 'Website Orders',
        address: row.address,
        trackingNumber: row.tracking_number,
        serialNumber: row.primary_serial || '',
        primarySerial: row.primary_serial || '',
        serialNumbers: serialList,
        pricing: calc,
        status: row.status,
        createdAt: row.created_at,
      },
    });
  });

  router.get('/customer/orders', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM customer_orders ORDER BY id DESC`)).rows;
    const orders = rows.map((r) => ({
      id: r.id,
      orderId: r.order_id,
      order_id: r.order_id,
      razorpayOrderId: r.razorpay_order_id,
      paymentId: r.razorpay_payment_id,
      paymentStatus: r.razorpay_payment_id ? 'PAID' : 'PENDING',
      name: r.name,
      phone: r.phone,
      email: r.email || '',
      vehicleNo: r.vehicle_no,
      vehicle_no: r.vehicle_no,
      quantity: r.quantity,
      unitPrice: Number(r.unit_price),
      totalPrice: Number(r.total_price),
      total_price: Number(r.total_price),
      address: r.address,
      trackingNumber: r.tracking_number,
      primarySerial: r.primary_serial || '',
      serialNumber: r.primary_serial || '',
      serialNumbers: Array.isArray(r.serial_numbers_json) ? r.serial_numbers_json : [],
      status: r.status,
      date: r.created_at ? new Date(r.created_at).toLocaleString('en-IN') : '',
      createdAt: r.created_at,
      updatedAt: r.updated_at || r.created_at,
      created_at: r.created_at,
    }));
    res.json({ ok: true, success: true, orders });
  });

  router.get('/customer/orders/track/:query', async (req, res) => {
    const authPhone = await getCustomerPhoneFromReq(req);
    if (!authPhone) {
      return res.status(401).json({
        error: 'Please sign in with your mobile number to track your orders.',
        code: 'CUSTOMER_AUTH_REQUIRED',
      });
    }

    const raw = String(req.params.query || '').trim();
    const upper = raw.toUpperCase();
    const withPrefix = upper.startsWith('CF-') ? upper : `CF-${upper}`;

    // Order ID-only lookup strictly restricted to the signed-in customer account
    const rows = (
      await db.query(
        `SELECT * FROM customer_orders
         WHERE (
           RIGHT(REGEXP_REPLACE(COALESCE(account_phone, ''), '\\D', '', 'g'), 10) = $3
           OR RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $3
         )
         AND (UPPER(order_id) = $1 OR UPPER(order_id) = $2)
         ORDER BY id DESC LIMIT 1`,
        [upper, withPrefix, authPhone]
      )
    ).rows;

    if (!rows[0]) {
      return res.status(404).json({ error: 'Order not found. Please check your Order ID under your signed-in account.' });
    }
    const r = rows[0];
    res.json({
      success: true,
      order: {
        id: r.id,
        orderId: r.order_id,
        paymentId: r.razorpay_payment_id,
        paymentStatus: r.razorpay_payment_id ? 'PAID' : 'PENDING',
        name: r.name,
        phone: r.phone,
        email: r.email || '',
        vehicleNo: r.vehicle_no,
        quantity: r.quantity,
        unitPrice: Number(r.unit_price),
        discountAmount: Number(r.discount_amount || 0),
        gstAmount: Number(r.gst_amount || 0),
        deliveryFee: Number(r.delivery_fee || 0),
        totalPrice: Number(r.total_price),
        address: r.address,
        trackingNumber: r.tracking_number,
        primarySerial: r.primary_serial || '',
        serialNumber: r.primary_serial || '',
        serialNumbers: Array.isArray(r.serial_numbers_json) ? r.serial_numbers_json : [],
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at || r.created_at,
      },
    });
  });

  router.post('/customer/orders', async (req, res) => {
    const b = req.body || {};
    const orderId = b.orderId || `CF-${Math.floor(100000 + Math.random() * 900000)}`;
    const trackingNumber = b.trackingNumber || `TRK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const qty = Math.max(1, Number(b.quantity || 1));
    const totalPrice = Number(b.totalPrice || qty * 490);

    const inserted = await db.query(
      `INSERT INTO customer_orders (
        order_id, razorpay_order_id, razorpay_payment_id, name, phone, email,
        vehicle_no, quantity, unit_price, total_price, address, tracking_number, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *`,
      [
        orderId,
        String(b.razorpayOrderId || ''),
        String(b.paymentId || ''),
        String(b.name || 'Customer'),
        String(b.phone || ''),
        String(b.email || '').trim().toLowerCase(),
        String(b.vehicleNo || '').toUpperCase(),
        qty,
        Number((totalPrice / qty).toFixed(2)),
        totalPrice,
        String(b.address || ''),
        trackingNumber,
        String(b.status || 'Confirmed'),
      ]
    );
    res.status(201).json({ ok: true, success: true, order: inserted.rows[0] });
  });

  router.patch('/customer/orders/:id/status', requireAuth, async (req, res) => {
    const body = req.body || {};
    const status = body.status !== undefined ? String(body.status).trim() : null;
    const trackingNumberRaw = body.trackingNumber ?? body.tracking_number;
    const trackingNumber = trackingNumberRaw !== undefined ? String(trackingNumberRaw).trim() : null;

    const updated = await db.query(
      `UPDATE customer_orders
       SET status = COALESCE(NULLIF($1, ''), status),
           tracking_number = COALESCE(NULLIF($2, ''), tracking_number),
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [status, trackingNumber, Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Order not found.' });
    const r = updated.rows[0];
    res.json({
      ok: true,
      success: true,
      order: {
        id: r.id,
        orderId: r.order_id,
        paymentId: r.razorpay_payment_id,
        paymentStatus: r.razorpay_payment_id ? 'PAID' : 'PENDING',
        name: r.name,
        phone: r.phone,
        email: r.email || '',
        vehicleNo: r.vehicle_no,
        quantity: r.quantity,
        unitPrice: Number(r.unit_price),
        discountAmount: Number(r.discount_amount || 0),
        gstAmount: Number(r.gst_amount || 0),
        deliveryFee: Number(r.delivery_fee || 0),
        totalPrice: Number(r.total_price),
        address: r.address,
        trackingNumber: r.tracking_number,
        primarySerial: r.primary_serial || '',
        serialNumber: r.primary_serial || '',
        serialNumbers: Array.isArray(r.serial_numbers_json) ? r.serial_numbers_json : [],
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at || r.created_at,
      },
    });
  });

  // ── Website "Notify Me" / Waitlist Subscribers ─────────────────────────────
  router.get('/notify-subscribers', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM notify_subscribers ORDER BY id DESC`)).rows;
    res.json({ subscribers: rows });
  });

  router.patch('/notify-subscribers/:id/status', async (req, res) => {
    const { status } = req.body || {};
    const updated = await db.query(
      `UPDATE notify_subscribers SET status = $1 WHERE id = $2 RETURNING *`,
      [String(status || 'notified'), Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Subscriber not found.' });
    res.json({ ok: true, success: true, subscriber: updated.rows[0] });
  });

  router.delete('/notify-subscribers/:id', async (req, res) => {
    await db.query(`DELETE FROM notify_subscribers WHERE id = $1`, [Number(req.params.id)]);
    res.json({ ok: true, success: true });
  });

  // ── Role / Dealer / Vendor Sticker Orders ──────────────────────────────────
  router.get('/role-orders', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM role_sticker_orders ORDER BY id DESC`)).rows;
    res.json({ ok: true, success: true, orders: rows });
  });

  router.post('/role-orders', async (req, res) => {
    const b = req.body || {};
    const orderCode = b.order_code || `RO-${Date.now().toString().slice(-6)}`;
    const qty = Math.max(1, Number(b.quantity || 100));
    const unitPrice = Number(b.unit_price ?? b.unitPrice ?? 25);
    const totalAmount = Number(b.total_amount ?? qty * unitPrice);

    const inserted = await db.query(
      `INSERT INTO role_sticker_orders (
        order_code, role_type, outlet_id, outlet_name, outlet_type,
        state, city, zone, quantity, unit_price, total_amount,
        payment_method, payment_status, order_status, notes, created_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
      RETURNING *`,
      [
        orderCode,
        String(b.role_type || 'state_rep'),
        String(b.outlet_id || ''),
        String(b.outlet_name || 'Partner Outlet'),
        String(b.outlet_type || 'dealer'),
        String(b.state || ''),
        String(b.city || ''),
        String(b.zone || ''),
        qty,
        unitPrice,
        totalAmount,
        String(b.payment_method || 'Online / UPI'),
        String(b.payment_status || 'Paid'),
        String(b.order_status || 'Pending Print'),
        String(b.notes || ''),
        String(b.created_by || 'Super Admin'),
      ]
    );
    res.status(201).json({ ok: true, success: true, order: inserted.rows[0] });
  });

  router.patch('/role-orders/:id/status', async (req, res) => {
    const b = req.body || {};
    const updated = await db.query(
      `UPDATE role_sticker_orders
       SET order_status = COALESCE($1, order_status),
           payment_status = COALESCE($2, payment_status)
       WHERE id = $3 RETURNING *`,
      [b.order_status ?? null, b.payment_status ?? null, Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Order not found.' });
    res.json({ ok: true, success: true, order: updated.rows[0] });
  });

  // ── QR Batches History ─────────────────────────────────────────────────────
  router.get('/batches', async (req, res) => {
    const { state, district, dealer, showroom, search, page = 1, limit = 15 } = req.query;
    const conds = [];
    const params = [];
    const add = (val) => {
      params.push(val);
      return `$${params.length}`;
    };

    if (state && state !== 'ALL') conds.push(`state = ${add(state)}`);
    if (district && district !== 'ALL') conds.push(`district = ${add(district)}`);
    if (dealer && dealer !== 'ALL') conds.push(`dealer_name = ${add(dealer)}`);
    if (showroom && showroom !== 'ALL') conds.push(`showroom_name = ${add(showroom)}`);
    if (search) {
      const p = add(`%${String(search).trim()}%`);
      conds.push(`(batch_code ILIKE ${p} OR dealer_name ILIKE ${p} OR showroom_name ILIKE ${p} OR start_serial ILIKE ${p})`);
    }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const lim = Math.min(Math.max(Number(limit) || 15, 1), 100);
    const pg = Math.max(Number(page) || 1, 1);
    const offset = (pg - 1) * lim;

    const totalRes = await db.query(`SELECT COUNT(*)::int AS cnt FROM qr_batches ${where}`, params);
    const total = totalRes.rows[0].cnt;

    const rowsRes = await db.query(
      `SELECT * FROM qr_batches ${where} ORDER BY id DESC LIMIT ${lim} OFFSET ${offset}`,
      params
    );

    const summaryRes = await db.query(`
      SELECT
        COUNT(*)::int AS total_batches,
        COALESCE(SUM(quantity), 0)::int AS total_stickers_downloaded,
        COUNT(DISTINCT NULLIF(dealer_name, ''))::int AS total_dealers,
        COUNT(DISTINCT NULLIF(showroom_name, ''))::int AS total_showrooms,
        COUNT(DISTINCT NULLIF(district, ''))::int AS total_districts,
        COUNT(DISTINCT NULLIF(state, ''))::int AS total_states
      FROM qr_batches
    `);

    res.json({
      batches: rowsRes.rows,
      total,
      page: pg,
      totalPages: Math.max(1, Math.ceil(total / lim)),
      summary: summaryRes.rows[0],
    });
  });

  router.get('/batches/filter-options', async (req, res) => {
    const rows = (await db.query(`SELECT DISTINCT state, district, dealer_name, showroom_name FROM qr_batches`)).rows;
    const uniq = (fn) => Array.from(new Set(rows.map(fn).filter(Boolean))).sort();
    res.json({
      states: uniq((r) => r.state),
      districts: uniq((r) => r.district),
      dealers: uniq((r) => r.dealer_name),
      showrooms: uniq((r) => r.showroom_name),
    });
  });

  router.post('/batches/record-download', async (req, res) => {
    const b = req.body || {};
    const batchCode = b.batch_code || `BATCH-${Date.now().toString().slice(-6)}`;
    const inserted = await db.query(
      `INSERT INTO qr_batches (
        batch_code, state, district, dealer_name, showroom_name,
        quantity, start_serial, end_serial, tokens_json, downloaded_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)
      ON CONFLICT (batch_code) DO UPDATE SET quantity = EXCLUDED.quantity
      RETURNING *`,
      [
        batchCode,
        String(b.state || ''),
        String(b.district || ''),
        String(b.dealer_name || ''),
        String(b.showroom_name || ''),
        Number(b.quantity || 0),
        String(b.start_serial || ''),
        String(b.end_serial || ''),
        JSON.stringify(Array.isArray(b.tokens) ? b.tokens : []),
        String(b.downloaded_by || 'Admin'),
      ]
    );
    res.status(201).json({ ok: true, success: true, batch: inserted.rows[0] });
  });

  // ── Print Shops & Print Jobs ───────────────────────────────────────────────
  router.get('/print-shops', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM print_shops ORDER BY created_at DESC`)).rows;
    const shops = rows.map((r) => ({
      id: r.id,
      name: r.name,
      contactPerson: r.contact_person,
      phone: r.phone,
      email: r.email,
      city: r.city,
      state: r.state,
      address: r.address,
      gstin: r.gstin,
      specialties: Array.isArray(r.specialties_json) ? r.specialties_json : [],
      turnaroundDays: r.turnaround_days,
      qualityRating: Number(r.quality_rating),
      defaultRatePerUnit: Number(r.default_rate_per_unit),
      paymentTerms: r.payment_terms,
      status: r.status,
      notes: r.notes,
    }));
    res.json({ shops });
  });

  router.post('/print-shops', async (req, res) => {
    const b = req.body || {};
    const id = b.id || `SHOP-${Date.now().toString().slice(-4)}`;
    const inserted = await db.query(
      `INSERT INTO print_shops (
        id, name, contact_person, phone, email, city, state, address,
        gstin, specialties_json, turnaround_days, quality_rating,
        default_rate_per_unit, payment_terms, status, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,$16)
      RETURNING *`,
      [
        id,
        String(b.name || 'Print Vendor'),
        String(b.contactPerson || b.contact_person || ''),
        String(b.phone || ''),
        String(b.email || ''),
        String(b.city || ''),
        String(b.state || ''),
        String(b.address || ''),
        String(b.gstin || ''),
        JSON.stringify(Array.isArray(b.specialties) ? b.specialties : ['UV Vinyl']),
        Number(b.turnaroundDays || 4),
        Number(b.qualityRating || 4.8),
        Number(b.defaultRatePerUnit || 4.0),
        String(b.paymentTerms || 'Net 15 Days'),
        String(b.status || 'Active'),
        String(b.notes || ''),
      ]
    );
    res.status(201).json({ ok: true, success: true, shop: inserted.rows[0] });
  });

  router.get('/print-jobs', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM print_jobs ORDER BY created_at DESC`)).rows;
    const jobs = rows.map((r) => ({
      id: r.id,
      jobCode: r.job_code,
      batchCode: r.batch_code,
      printShopId: r.print_shop_id,
      printShopName: r.print_shop_name,
      quantity: r.quantity,
      ratePerUnit: Number(r.rate_per_unit),
      totalCost: Number(r.total_cost),
      status: r.status,
      assignedDate: r.assigned_date,
      expectedDeliveryDate: r.expected_delivery_date,
      deliveredQuantity: r.delivered_quantity,
      damagedQuantity: r.damaged_quantity,
      notes: r.notes,
      createdAt: r.created_at,
    }));
    res.json({ jobs });
  });

  router.post('/print-jobs', async (req, res) => {
    const b = req.body || {};
    const id = b.id || `PJ-${Date.now().toString().slice(-6)}`;
    const jobCode = b.jobCode || b.job_code || id;
    const qty = Number(b.quantity || 0);
    const rate = Number(b.ratePerUnit || b.rate_per_unit || 4);
    const totalCost = Number(b.totalCost || b.total_cost || qty * rate);

    const inserted = await db.query(
      `INSERT INTO print_jobs (
        id, job_code, batch_code, print_shop_id, print_shop_name,
        quantity, rate_per_unit, total_cost, status, assigned_date,
        expected_delivery_date, delivered_quantity, damaged_quantity, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *`,
      [
        id,
        jobCode,
        String(b.batchCode || b.batch_code || ''),
        String(b.printShopId || b.print_shop_id || ''),
        String(b.printShopName || b.print_shop_name || ''),
        qty,
        rate,
        totalCost,
        String(b.status || 'Assigned'),
        String(b.assignedDate || new Date().toISOString().split('T')[0]),
        String(b.expectedDeliveryDate || ''),
        Number(b.deliveredQuantity || 0),
        Number(b.damagedQuantity || 0),
        String(b.notes || ''),
      ]
    );
    res.status(201).json({ ok: true, success: true, job: inserted.rows[0] });
  });

  router.patch('/print-jobs/:id/status', async (req, res) => {
    const { status } = req.body || {};
    const updated = await db.query(
      `UPDATE print_jobs SET status = $1 WHERE id = $2 RETURNING *`,
      [String(status || 'Printing'), req.params.id]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Print job not found.' });
    res.json({ ok: true, success: true, job: updated.rows[0] });
  });

  router.post('/print-jobs/:id/delivery', async (req, res) => {
    const b = req.body || {};
    const updated = await db.query(
      `UPDATE print_jobs
       SET delivered_quantity = COALESCE($1, delivered_quantity),
           damaged_quantity = COALESCE($2, damaged_quantity),
           status = COALESCE($3, 'Delivered'),
           notes = COALESCE($4, notes)
       WHERE id = $5 RETURNING *`,
      [
        b.deliveredQuantity ?? b.delivered_quantity ?? null,
        b.damagedQuantity ?? b.damaged_quantity ?? null,
        b.status || 'Delivered',
        b.notes ?? null,
        req.params.id,
      ]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Print job not found.' });
    res.json({ ok: true, success: true, job: updated.rows[0] });
  });

  // ── Commissions, Rules & Payout Vouchers ───────────────────────────────────
  router.get('/commissions/stats', async (req, res) => {
    const q = await db.query(`
      SELECT
        COALESCE(SUM(CASE WHEN status = 'completed' AND payout_type != 'refund' THEN amount ELSE 0 END), 0)::numeric AS disbursed,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0)::numeric AS pending,
        COALESCE(SUM(CASE WHEN payout_type = 'refund' THEN amount ELSE 0 END), 0)::numeric AS refunds,
        COUNT(*)::int AS total_tx,
        (SELECT COUNT(*)::int FROM partner_businesses) AS biz_count
      FROM commission_payouts
    `);
    const r = q.rows[0];
    const stats = {
      totalDisbursed: Number(r.disbursed),
      pendingPayable: Number(r.pending),
      totalRefunds: Number(r.refunds),
      partnerCount: r.biz_count,
      totalTransactions: r.total_tx,
    };
    res.json({
      ok: true,
      success: true,
      stats,
      ...stats,
    });
  });

  router.get('/commissions/payouts', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM commission_payouts ORDER BY id DESC`)).rows;
    res.json({ ok: true, success: true, payouts: rows });
  });

  router.post('/commissions/payouts', async (req, res) => {
    const b = req.body || {};
    const voucherCode = `VCH-${Date.now().toString().slice(-6)}`;
    const inserted = await db.query(
      `INSERT INTO commission_payouts (
        voucher_code, payout_type, beneficiary_type, beneficiary_id, beneficiary_name,
        beneficiary_phone, beneficiary_account, amount, commission_percent,
        service_reference, transfer_mode, transaction_utr, status, notes, disbursed_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
      RETURNING *`,
      [
        voucherCode,
        String(b.payout_type || 'dealer_commission'),
        String(b.beneficiary_type || 'dealer'),
        String(b.beneficiary_id || ''),
        String(b.beneficiary_name || 'Partner'),
        String(b.beneficiary_phone || ''),
        String(b.beneficiary_account || ''),
        Number(b.amount || 0),
        Number(b.commission_percent || 15),
        String(b.service_reference || ''),
        String(b.transfer_mode || 'Bank Transfer (NEFT/IMPS)'),
        String(b.transaction_utr || `UTR${Date.now().toString().slice(-8)}`),
        String(b.status || 'completed'),
        String(b.notes || ''),
        String(b.disbursed_by || 'Super Admin'),
      ]
    );
    res.status(201).json({ ok: true, success: true, payout: inserted.rows[0] });
  });

  router.get('/commissions/partners', async (req, res) => {
    const rows = (
      await db.query(`
        SELECT id::text AS id, display_name AS name, partner_category AS category,
               owner_name AS contact, owner_phone AS phone, city, state
        FROM partner_businesses
        ORDER BY id DESC
      `)
    ).rows;
    res.json({ ok: true, success: true, partners: rows });
  });

  router.get('/commissions/rules', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM commission_rules ORDER BY id DESC`)).rows;
    res.json({ ok: true, success: true, rules: rows });
  });

  router.post('/commissions/rules', async (req, res) => {
    const b = req.body || {};
    const inserted = await db.query(
      `INSERT INTO commission_rules (name, partner_type, service_category, commission_percent, fixed_bonus, is_active)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [
        String(b.name || 'Commission Rule'),
        String(b.partner_type || 'dealer'),
        String(b.service_category || 'QR Tag Sale'),
        Number(b.commission_percent || 15),
        Number(b.fixed_bonus || 0),
        b.is_active !== false,
      ]
    );
    res.status(201).json({ ok: true, success: true, rule: inserted.rows[0] });
  });

  router.put('/commissions/rules/:id', async (req, res) => {
    const b = req.body || {};
    const updated = await db.query(
      `UPDATE commission_rules
       SET name = COALESCE($1, name),
           partner_type = COALESCE($2, partner_type),
           service_category = COALESCE($3, service_category),
           commission_percent = COALESCE($4, commission_percent),
           fixed_bonus = COALESCE($5, fixed_bonus),
           is_active = COALESCE($6, is_active)
       WHERE id = $7 RETURNING *`,
      [
        b.name ?? null,
        b.partner_type ?? null,
        b.service_category ?? null,
        b.commission_percent ?? null,
        b.fixed_bonus ?? null,
        b.is_active ?? null,
        Number(req.params.id),
      ]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Rule not found.' });
    res.json({ ok: true, success: true, rule: updated.rows[0] });
  });

  // ── Incentives & Cash Collections ──────────────────────────────────────────
  router.get('/incentives', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM incentives ORDER BY id DESC`)).rows;
    res.json({ incentives: rows });
  });

  router.post('/incentives', async (req, res) => {
    const b = req.body || {};
    const txCode = `INC-${Date.now().toString().slice(-6)}`;
    const inserted = await db.query(
      `INSERT INTO incentives (tx_code, staff_id, staff_name, incentive_type, reference_code, amount, status)
       VALUES ($1,$2,$3,$4,$5,$6,'pending') RETURNING *`,
      [
        txCode,
        b.staff_id ? Number(b.staff_id) : null,
        String(b.staff_name || ''),
        String(b.incentive_type || 'Onboarding Bonus'),
        String(b.reference_code || ''),
        Number(b.amount || 0),
      ]
    );
    res.status(201).json({ ok: true, success: true, incentive: inserted.rows[0] });
  });

  const approveIncentive = async (req, res) => {
    const updated = await db.query(
      `UPDATE incentives SET status = 'approved', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Incentive not found.' });
    res.json({ ok: true, success: true, incentive: updated.rows[0] });
  };
  router.patch('/incentives/:id/approve', approveIncentive);
  router.put('/incentives/:id/approve', approveIncentive);

  const releaseIncentive = async (req, res) => {
    const b = req.body || {};
    const updated = await db.query(
      `UPDATE incentives
       SET status = 'paid',
           payout_reference = COALESCE($1, payout_reference),
           payout_date = COALESCE($2, payout_date),
           updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [b.payoutReference || b.payout_reference || 'PAYOUT', b.payoutDate || b.payout_date || new Date().toISOString().split('T')[0], Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Incentive not found.' });
    res.json({ ok: true, success: true, incentive: updated.rows[0] });
  };
  router.patch('/incentives/:id/release-payout', releaseIncentive);
  router.put('/incentives/:id/release-payout', releaseIncentive);

  router.post('/incentives/:id/reverse', async (req, res) => {
    const b = req.body || {};
    const updated = await db.query(
      `UPDATE incentives
       SET status = 'reversed',
           reversal_reason = COALESCE($1, reversal_reason),
           payout_reference = COALESCE($2, payout_reference),
           updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [b.reason || 'Reversed', b.reversalReference || null, Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Incentive not found.' });
    res.json({ ok: true, success: true, incentive: updated.rows[0] });
  });

  router.get('/cash-collections', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM cash_collections ORDER BY id DESC`)).rows;
    res.json({ collections: rows });
  });

  router.post('/cash-collections', async (req, res) => {
    const b = req.body || {};
    const receiptCode = `CASH-${Date.now().toString().slice(-6)}`;
    const inserted = await db.query(
      `INSERT INTO cash_collections (receipt_code, amount, collected_by, customer_vendor_name, purpose, notes)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [
        receiptCode,
        Number(b.amount || 0),
        String(b.collected_by || ''),
        String(b.customer_vendor_name || ''),
        String(b.purpose || 'vendor_onboarding_fee'),
        String(b.notes || ''),
      ]
    );
    res.status(201).json({ ok: true, success: true, collection: inserted.rows[0] });
  });

  const verifyCash = async (req, res) => {
    const updated = await db.query(
      `UPDATE cash_collections SET status = 'verified', verified_at = NOW() WHERE id = $1 RETURNING *`,
      [Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Cash collection record not found.' });
    res.json({ ok: true, success: true, collection: updated.rows[0] });
  };
  router.patch('/cash-collections/:id/verify', verifyCash);
  router.put('/cash-collections/:id/verify', verifyCash);

  return router;
}

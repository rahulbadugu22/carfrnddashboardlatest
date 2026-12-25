import express from 'express';
import { writeAuditLog } from '../auth.js';
import { withTransaction } from '../db.js';
import { generateQrDataUrl, getPublicQrUrl, isValidPhone, normalizePhone, normalizeVehicleReg } from '../utils/helpers.js';

export function createQrRouter(db, { requireAuth, requirePermission }) {
  const router = express.Router();

  function buildStickerQuery(whereClause = '') {
    return `
      SELECT q.*,
             b.batch_code,
             b.source AS batch_source,
             b.start_serial AS batch_start_serial,
             b.end_serial AS batch_end_serial,
             b.quantity AS batch_quantity,
             c.full_name AS customer_name,
             c.phone AS customer_phone,
             c.emergency_contact,
             a.name AS apartment_name,
             a.code AS apartment_code
      FROM qr_stickers q
      LEFT JOIN qr_batches b ON b.id = q.batch_id
      LEFT JOIN customers c ON c.id = q.customer_id
      LEFT JOIN apartments a ON a.id = q.apartment_id
      ${whereClause}
      ORDER BY q.id DESC
    `;
  }

  async function allocateAndRecordBatch({
    sector,
    qty,
    resolvedLocation,
    resolvedAptId,
    cleanDesign,
    user,
    source = 'studio',
    parentBatchId = null,
  }) {
    const prefix = `CF-${sector.code}-`;
    return withTransaction(db, async (client) => {
      await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`sector_serial:${prefix}`]);

      const maxRes = await client.query(
        `SELECT COALESCE(MAX((REGEXP_MATCH(sticker_id, '([0-9]+)$'))[1]::bigint), 0) AS max_num
         FROM qr_stickers
         WHERE sticker_id LIKE $1`,
        [`${prefix}%`]
      );
      const startNum = Number(maxRes.rows[0]?.max_num || 0) + 1;

      const tags = [];
      for (let i = 0; i < qty; i++) {
        const padded = String(startNum + i).padStart(4, '0');
        tags.push(`${prefix}${padded}`);
      }

      const startSerial = tags[0] || '';
      const endSerial = tags[tags.length - 1] || startSerial;
      const batchCode = `BATCH-${sector.code}-${String(startNum).padStart(4, '0')}-${String(startNum + qty - 1).padStart(4, '0')}-${Date.now().toString(36).slice(-4).toUpperCase()}`;

      const batchInsert = await client.query(
        `INSERT INTO qr_batches (
          batch_code, district, dealer_name, showroom_name, quantity,
          start_serial, end_serial, tokens_json, downloaded_by,
          sector_id, sector_name, sector_code, apartment_id, location_name,
          design_json, created_by, source, parent_batch_id
        ) VALUES ($1, '', $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12, $13, $14::jsonb, $15, $16, $17)
        RETURNING *`,
        [
          batchCode,
          sector.name,
          resolvedLocation || sector.name,
          qty,
          startSerial,
          endSerial,
          JSON.stringify(tags),
          String(user?.full_name || user?.username || 'Admin'),
          sector.id,
          sector.name,
          sector.code,
          resolvedAptId || null,
          resolvedLocation || '',
          JSON.stringify(cleanDesign),
          user?.id || null,
          source,
          parentBatchId || null,
        ]
      );
      const batchRow = batchInsert.rows[0];

      await client.query(
        `INSERT INTO qr_stickers (
          sticker_id, serial_number, sector_id, sector_name, sector_code,
          location_name, apartment_id, batch_id, design_json, status, created_by
        )
        SELECT t.tag_id, t.tag_id, $2, $3, $4, $5, $6, $7, $8::jsonb, 'pending_registration', $9
        FROM UNNEST($1::text[]) AS t(tag_id)`,
        [
          tags,
          sector.id,
          sector.name,
          sector.code,
          resolvedLocation,
          resolvedAptId,
          batchRow.id,
          JSON.stringify(cleanDesign),
          user?.id || null,
        ]
      );

      return { batch: batchRow, tags };
    });
  }

  router.get('/sectors', requireAuth, requirePermission('qr.view'), async (req, res) => {
    const rows = (
      await db.query(`
        SELECT s.*,
               (SELECT COUNT(*)::int FROM qr_stickers q WHERE q.sector_id = s.id) AS total_stickers,
               (SELECT COUNT(*)::int FROM qr_stickers q WHERE q.sector_id = s.id AND q.status = 'active') AS active_stickers,
               (SELECT COUNT(*)::int FROM qr_stickers q WHERE q.sector_id = s.id AND q.status = 'pending_registration') AS pending_stickers,
               (SELECT COUNT(*)::int FROM qr_stickers q WHERE q.sector_id = s.id AND q.status = 'deactivated') AS deactivated_stickers
        FROM sectors s
        ORDER BY s.id ASC
      `)
    ).rows;
    res.json({ sectors: rows });
  });

  function normalizeSectorFields(rawFields) {
    if (!Array.isArray(rawFields)) return [];
    const allowedTypes = new Set(['text_only', 'text', 'number', 'tel', 'email', 'textarea', 'select', 'apartment_picker']);
    return rawFields
      .map((f, idx) => {
        const label = String(f?.label || '').trim();
        if (!label) return null;
        const key = String(f?.key || label)
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '') || `field_${idx + 1}`;
        const type = allowedTypes.has(f?.type) ? f.type : 'text';
        const options = Array.isArray(f?.options)
          ? f.options.map((o) => String(o).trim()).filter(Boolean)
          : String(f?.options || '')
              .split(',')
              .map((o) => o.trim())
              .filter(Boolean);
        return {
          key,
          label,
          type,
          placeholder: String(f?.placeholder || '').trim(),
          options: type === 'select' ? options : [],
          required: Boolean(f?.required),
        };
      })
      .filter(Boolean);
  }

  router.post('/sectors', requireAuth, requirePermission('qr.generate'), async (req, res) => {
    const {
      name,
      code,
      description = '',
      accent_color = '#FF2B85',
      default_tagline = 'Smart Safety Tag',
      fields_json = [],
      sticker_price = 490,
      mrp = 549,
      b2b_price = 25,
      gst_rate = 0,
      gst_enabled = false,
      gst_inclusive = true,
      delivery_fee = 0,
      bulk_discount_qty = 0,
      bulk_discount_percent = 0,
    } = req.body || {};
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'Sector name is required.' });
    }
    const rawCode = String(code || cleanName.replace(/[^A-Za-z]/g, '').slice(0, 3)).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (rawCode.length < 2 || rawCode.length > 6) {
      return res.status(400).json({ error: 'Sector code must be 2 to 6 alphanumeric characters (e.g. APT, PTB, SMK).' });
    }
    const cleanPrice = Math.max(0, Number(sticker_price) || 0);
    const cleanMrp = Math.max(cleanPrice, Number(mrp) || cleanPrice);
    const cleanB2b = Math.max(0, Number(b2b_price) || 0);
    const cleanGst = Math.min(100, Math.max(0, Number(gst_rate ?? 18)));
    const cleanDelivery = Math.max(0, Number(delivery_fee || 0));
    const cleanBulkQty = Math.max(0, Number.parseInt(String(bulk_discount_qty || 0), 10) || 0);
    const cleanBulkPct = Math.min(90, Math.max(0, Number(bulk_discount_percent || 0)));
    const normalizedFields = normalizeSectorFields(fields_json);

    try {
      const inserted = await db.query(
        `INSERT INTO sectors (
           name, code, description, accent_color, default_tagline, fields_json,
           sticker_price, mrp, b2b_price, gst_rate, gst_enabled, gst_inclusive,
           delivery_fee, bulk_discount_qty, bulk_discount_percent, is_active
         )
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, $13, $14, $15, TRUE) RETURNING *`,
        [
          cleanName,
          rawCode,
          String(description).trim(),
          String(accent_color || '#FF2B85'),
          String(default_tagline || 'Smart Safety Tag').trim(),
          JSON.stringify(normalizedFields),
          cleanPrice,
          cleanMrp,
          cleanB2b,
          cleanGst,
          Boolean(gst_enabled),
          gst_inclusive !== false,
          cleanDelivery,
          cleanBulkQty,
          cleanBulkPct,
        ]
      );
      await writeAuditLog(db, req.user, 'SECTOR_CREATED', 'sector', inserted.rows[0].id, {
        name: cleanName,
        code: rawCode,
        sticker_price: cleanPrice,
        fields_count: normalizedFields.length,
      });
      res.status(201).json({ sector: inserted.rows[0] });
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'A sector with this name or code already exists.' });
      }
      return res.status(500).json({ error: err.message });
    }
  });

  router.patch('/sectors/:id', requireAuth, requirePermission('qr.generate'), async (req, res) => {
    const id = Number(req.params.id);
    const {
      name,
      description,
      accent_color,
      default_tagline,
      is_active,
      fields_json,
      sticker_price,
      mrp,
      b2b_price,
      gst_rate,
      gst_enabled,
      gst_inclusive,
      delivery_fee,
      bulk_discount_qty,
      bulk_discount_percent,
    } = req.body || {};
    const normalizedFields = fields_json !== undefined ? normalizeSectorFields(fields_json) : null;
    const updated = await db.query(
      `UPDATE sectors
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           accent_color = COALESCE($3, accent_color),
           default_tagline = COALESCE($4, default_tagline),
           is_active = COALESCE($5, is_active),
           fields_json = COALESCE($6::jsonb, fields_json),
           sticker_price = COALESCE($7, sticker_price),
           mrp = COALESCE($8, mrp),
           b2b_price = COALESCE($9, b2b_price),
           gst_rate = COALESCE($10, gst_rate),
           gst_enabled = COALESCE($11, gst_enabled),
           gst_inclusive = COALESCE($12, gst_inclusive),
           delivery_fee = COALESCE($13, delivery_fee),
           bulk_discount_qty = COALESCE($14, bulk_discount_qty),
           bulk_discount_percent = COALESCE($15, bulk_discount_percent)
       WHERE id = $16 RETURNING *`,
      [
        name !== undefined ? String(name).trim() : null,
        description !== undefined ? String(description).trim() : null,
        accent_color !== undefined ? String(accent_color) : null,
        default_tagline !== undefined ? String(default_tagline).trim() : null,
        is_active !== undefined ? Boolean(is_active) : null,
        normalizedFields !== null ? JSON.stringify(normalizedFields) : null,
        sticker_price !== undefined ? Math.max(0, Number(sticker_price) || 0) : null,
        mrp !== undefined ? Math.max(0, Number(mrp) || 0) : null,
        b2b_price !== undefined ? Math.max(0, Number(b2b_price) || 0) : null,
        gst_rate !== undefined ? Math.min(100, Math.max(0, Number(gst_rate) || 0)) : null,
        gst_enabled !== undefined ? Boolean(gst_enabled) : null,
        gst_inclusive !== undefined ? Boolean(gst_inclusive) : null,
        delivery_fee !== undefined ? Math.max(0, Number(delivery_fee) || 0) : null,
        bulk_discount_qty !== undefined ? Math.max(0, Number.parseInt(String(bulk_discount_qty), 10) || 0) : null,
        bulk_discount_percent !== undefined ? Math.min(90, Math.max(0, Number(bulk_discount_percent) || 0)) : null,
        id,
      ]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Sector not found.' });
    const updatedSec = updated.rows[0];
    if (String(updatedSec.code || '').toUpperCase() === 'WEB') {
      const curRow = (await db.query(`SELECT value_json FROM platform_settings WHERE key = 'pricing'`)).rows[0];
      const cur = curRow?.value_json || {};
      const synced = {
        ...cur,
        base_price: Number(updatedSec.b2b_price ?? cur.base_price ?? 25),
        customer_price: Number(updatedSec.sticker_price ?? cur.customer_price ?? 490),
        mrp: Number(updatedSec.mrp ?? cur.mrp ?? 549),
        gst_enabled: updatedSec.gst_enabled !== undefined ? Boolean(updatedSec.gst_enabled) : Boolean(cur.gst_enabled),
        gst_rate: Number(updatedSec.gst_rate ?? cur.gst_rate ?? 0),
        delivery_fee: Number(updatedSec.delivery_fee ?? cur.delivery_fee ?? 0),
      };
      await db.query(
        `INSERT INTO platform_settings (key, value_json, updated_at)
         VALUES ('pricing', $1::jsonb, NOW())
         ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = NOW()`,
        [JSON.stringify(synced)]
      );
    }
    res.json({ sector: updatedSec });
  });

  router.delete('/sectors/:id', requireAuth, requirePermission('qr.generate'), async (req, res) => {
    const id = Number(req.params.id);
    const used = (await db.query('SELECT COUNT(*)::int AS cnt FROM qr_stickers WHERE sector_id = $1', [id])).rows[0].cnt;
    if (used > 0) {
      const updated = await db.query('UPDATE sectors SET is_active = FALSE WHERE id = $1 RETURNING *', [id]);
      return res.json({ deactivated: true, sector: updated.rows[0] });
    }
    await db.query('DELETE FROM sectors WHERE id = $1', [id]);
    res.json({ deleted: true });
  });

  router.get('/', requireAuth, requirePermission('qr.view'), async (req, res) => {
    const { status, apartment_id, sector_id, search, page = 1, limit = 100 } = req.query;
    const conditions = [];
    const params = [];

    const addParam = (val) => {
      params.push(val);
      return `$${params.length}`;
    };

    if (!req.user.is_super_admin) {
      if (!req.user.apartment_id) {
        return res.json({ stickers: [], total: 0, page: 1, limit: 100, totalPages: 1 });
      }
      conditions.push(`q.apartment_id = ${addParam(req.user.apartment_id)}`);
    } else if (apartment_id) {
      conditions.push(`q.apartment_id = ${addParam(Number(apartment_id))}`);
    }

    if (sector_id) {
      conditions.push(`q.sector_id = ${addParam(Number(sector_id))}`);
    }

    if (status) {
      const normalizedStatus = String(status) === 'pending' ? 'pending_registration' : String(status);
      conditions.push(`q.status = ${addParam(normalizedStatus)}`);
    }

    if (search) {
      const p = addParam(`%${String(search).trim()}%`);
      conditions.push(
        `(q.sticker_id ILIKE ${p} OR q.serial_number ILIKE ${p} OR q.sector_name ILIKE ${p} OR q.location_name ILIKE ${p} OR q.vehicle_reg_number ILIKE ${p} OR COALESCE(b.batch_code, '') ILIKE ${p} OR c.full_name ILIKE ${p} OR c.phone ILIKE ${p})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const pageNum = Math.max(1, Number.parseInt(String(page), 10) || 1);
    const lim = Math.min(Math.max(1, Number.parseInt(String(limit), 10) || 100), 500);
    const offset = (pageNum - 1) * lim;

    const countQuery = `
      SELECT COUNT(*)::int AS total
      FROM qr_stickers q
      LEFT JOIN qr_batches b ON b.id = q.batch_id
      LEFT JOIN customers c ON c.id = q.customer_id
      LEFT JOIN apartments a ON a.id = q.apartment_id
      ${whereClause}
    `;
    const listQuery = `
      ${buildStickerQuery(whereClause)}
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const [countRes, rowsRes] = await Promise.all([
      db.query(countQuery, params),
      db.query(listQuery, [...params, lim, offset]),
    ]);

    const total = Number(countRes.rows[0]?.total || 0);
    const stickers = rowsRes.rows.map((row) => ({
      ...row,
      qr_url: getPublicQrUrl(row.sticker_id),
    }));

    res.json({
      stickers,
      total,
      page: pageNum,
      limit: lim,
      totalPages: Math.max(1, Math.ceil(total / lim)),
    });
  });

  router.get('/:stickerId/image', requireAuth, requirePermission('qr.view'), async (req, res) => {
    const stickerId = String(req.params.stickerId || '').trim();
    const sticker = (await db.query(buildStickerQuery('WHERE q.sticker_id = $1'), [stickerId])).rows[0];
    if (!sticker) {
      return res.status(404).json({ error: 'QR sticker not found.' });
    }
    if (!req.user.is_super_admin && sticker.apartment_id !== req.user.apartment_id) {
      return res.status(403).json({ error: 'You are not authorized to access this QR code.' });
    }
    const globalDesign = (await db.query(`SELECT value_json FROM platform_settings WHERE key = 'qr_design'`)).rows[0]?.value_json || {};
    const effectiveDesign = {
      ...globalDesign,
      ...(sticker.design_json && typeof sticker.design_json === 'object' ? sticker.design_json : {}),
    };
    const qrColor = String(req.query.color || effectiveDesign.qrCodeColor || '#0F172A');
    const data_url = await generateQrDataUrl(sticker.sticker_id, qrColor);
    res.json({
      sticker_id: sticker.sticker_id,
      serial_number: sticker.serial_number || sticker.sticker_id,
      sector_id: sticker.sector_id,
      sector_name: sticker.sector_name,
      sector_code: sticker.sector_code,
      location_name: sticker.location_name || sticker.apartment_name || '',
      design_json: effectiveDesign,
      qr_url: getPublicQrUrl(sticker.sticker_id),
      data_url,
    });
  });

  router.post('/generate', requireAuth, requirePermission('qr.generate'), async (req, res) => {
    const {
      count = 1,
      sticker_id,
      sector_id,
      location_name = '',
      apartment_id = null,
      design_config = null,
    } = req.body || {};
    const createdRecords = [];

    const savedDesignRow = (
      await db.query("SELECT value_json FROM platform_settings WHERE key = 'qr_design'")
    ).rows[0];
    const baseDesign = savedDesignRow?.value_json || {};
    const cleanDesign =
      design_config && typeof design_config === 'object' && Object.keys(design_config).length > 0
        ? { ...baseDesign, ...design_config }
        : { ...baseDesign };
    const qrColor = String(cleanDesign?.qrCodeColor || '#0F172A');

    let createdBatch = null;
    if (sticker_id) {
      const cleanId = String(sticker_id).trim();
      if (!/^[A-Za-z0-9_-]{2,32}$/.test(cleanId)) {
        return res.status(400).json({ error: 'Sticker ID must be 2-32 alphanumeric/dash/underscore characters.' });
      }
      const inserted = await db.query(
        `INSERT INTO qr_stickers (sticker_id, serial_number, design_json, status, created_by)
         VALUES ($1, $1, $2::jsonb, 'pending_registration', $3)
         ON CONFLICT (sticker_id) DO NOTHING
         RETURNING id`,
        [cleanId, JSON.stringify(cleanDesign), req.user.id]
      );
      if (inserted.rowCount === 0) {
        return res.status(409).json({ error: `Sticker ID ${cleanId} already exists.` });
      }
      createdRecords.push({
        sticker_id: cleanId,
        serial_number: cleanId,
        sector_id: null,
        sector_name: '',
        sector_code: '',
        location_name: '',
        design_json: cleanDesign,
      });
    } else {
      let sector = null;
      if (sector_id) {
        sector = (await db.query('SELECT * FROM sectors WHERE id = $1', [Number(sector_id)])).rows[0];
      }
      if (!sector) {
        sector = (await db.query('SELECT * FROM sectors WHERE is_active = TRUE ORDER BY id ASC LIMIT 1')).rows[0];
      }
      if (!sector) {
        return res.status(400).json({ error: 'Please select or create a sector first.' });
      }

      const qty = Math.min(Math.max(Number(count) || 1, 1), 500);
      let resolvedLocation = String(location_name || '').trim();
      let resolvedAptId = apartment_id ? Number(apartment_id) : null;
      if (resolvedAptId && !resolvedLocation) {
        const aptRow = (await db.query('SELECT name FROM apartments WHERE id = $1', [resolvedAptId])).rows[0];
        if (aptRow) resolvedLocation = aptRow.name;
      }

      const { batch, tags: batchTags } = await allocateAndRecordBatch({
        sector,
        qty,
        resolvedLocation,
        resolvedAptId,
        cleanDesign,
        user: req.user,
        source: 'studio',
      });
      createdBatch = batch;

      for (const tagId of batchTags) {
        createdRecords.push({
          sticker_id: tagId,
          serial_number: tagId,
          sector_id: sector.id,
          sector_name: sector.name,
          sector_code: sector.code,
          location_name: resolvedLocation,
          batch_id: batch.id,
          batch_code: batch.batch_code,
          design_json: cleanDesign,
        });
      }
    }

    const stickers = await Promise.all(
      createdRecords.map(async (rec) => ({
        ...rec,
        status: 'pending_registration',
        qr_url: getPublicQrUrl(rec.sticker_id),
        data_url: await generateQrDataUrl(rec.sticker_id, qrColor),
      }))
    );

    await writeAuditLog(db, req.user, 'QR_GENERATED', 'qr_sticker', stickers.map((s) => s.sticker_id).join(','), {
      count: stickers.length,
      sector: stickers[0]?.sector_name || 'direct',
      batch_code: createdBatch?.batch_code || '',
    });

    res.status(201).json({ stickers, batch: createdBatch });
  });

  // ── QR Generation Batch History, Load/Reprint & Bulk Regenerate ────────────
  router.get('/batches', requireAuth, requirePermission('qr.view'), async (req, res) => {
    const { sector_id, search, page = 1, limit = 25 } = req.query;
    const conds = [];
    const params = [];
    const addParam = (val) => {
      params.push(val);
      return `$${params.length}`;
    };

    if (!req.user.is_super_admin) {
      if (!req.user.apartment_id) {
        return res.json({ batches: [], total: 0, page: 1, limit: 25, totalPages: 1 });
      }
      conds.push(`b.apartment_id = ${addParam(req.user.apartment_id)}`);
    }
    if (sector_id) {
      conds.push(`b.sector_id = ${addParam(Number(sector_id))}`);
    }
    if (search) {
      const p = addParam(`%${String(search).trim()}%`);
      conds.push(
        `(b.batch_code ILIKE ${p} OR b.sector_name ILIKE ${p} OR b.sector_code ILIKE ${p} OR b.location_name ILIKE ${p} OR b.start_serial ILIKE ${p} OR b.end_serial ILIKE ${p})`
      );
    }

    const whereClause = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const pageNum = Math.max(1, Number.parseInt(String(page), 10) || 1);
    const lim = Math.min(Math.max(1, Number.parseInt(String(limit), 10) || 25), 100);
    const offset = (pageNum - 1) * lim;

    const [countRes, rowsRes] = await Promise.all([
      db.query(`SELECT COUNT(*)::int AS total FROM qr_batches b ${whereClause}`, params),
      db.query(
        `SELECT b.*,
                a.name AS apartment_name,
                a.city AS apartment_city,
                (SELECT COUNT(*)::int FROM qr_stickers q WHERE q.batch_id = b.id AND q.status = 'active') AS active_count,
                (SELECT COUNT(*)::int FROM qr_stickers q WHERE q.batch_id = b.id AND q.status = 'pending_registration') AS pending_count,
                (SELECT COUNT(*)::int FROM qr_stickers q WHERE q.batch_id = b.id AND q.status = 'deactivated') AS deactivated_count
         FROM qr_batches b
         LEFT JOIN apartments a ON a.id = b.apartment_id
         ${whereClause}
         ORDER BY b.id DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, lim, offset]
      ),
    ]);

    const total = Number(countRes.rows[0]?.total || 0);
    res.json({
      batches: rowsRes.rows,
      total,
      page: pageNum,
      limit: lim,
      totalPages: Math.max(1, Math.ceil(total / lim)),
    });
  });

  router.get('/batches/:id/stickers', requireAuth, requirePermission('qr.view'), async (req, res) => {
    const batchId = Number(req.params.id);
    const batch = (await db.query(`SELECT * FROM qr_batches WHERE id = $1`, [batchId])).rows[0];
    if (!batch) {
      return res.status(404).json({ error: 'QR batch not found.' });
    }
    if (!req.user.is_super_admin && batch.apartment_id !== req.user.apartment_id) {
      return res.status(403).json({ error: 'You are not authorized to access this batch.' });
    }

    const tokens = Array.isArray(batch.tokens_json) ? batch.tokens_json : [];
    const rows = (
      await db.query(
        `SELECT q.*, a.name AS apartment_name
         FROM qr_stickers q
         LEFT JOIN apartments a ON a.id = q.apartment_id
         WHERE q.batch_id = $1 OR (ARRAY_LENGTH($2::text[], 1) > 0 AND q.sticker_id = ANY($2::text[]))
         ORDER BY q.id ASC`,
        [batch.id, tokens]
      )
    ).rows;

    const stickers = await Promise.all(
      rows.map(async (rec) => {
        const effDesign = {
          ...(batch.design_json && typeof batch.design_json === 'object' ? batch.design_json : {}),
          ...(rec.design_json && typeof rec.design_json === 'object' ? rec.design_json : {}),
        };
        const qrColor = String(effDesign.qrCodeColor || '#0F172A');
        return {
          ...rec,
          design_json: effDesign,
          qr_url: getPublicQrUrl(rec.sticker_id),
          data_url: await generateQrDataUrl(rec.sticker_id, qrColor),
        };
      })
    );

    res.json({ batch, stickers });
  });

  router.post('/batches/:id/regenerate', requireAuth, requirePermission('qr.generate'), async (req, res) => {
    const batchId = Number(req.params.id);
    const b = req.body || {};
    const mode = b.mode === 'update_design' ? 'update_design' : 'new_batch';

    const oldBatch = (await db.query(`SELECT * FROM qr_batches WHERE id = $1`, [batchId])).rows[0];
    if (!oldBatch) {
      return res.status(404).json({ error: 'Source batch not found.' });
    }

    const savedDesignRow = (
      await db.query("SELECT value_json FROM platform_settings WHERE key = 'qr_design'")
    ).rows[0];
    const baseDesign = savedDesignRow?.value_json || {};
    const fallbackDesign =
      oldBatch.design_json && typeof oldBatch.design_json === 'object' && Object.keys(oldBatch.design_json).length > 0
        ? oldBatch.design_json
        : baseDesign;
    const cleanDesign =
      b.design_config && typeof b.design_config === 'object' && Object.keys(b.design_config).length > 0
        ? { ...baseDesign, ...b.design_config }
        : { ...baseDesign, ...fallbackDesign };
    const qrColor = String(cleanDesign?.qrCodeColor || '#0F172A');

    if (mode === 'update_design') {
      const tokens = Array.isArray(oldBatch.tokens_json) ? oldBatch.tokens_json : [];
      await db.query(
        `UPDATE qr_batches SET design_json = $1::jsonb WHERE id = $2`,
        [JSON.stringify(cleanDesign), oldBatch.id]
      );
      await db.query(
        `UPDATE qr_stickers
         SET design_json = $1::jsonb, updated_at = NOW()
         WHERE batch_id = $2 OR (ARRAY_LENGTH($3::text[], 1) > 0 AND sticker_id = ANY($3::text[]))`,
        [JSON.stringify(cleanDesign), oldBatch.id, tokens]
      );

      const refreshed = (
        await db.query(
          `SELECT * FROM qr_stickers
           WHERE batch_id = $1 OR (ARRAY_LENGTH($2::text[], 1) > 0 AND sticker_id = ANY($2::text[]))
           ORDER BY id ASC`,
          [oldBatch.id, tokens]
        )
      ).rows;

      const stickers = await Promise.all(
        refreshed.map(async (rec) => ({
          ...rec,
          design_json: cleanDesign,
          qr_url: getPublicQrUrl(rec.sticker_id),
          data_url: await generateQrDataUrl(rec.sticker_id, qrColor),
        }))
      );

      await writeAuditLog(db, req.user, 'QR_BATCH_DESIGN_REGENERATED', 'qr_batch', oldBatch.batch_code, {
        batch_id: oldBatch.id,
        count: stickers.length,
      });

      return res.json({ mode: 'update_design', batch: { ...oldBatch, design_json: cleanDesign }, stickers });
    }

    // Default mode: 'new_batch' -> bulk regenerate brand-new sequential tags under the same sector/location/apartment
    let sector = null;
    if (oldBatch.sector_id) {
      sector = (await db.query('SELECT * FROM sectors WHERE id = $1', [oldBatch.sector_id])).rows[0];
    }
    if (!sector && oldBatch.sector_code) {
      sector = (await db.query('SELECT * FROM sectors WHERE code = $1', [oldBatch.sector_code])).rows[0];
    }
    if (!sector) {
      sector = (await db.query('SELECT * FROM sectors WHERE is_active = TRUE ORDER BY id ASC LIMIT 1')).rows[0];
    }
    if (!sector) {
      return res.status(400).json({ error: 'Sector for this batch no longer exists.' });
    }

    const qty = Math.min(Math.max(Number(b.count || oldBatch.quantity) || 1, 1), 500);
    const { batch: newBatch, tags } = await allocateAndRecordBatch({
      sector,
      qty,
      resolvedLocation: b.location_name !== undefined ? String(b.location_name).trim() : (oldBatch.location_name || ''),
      resolvedAptId: b.apartment_id !== undefined ? (b.apartment_id ? Number(b.apartment_id) : null) : oldBatch.apartment_id,
      cleanDesign,
      user: req.user,
      source: 'regenerate',
      parentBatchId: oldBatch.id,
    });

    const stickers = await Promise.all(
      tags.map(async (tagId) => ({
        sticker_id: tagId,
        serial_number: tagId,
        sector_id: sector.id,
        sector_name: sector.name,
        sector_code: sector.code,
        location_name: newBatch.location_name,
        batch_id: newBatch.id,
        batch_code: newBatch.batch_code,
        design_json: cleanDesign,
        status: 'pending_registration',
        qr_url: getPublicQrUrl(tagId),
        data_url: await generateQrDataUrl(tagId, qrColor),
      }))
    );

    await writeAuditLog(db, req.user, 'QR_BATCH_REGENERATED', 'qr_batch', newBatch.batch_code, {
      parent_batch_id: oldBatch.id,
      parent_batch_code: oldBatch.batch_code,
      count: stickers.length,
      sector: sector.name,
    });

    res.status(201).json({ mode: 'new_batch', batch: newBatch, stickers });
  });

  router.patch('/:stickerId/deactivate', requireAuth, requirePermission('qr.activate_deactivate'), async (req, res) => {
    const stickerId = String(req.params.stickerId || '').trim();
    const sticker = (await db.query('SELECT * FROM qr_stickers WHERE sticker_id = $1', [stickerId])).rows[0];
    if (!sticker) {
      return res.status(404).json({ error: 'QR sticker not found.' });
    }

    await db.query(
      `UPDATE qr_stickers
       SET status = 'deactivated',
           deactivated_at = NOW(),
           deactivated_by = $1,
           updated_at = NOW()
       WHERE sticker_id = $2`,
      [req.user.id, stickerId]
    );

    await writeAuditLog(db, req.user, 'QR_DEACTIVATED', 'qr_sticker', stickerId, {
      vehicle_reg_number: sticker.vehicle_reg_number,
      customer_id: sticker.customer_id,
    });

    const updated = (await db.query(buildStickerQuery('WHERE q.sticker_id = $1'), [stickerId])).rows[0];
    res.json({ sticker: { ...updated, qr_url: getPublicQrUrl(stickerId) } });
  });

  router.patch('/:stickerId/activate', requireAuth, requirePermission('qr.activate_deactivate'), async (req, res) => {
    const stickerId = String(req.params.stickerId || '').trim();
    const sticker = (await db.query('SELECT * FROM qr_stickers WHERE sticker_id = $1', [stickerId])).rows[0];
    if (!sticker) {
      return res.status(404).json({ error: 'QR sticker not found.' });
    }
    if (!sticker.customer_id || !sticker.vehicle_reg_number) {
      return res.status(400).json({
        error: 'Cannot activate an unassigned QR sticker without customer & vehicle mapping. Use Reassign or let the customer register via QR scan.',
      });
    }

    await db.query(
      `UPDATE qr_stickers
       SET status = 'active',
           activated_at = COALESCE(activated_at, NOW()),
           deactivated_at = NULL,
           deactivated_by = NULL,
           updated_at = NOW()
       WHERE sticker_id = $1`,
      [stickerId]
    );

    await writeAuditLog(db, req.user, 'QR_ACTIVATED', 'qr_sticker', stickerId, {
      vehicle_reg_number: sticker.vehicle_reg_number,
    });

    const updated = (await db.query(buildStickerQuery('WHERE q.sticker_id = $1'), [stickerId])).rows[0];
    res.json({ sticker: { ...updated, qr_url: getPublicQrUrl(stickerId) } });
  });

  router.post('/:stickerId/reassign', requireAuth, requirePermission('qr.reassign'), async (req, res) => {
    const stickerId = String(req.params.stickerId || '').trim();
    const sticker = (await db.query('SELECT * FROM qr_stickers WHERE sticker_id = $1', [stickerId])).rows[0];
    if (!sticker) {
      return res.status(404).json({ error: 'QR sticker not found.' });
    }

    const {
      reset_to_pending = false,
      full_name,
      phone,
      emergency_contact,
      apartment_id,
      block,
      flat_number,
      vehicle_reg_number,
      vehicle_make,
      vehicle_model,
    } = req.body || {};

    if (reset_to_pending) {
      await db.query(
        `UPDATE qr_stickers
         SET status = 'pending_registration',
             customer_id = NULL,
             apartment_id = NULL,
             block = '',
             flat_number = '',
             vehicle_reg_number = '',
             vehicle_make = '',
             vehicle_model = '',
             activated_at = NULL,
             deactivated_at = NULL,
             deactivated_by = NULL,
             updated_at = NOW()
         WHERE sticker_id = $1`,
        [stickerId]
      );

      await writeAuditLog(db, req.user, 'QR_RESET_FOR_REASSIGNMENT', 'qr_sticker', stickerId, {
        previous_customer_id: sticker.customer_id,
        previous_vehicle: sticker.vehicle_reg_number,
      });

      const updated = (await db.query(buildStickerQuery('WHERE q.sticker_id = $1'), [stickerId])).rows[0];
      return res.json({ sticker: { ...updated, qr_url: getPublicQrUrl(stickerId) } });
    }

    if (
      !full_name ||
      !phone ||
      !emergency_contact ||
      !apartment_id ||
      !block ||
      !flat_number ||
      !vehicle_reg_number ||
      !vehicle_make ||
      !vehicle_model
    ) {
      return res.status(400).json({ error: 'All customer and vehicle fields are required to reassign a QR sticker.' });
    }

    const cleanPhone = normalizePhone(phone);
    const cleanEmergency = normalizePhone(emergency_contact);
    if (!isValidPhone(cleanPhone) || !isValidPhone(cleanEmergency)) {
      return res.status(400).json({ error: 'Valid phone numbers are required.' });
    }
    const cleanReg = normalizeVehicleReg(vehicle_reg_number);

    const apt = (await db.query('SELECT id FROM apartments WHERE id = $1', [Number(apartment_id)])).rows[0];
    if (!apt) {
      return res.status(400).json({ error: 'Selected apartment does not exist.' });
    }

    await withTransaction(db, async (client) => {
      const custRes = await client.query('SELECT id FROM customers WHERE phone = $1', [cleanPhone]);
      let customerId;
      if (custRes.rows[0]) {
        customerId = custRes.rows[0].id;
        await client.query(
          `UPDATE customers
           SET full_name = $1, emergency_contact = $2, apartment_id = $3, block = $4, flat_number = $5, updated_at = NOW()
           WHERE id = $6`,
          [String(full_name).trim(), cleanEmergency, apt.id, String(block).trim(), String(flat_number).trim(), customerId]
        );
      } else {
        const inserted = await client.query(
          `INSERT INTO customers (full_name, phone, emergency_contact, apartment_id, block, flat_number)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
          [String(full_name).trim(), cleanPhone, cleanEmergency, apt.id, String(block).trim(), String(flat_number).trim()]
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
          apt.id,
          String(block).trim(),
          String(flat_number).trim(),
          cleanReg,
          String(vehicle_make).trim(),
          String(vehicle_model).trim(),
          stickerId,
        ]
      );

      await client.query(
        `INSERT INTO audit_logs (actor_user_id, actor_username, action, target_type, target_id, details_json)
         VALUES ($1, $2, 'QR_REASSIGNED', 'qr_sticker', $3, $4)`,
        [
          req.user.id,
          req.user.username,
          stickerId,
          JSON.stringify({ new_customer_phone: cleanPhone, new_vehicle_reg: cleanReg, apartment_id: apt.id }),
        ]
      );
    });

    const updated = (await db.query(buildStickerQuery('WHERE q.sticker_id = $1'), [stickerId])).rows[0];
    res.json({ sticker: { ...updated, qr_url: getPublicQrUrl(stickerId) } });
  });

  router.get('/directory/customers', requireAuth, requirePermission('customers.view'), async (req, res) => {
    const { apartment_id, search, status: statusFilter, page = 1, limit = 100 } = req.query;
    const pageNum = Math.max(1, Number.parseInt(String(page), 10) || 1);
    const lim = Math.min(Math.max(1, Number.parseInt(String(limit), 10) || 100), 500);
    const offset = (pageNum - 1) * lim;

    // Non-super-admin (Apartment Manager) strictly scoped to their apartment's residents (zero N+1 queries)
    if (!req.user.is_super_admin) {
      if (!req.user.apartment_id) {
        return res.json({ customers: [], total: 0, page: 1, limit: lim, totalPages: 1 });
      }
      const params = [req.user.apartment_id];
      let searchClause = '';
      if (search) {
        params.push(`%${String(search).trim()}%`);
        searchClause = `AND (c.full_name ILIKE $2 OR c.phone ILIKE $2 OR c.flat_number ILIKE $2)`;
      }

      const [countRes, custRes] = await Promise.all([
        db.query(`SELECT COUNT(*)::int AS total FROM customers c WHERE c.apartment_id = $1 ${searchClause}`, params),
        db.query(
          `SELECT c.*, a.name AS apartment_name, a.code AS apartment_code, a.city AS city
           FROM customers c
           JOIN apartments a ON a.id = c.apartment_id
           WHERE c.apartment_id = $1 ${searchClause}
           ORDER BY c.id DESC
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, lim, offset]
        ),
      ]);

      const custIds = custRes.rows.map((c) => c.id);
      const vehiclesMap = new Map();
      if (custIds.length > 0) {
        const vRows = (
          await db.query(
            `SELECT id, customer_id, sticker_id, serial_number, sector_name, sector_code, status,
                    vehicle_reg_number, vehicle_make, vehicle_model, apartment_id, block, flat_number,
                    activated_at, deactivated_at
             FROM qr_stickers
             WHERE customer_id = ANY($1::int[])
             ORDER BY id ASC`,
            [custIds]
          )
        ).rows;
        for (const v of vRows) {
          const arr = vehiclesMap.get(v.customer_id) || [];
          arr.push(v);
          vehiclesMap.set(v.customer_id, arr);
        }
      }

      const total = Number(countRes.rows[0]?.total || 0);
      const enriched = custRes.rows.map((c) => ({
        ...c,
        name: c.full_name,
        source: 'Apartment',
        status: 'active',
        vehicles: vehiclesMap.get(c.id) || [],
      }));

      return res.json({
        customers: enriched,
        total,
        page: pageNum,
        limit: lim,
        totalPages: Math.max(1, Math.ceil(total / lim)),
      });
    }

    // Super Admin unified Registered Customer Directory (merges Website OTP Accounts + Website Buyers + QR Owners)
    const legacyConds = [];
    const legacyParams = [];
    if (apartment_id) {
      legacyParams.push(Number(apartment_id));
      legacyConds.push(`c.apartment_id = $${legacyParams.length}`);
    }
    const legacyWhere = legacyConds.length ? `WHERE ${legacyConds.join(' AND ')}` : '';

    const [legacyCustomers, webAccounts, allStickers, allOrders, notifyCntRow] = await Promise.all([
      db.query(
        `SELECT c.*, a.name AS apartment_name, a.code AS apartment_code, a.city AS apartment_city
         FROM customers c
         LEFT JOIN apartments a ON a.id = c.apartment_id
         ${legacyWhere}
         ORDER BY c.id DESC`,
        legacyParams
      ),
      apartment_id ? Promise.resolve({ rows: [] }) : db.query(`SELECT * FROM customer_accounts ORDER BY id DESC`),
      db.query(
        `SELECT q.id, q.customer_id, q.sticker_id, q.serial_number, q.sector_name, q.sector_code,
                q.location_name, q.sector_data_json, q.status, q.vehicle_reg_number, q.vehicle_make, q.vehicle_model,
                q.apartment_id, q.block, q.flat_number, q.activated_at, q.deactivated_at,
                a.name AS apartment_name
         FROM qr_stickers q
         LEFT JOIN apartments a ON a.id = q.apartment_id
         WHERE q.customer_id IS NOT NULL
         ORDER BY q.id ASC`
      ),
      db.query(`SELECT id, order_id, name, phone, email, vehicle_no, quantity, total_price, address, tracking_number, status, created_at FROM customer_orders ORDER BY id DESC`),
      db.query(`SELECT COUNT(*)::int AS cnt FROM notify_subscribers`),
    ]);

    const stickersByCustId = new Map();
    for (const st of allStickers.rows) {
      const list = stickersByCustId.get(st.customer_id) || [];
      list.push(st);
      stickersByCustId.set(st.customer_id, list);
    }

    const byPhone = new Map();
    const norm10 = (p) => String(p || '').replace(/\D/g, '').slice(-10);

    for (const acc of webAccounts.rows) {
      const key = norm10(acc.phone) || `acc-${acc.id}`;
      byPhone.set(key, {
        id: `web-${acc.id}`,
        account_id: acc.id,
        full_name: acc.name || 'CarFrnd Member',
        name: acc.name || 'CarFrnd Member',
        phone: acc.phone,
        email: acc.email || '',
        city: acc.city || '',
        emergency_contact: '',
        apartment_name: '',
        block: '',
        flat_number: '',
        source: 'Website Account',
        status: acc.status || 'active',
        created_at: acc.created_at,
        vehicles: [],
        orders: [],
      });
    }

    for (const c of legacyCustomers.rows) {
      const key = norm10(c.phone) || `cust-${c.id}`;
      const existing = byPhone.get(key);
      const custVehicles = stickersByCustId.get(c.id) || [];
      const isGenericFlat = !c.block || ['General', 'Online'].includes(c.block);
      const locLabel = isGenericFlat
        ? c.apartment_city || c.apartment_name || 'Direct Owner'
        : `${c.apartment_name || 'Apartment'} • Block ${c.block}, Flat ${c.flat_number}`;

      if (existing) {
        existing.customer_id = c.id;
        existing.full_name = existing.full_name && existing.full_name !== 'CarFrnd Member' ? existing.full_name : c.full_name;
        existing.name = existing.full_name;
        existing.emergency_contact = c.emergency_contact || existing.emergency_contact;
        existing.apartment_name = isGenericFlat ? existing.apartment_name : c.apartment_name;
        existing.block = isGenericFlat ? '' : c.block;
        existing.flat_number = isGenericFlat ? '' : c.flat_number;
        existing.city = existing.city || c.apartment_city || '';
        existing.location_summary = existing.city || locLabel;
        existing.vehicles = [...existing.vehicles, ...custVehicles];
        if (existing.source === 'Website Account') {
          existing.source = isGenericFlat ? 'Website + QR Tag' : 'Website + Apartment';
        }
      } else {
        byPhone.set(key, {
          id: c.id,
          customer_id: c.id,
          full_name: c.full_name,
          name: c.full_name,
          phone: c.phone,
          email: '',
          city: c.apartment_city || '',
          location_summary: locLabel,
          emergency_contact: c.emergency_contact || '',
          apartment_name: isGenericFlat ? '' : (c.apartment_name || ''),
          block: isGenericFlat ? '' : (c.block || ''),
          flat_number: isGenericFlat ? '' : (c.flat_number || ''),
          source: isGenericFlat ? 'QR Activation' : 'Apartment Resident',
          status: 'active',
          created_at: c.created_at,
          vehicles: custVehicles,
          orders: [],
        });
      }
    }

    for (const ord of allOrders.rows) {
      const key = norm10(ord.phone);
      if (!key) continue;
      const existing = byPhone.get(key);
      if (existing) {
        existing.orders.push(ord);
        if (!existing.email && ord.email) existing.email = ord.email;
        if ((!existing.full_name || existing.full_name === 'CarFrnd Member') && ord.name) {
          existing.full_name = ord.name;
          existing.name = ord.name;
        }
      } else if (!apartment_id) {
        byPhone.set(key, {
          id: `ord-${ord.id}`,
          full_name: ord.name || 'Website Customer',
          name: ord.name || 'Website Customer',
          phone: ord.phone,
          email: ord.email || '',
          city: '',
          location_summary: ord.address || 'Website Order',
          emergency_contact: '',
          apartment_name: '',
          block: '',
          flat_number: '',
          source: 'Website Order',
          status: 'active',
          created_at: ord.created_at,
          vehicles: [],
          orders: [ord],
        });
      }
    }

    let list = Array.from(byPhone.values()).map((c) => ({
      ...c,
      orders_count: c.orders.length,
      vehicle_count: c.vehicles.length,
      location_summary: c.location_summary || c.city || (c.apartment_name ? `${c.apartment_name} • Block ${c.block}, Flat ${c.flat_number}` : 'India'),
    }));

    if (search) {
      const q = String(search).trim().toLowerCase();
      list = list.filter(
        (c) =>
          (c.full_name || '').toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q) ||
          (c.city || '').toLowerCase().includes(q) ||
          (c.location_summary || '').toLowerCase().includes(q) ||
          (c.vehicles || []).some(
            (v) =>
              (v.vehicle_reg_number || '').toLowerCase().includes(q) ||
              (v.sticker_id || '').toLowerCase().includes(q)
          )
      );
    }

    if (statusFilter && statusFilter !== 'all') {
      list = list.filter((c) => (c.status || 'active').toLowerCase() === String(statusFilter).toLowerCase());
    }

    const totalVehicles = list.reduce((acc, c) => acc + (c.vehicles?.length || 0), 0);
    const activeCustomers = list.filter((c) => (c.status || 'active') === 'active').length;
    const taggedCustomers = list.filter((c) => (c.vehicles?.length || 0) > 0).length;
    const untaggedCustomers = list.length - taggedCustomers;
    const cities = new Set(list.map((c) => c.city).filter(Boolean));
    const pagedCustomers = list.slice(offset, offset + lim);

    res.json({
      customers: pagedCustomers,
      total: list.length,
      page: pageNum,
      limit: lim,
      totalPages: Math.max(1, Math.ceil(list.length / lim)),
      stats: {
        totalCustomers: list.length,
        activeCustomers,
        taggedCustomers,
        untaggedCustomers,
        totalLinkedVehicles: totalVehicles,
        citiesCovered: cities.size,
        notifySubscribers: notifyCntRow.rows[0]?.cnt || 0,
      },
    });
  });

  router.patch('/directory/customers/:phone/status', requireAuth, requirePermission('customers.view'), async (req, res) => {
    const cleanPhone = String(req.params.phone || '').replace(/\D/g, '').slice(-10);
    const nextStatus = String(req.body?.status || 'active').toLowerCase() === 'inactive' ? 'inactive' : 'active';
    const updated = await db.query(
      `UPDATE customer_accounts SET status = $1, updated_at = NOW() WHERE phone = $2 RETURNING *`,
      [nextStatus, cleanPhone]
    );
    res.json({ ok: true, success: true, status: nextStatus, account: updated.rows[0] || null });
  });

  return router;
}

import express from 'express';
import { signToken, verifyToken } from '../auth.js';
import { withTransaction } from '../db.js';
import {
  normalizePhone,
  isValidPhone,
  normalizeVehicleReg,
  expandTagAliases,
  isValidTextOnly,
  isValidEmail,
  isValidVehicleReg,
  validateSectorFieldValue,
} from '../utils/helpers.js';
import { sendCustomerOtp, verifyCustomerOtp, sendParkingAlertSMS } from '../services/msg91.js';

export function createOperationsRouter(db) {
  const router = express.Router();

  // ── Onboarding Applications (Zone Rep, Vendor, Dealer) ─────────────────────
  router.get('/onboarding', async (req, res) => {
    const { type, status } = req.query;
    const conds = [];
    const params = [];
    if (type && type !== 'ALL') {
      params.push(String(type));
      conds.push(`type = $${params.length}`);
    }
    if (status && status !== 'ALL') {
      params.push(String(status));
      conds.push(`status = $${params.length}`);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const rows = (await db.query(`SELECT * FROM onboarding_applications ${where} ORDER BY created_at DESC`, params)).rows;
    res.json({
      applications: rows.map((r) => ({
        id: r.id,
        type: r.type,
        applicantName: r.applicant_name,
        email: r.email,
        phone: r.phone,
        city: r.city,
        state: r.state,
        zone: r.zone,
        aadhaar: r.aadhaar,
        pan: r.pan,
        businessName: r.business_name,
        gst: r.gst,
        shopType: r.shop_type,
        experience: r.experience,
        bankAccount: r.bank_account,
        ifsc: r.ifsc,
        documents: r.documents_json || {},
        status: r.status,
        reviewerNotes: r.reviewer_notes,
        submittedAt: r.created_at,
      })),
    });
  });

  router.post('/onboarding', async (req, res) => {
    const b = req.body || {};
    const prefix = b.type === 'dealer' ? 'DL' : b.type === 'vendor' ? 'VN' : 'ZR';
    const id = b.id || `${prefix}-${Date.now().toString().slice(-5)}`;
    const inserted = await db.query(
      `INSERT INTO onboarding_applications (
        id, type, applicant_name, email, phone, city, state, zone,
        aadhaar, pan, business_name, gst, shop_type, experience,
        bank_account, ifsc, documents_json, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,$18)
      RETURNING *`,
      [
        id,
        String(b.type || 'vendor'),
        String(b.applicantName || b.applicant_name || ''),
        String(b.email || ''),
        String(b.phone || ''),
        String(b.city || ''),
        String(b.state || ''),
        String(b.zone || ''),
        String(b.aadhaar || ''),
        String(b.pan || ''),
        String(b.businessName || b.business_name || ''),
        String(b.gst || ''),
        String(b.shopType || b.shop_type || ''),
        String(b.experience || ''),
        String(b.bankAccount || b.bank_account || ''),
        String(b.ifsc || ''),
        JSON.stringify(b.documents || {}),
        String(b.status || 'pending'),
      ]
    );
    const r = inserted.rows[0];
    res.status(201).json({
      ok: true,
      success: true,
      application: {
        id: r.id,
        type: r.type,
        applicantName: r.applicant_name,
        email: r.email,
        phone: r.phone,
        city: r.city,
        state: r.state,
        zone: r.zone,
        businessName: r.business_name,
        shopType: r.shop_type,
        documents: r.documents_json || {},
        status: r.status,
        submittedAt: r.created_at,
      },
    });
  });

  router.patch('/onboarding/:id/status', async (req, res) => {
    const { status, reviewerNotes } = req.body || {};
    const updated = await db.query(
      `UPDATE onboarding_applications
       SET status = COALESCE($1, status),
           reviewer_notes = COALESCE($2, reviewer_notes),
           updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [status || null, reviewerNotes ?? null, req.params.id]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Application not found.' });
    const appRow = updated.rows[0];

    // If approved vendor/dealer with business name, auto-ensure entry in partner_businesses
    if (status === 'approved' && (appRow.type === 'vendor' || appRow.type === 'dealer')) {
      const bizCode = `BIZ-${appRow.id}`;
      await db.query(
        `INSERT INTO partner_businesses (
          business_code, legal_name, display_name, partner_category, channel_type,
          owner_name, owner_phone, owner_email, state, city, zone, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'active')
        ON CONFLICT (business_code) DO NOTHING`,
        [
          bizCode,
          appRow.business_name || appRow.applicant_name,
          appRow.business_name || appRow.applicant_name,
          appRow.shop_type || (appRow.type === 'dealer' ? 'New Car Dealer' : 'Service Centre'),
          appRow.type === 'dealer' ? 'Dealer Partner' : 'Vendor Partner',
          appRow.applicant_name,
          appRow.phone,
          appRow.email,
          appRow.state,
          appRow.city,
          appRow.zone,
        ]
      );
    }

    res.json({ ok: true, success: true, application: appRow });
  });

  // ── Field Staff & Hierarchy ────────────────────────────────────────────────
  router.get('/staff', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM field_staff ORDER BY id DESC`)).rows;
    res.json({ staff: rows });
  });

  router.post('/staff', async (req, res) => {
    const b = req.body || {};
    const employeeId = b.employee_id || `EMP-${Date.now().toString().slice(-5)}`;
    const inserted = await db.query(
      `INSERT INTO field_staff (
        employee_id, name, mobile, email, role_name, reporting_manager_id,
        state, region_district, zone, pincodes, incentive_plan, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [
        employeeId,
        String(b.name || ''),
        String(b.mobile || ''),
        String(b.email || ''),
        String(b.role_name || 'Zone Representative'),
        b.reporting_manager_id ? Number(b.reporting_manager_id) : null,
        String(b.state || ''),
        String(b.region_district || ''),
        String(b.zone || ''),
        String(b.pincodes || ''),
        String(b.incentive_plan || 'CarFrnd 2026 Field Incentive Plan'),
        String(b.status || 'active'),
      ]
    );
    res.status(201).json({ ok: true, success: true, staff: inserted.rows[0] });
  });

  router.put('/staff/:id', async (req, res) => {
    const b = req.body || {};
    const updated = await db.query(
      `UPDATE field_staff
       SET name = COALESCE($1, name),
           mobile = COALESCE($2, mobile),
           email = COALESCE($3, email),
           role_name = COALESCE($4, role_name),
           reporting_manager_id = COALESCE($5, reporting_manager_id),
           state = COALESCE($6, state),
           region_district = COALESCE($7, region_district),
           zone = COALESCE($8, zone),
           pincodes = COALESCE($9, pincodes),
           status = COALESCE($10, status),
           updated_at = NOW()
       WHERE id = $11 RETURNING *`,
      [
        b.name ?? null,
        b.mobile ?? null,
        b.email ?? null,
        b.role_name ?? null,
        b.reporting_manager_id ? Number(b.reporting_manager_id) : null,
        b.state ?? null,
        b.region_district ?? null,
        b.zone ?? null,
        b.pincodes ?? null,
        b.status ?? null,
        Number(req.params.id),
      ]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Staff member not found.' });
    res.json({ ok: true, success: true, staff: updated.rows[0] });
  });

  // ── Leads & CRM Pipeline ───────────────────────────────────────────────────
  router.get('/leads', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM crm_leads ORDER BY id DESC`)).rows;
    res.json({ leads: rows });
  });

  router.post('/leads/check-duplicate', async (req, res) => {
    const { mobile, business_name } = req.body || {};
    const cleanPhone = String(mobile || '').replace(/\D/g, '').slice(-10);
    const matches = (
      await db.query(
        `SELECT * FROM crm_leads WHERE ($1 != '' AND RIGHT(REGEXP_REPLACE(mobile, '\\D', '', 'g'), 10) = $1) OR ($2 != '' AND LOWER(business_name) = LOWER($2))`,
        [cleanPhone, String(business_name || '').trim()]
      )
    ).rows;
    res.json({ isDuplicate: matches.length > 0, matches });
  });

  router.post('/leads', async (req, res) => {
    const b = req.body || {};
    const leadCode = `LEAD-${Date.now().toString().slice(-6)}`;
    let staffName = b.assigned_staff_name || '';
    if (!staffName && b.assigned_staff_id) {
      const s = (await db.query(`SELECT name FROM field_staff WHERE id = $1`, [Number(b.assigned_staff_id)])).rows[0];
      if (s) staffName = s.name;
    }
    const inserted = await db.query(
      `INSERT INTO crm_leads (
        lead_code, business_name, contact_name, mobile, email, category, stage, source,
        assigned_staff_id, assigned_staff_name, state, zone, city, address, estimated_value, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
      [
        leadCode,
        String(b.business_name || ''),
        String(b.contact_name || ''),
        String(b.mobile || ''),
        String(b.email || ''),
        String(b.category || 'Car Wash'),
        String(b.stage || 'New'),
        String(b.source || 'Field Visit'),
        b.assigned_staff_id ? Number(b.assigned_staff_id) : null,
        staffName,
        String(b.state || ''),
        String(b.zone || ''),
        String(b.city || ''),
        String(b.address || ''),
        Number(b.estimated_value || 0),
        String(b.notes || ''),
      ]
    );
    res.status(201).json({ ok: true, success: true, lead: inserted.rows[0] });
  });

  router.put('/leads/:id', async (req, res) => {
    const b = req.body || {};
    const updated = await db.query(
      `UPDATE crm_leads
       SET business_name = COALESCE($1, business_name),
           contact_name = COALESCE($2, contact_name),
           mobile = COALESCE($3, mobile),
           category = COALESCE($4, category),
           stage = COALESCE($5, stage),
           assigned_staff_id = COALESCE($6, assigned_staff_id),
           assigned_staff_name = COALESCE($7, assigned_staff_name),
           state = COALESCE($8, state),
           zone = COALESCE($9, zone),
           city = COALESCE($10, city),
           notes = COALESCE($11, notes),
           updated_at = NOW()
       WHERE id = $12 RETURNING *`,
      [
        b.business_name ?? null,
        b.contact_name ?? null,
        b.mobile ?? null,
        b.category ?? null,
        b.stage ?? b.pipeline_status ?? null,
        b.assigned_staff_id ? Number(b.assigned_staff_id) : null,
        b.assigned_staff_name ?? null,
        b.state ?? null,
        b.zone ?? null,
        b.city ?? null,
        b.notes ?? null,
        Number(req.params.id),
      ]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Lead not found.' });
    res.json({ ok: true, success: true, lead: updated.rows[0] });
  });

  router.get('/leads/:id/activities', async (req, res) => {
    const rows = (
      await db.query(`SELECT * FROM crm_lead_activities WHERE lead_id = $1 ORDER BY id DESC`, [Number(req.params.id)])
    ).rows;
    res.json({ activities: rows });
  });

  router.post('/leads/:id/activities', async (req, res) => {
    const leadId = Number(req.params.id);
    const b = req.body || {};
    const inserted = await db.query(
      `INSERT INTO crm_lead_activities (lead_id, activity_type, notes, outcome, next_followup_at, created_by)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [
        leadId,
        String(b.activity_type || 'Call'),
        String(b.notes || ''),
        String(b.outcome || ''),
        b.next_followup_at || null,
        String(b.created_by || 'Team'),
      ]
    );
    if (b.next_followup_at) {
      const lead = (await db.query(`SELECT business_name, assigned_staff_name FROM crm_leads WHERE id = $1`, [leadId])).rows[0];
      await db.query(
        `INSERT INTO crm_followups (lead_id, title, due_at, assigned_staff_name, status)
         VALUES ($1,$2,$3,$4,'Pending')`,
        [leadId, `Follow up: ${lead?.business_name || 'Lead'}`, b.next_followup_at, lead?.assigned_staff_name || '']
      );
    }
    res.status(201).json({ ok: true, success: true, activity: inserted.rows[0] });
  });

  router.get('/leads/followups/all', async (req, res) => {
    const rows = (
      await db.query(`
        SELECT f.*, l.business_name, l.mobile
        FROM crm_followups f
        JOIN crm_leads l ON l.id = f.lead_id
        ORDER BY f.due_at ASC
      `)
    ).rows;
    res.json({ followups: rows });
  });

  const completeFollowup = async (req, res) => {
    const updated = await db.query(
      `UPDATE crm_followups SET status = 'Completed', completed_at = NOW() WHERE id = $1 RETURNING *`,
      [Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Follow-up not found.' });
    res.json({ ok: true, success: true, followup: updated.rows[0] });
  };
  router.patch('/leads/followups/:id/complete', completeFollowup);
  router.put('/leads/followups/:id/complete', completeFollowup);

  router.post('/leads/:id/convert', async (req, res) => {
    const leadId = Number(req.params.id);
    const lead = (await db.query(`SELECT * FROM crm_leads WHERE id = $1`, [leadId])).rows[0];
    if (!lead) return res.status(404).json({ error: 'Lead not found.' });

    await db.query(`UPDATE crm_leads SET stage = 'Converted / Sale Done', updated_at = NOW() WHERE id = $1`, [leadId]);
    const bizCode = `BIZ-${Date.now().toString().slice(-6)}`;
    const biz = (
      await db.query(
        `INSERT INTO partner_businesses (
          business_code, legal_name, display_name, partner_category, channel_type,
          owner_name, owner_phone, owner_email, state, city, zone, status
        ) VALUES ($1,$2,$3,$4,'Automotive Partner',$5,$6,$7,$8,$9,$10,'active') RETURNING *`,
        [
          bizCode,
          lead.business_name,
          lead.business_name,
          lead.category,
          lead.contact_name,
          lead.mobile,
          lead.email,
          lead.state,
          lead.city,
          lead.zone,
        ]
      )
    ).rows[0];

    const br = (
      await db.query(
        `INSERT INTO partner_branches (
          business_id, branch_name, branch_type, phone, address, city, state, zone, branch_manager, status
        ) VALUES ($1,$2,'Main',$3,$4,$5,$6,$7,$8,'active') RETURNING *`,
        [
          biz.id,
          `${lead.business_name || 'Main'} Branch`,
          lead.mobile,
          lead.address,
          lead.city,
          lead.state,
          lead.zone,
          lead.contact_name,
        ]
      )
    ).rows[0];

    res.json({
      ok: true,
      success: true,
      business: biz,
      branch: { ...br, branch_code: `BR-${bizCode}` },
    });
  });

  // ── Businesses, Branches & Vendor Badges ───────────────────────────────────
  router.patch('/businesses/:id/status', async (req, res) => {
    const status = String(req.body?.status || 'active').toLowerCase();
    const updated = await db.query(
      `UPDATE partner_businesses SET status = $1 WHERE id = $2 RETURNING *`,
      [status, Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Business not found.' });
    res.json({ ok: true, success: true, business: updated.rows[0] });
  });

  router.patch('/branches/:id/status', async (req, res) => {
    const status = String(req.body?.status || 'active').toLowerCase();
    const updated = await db.query(
      `UPDATE partner_branches SET status = $1 WHERE id = $2 RETURNING *`,
      [status, Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Branch not found.' });
    res.json({ ok: true, success: true, branch: updated.rows[0] });
  });
  router.get('/businesses', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM partner_businesses ORDER BY id DESC`)).rows;
    res.json({ businesses: rows });
  });

  router.post('/businesses', async (req, res) => {
    const b = req.body || {};
    const businessCode = `BIZ-${Date.now().toString().slice(-6)}`;
    const inserted = await db.query(
      `INSERT INTO partner_businesses (
        business_code, legal_name, display_name, partner_category, channel_type,
        owner_name, owner_phone, owner_email, state, city, zone, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'active') RETURNING *`,
      [
        businessCode,
        String(b.legal_name || b.display_name || ''),
        String(b.display_name || b.legal_name || ''),
        String(b.partner_category || 'Car Wash'),
        String(b.channel_type || 'Automotive Partner'),
        String(b.owner_name || ''),
        String(b.owner_phone || ''),
        String(b.owner_email || ''),
        String(b.state || ''),
        String(b.city || ''),
        String(b.zone || ''),
      ]
    );
    res.status(201).json({ ok: true, success: true, business: inserted.rows[0] });
  });

  router.get('/branches', async (req, res) => {
    const rows = (
      await db.query(`
        SELECT br.*, b.display_name AS business_name
        FROM partner_branches br
        LEFT JOIN partner_businesses b ON b.id = br.business_id
        ORDER BY br.id DESC
      `)
    ).rows;
    res.json({ branches: rows });
  });

  router.post('/businesses/:id/branches', async (req, res) => {
    const b = req.body || {};
    const bizId = Number(req.params.id || b.business_id);
    const inserted = await db.query(
      `INSERT INTO partner_branches (
        business_id, branch_name, branch_type, phone, address, pincode,
        city, state, zone, branch_manager, wash_bays, dedicated_workers, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'active') RETURNING *`,
      [
        bizId,
        String(b.branch_name || 'Main Branch'),
        String(b.branch_type || 'In-Store'),
        String(b.phone || ''),
        String(b.address || ''),
        String(b.pincode || ''),
        String(b.city || ''),
        String(b.state || ''),
        String(b.zone || ''),
        String(b.branch_manager || ''),
        Number(b.wash_bays || 3),
        Number(b.dedicated_workers || 4),
      ]
    );
    res.status(201).json({ ok: true, success: true, branch: inserted.rows[0] });
  });

  router.get('/vendor-badges', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM vendor_badges ORDER BY id DESC`)).rows;
    res.json({ badges: rows });
  });

  router.post('/vendor-badges', async (req, res) => {
    const b = req.body || {};
    const badgeCode = `BDG-${Date.now().toString().slice(-6)}`;
    let branchName = b.branch_name || '';
    if (!branchName && b.branch_id) {
      const br = (await db.query(`SELECT branch_name FROM partner_branches WHERE id = $1`, [Number(b.branch_id)])).rows[0];
      if (br) branchName = br.branch_name;
    }
    const inserted = await db.query(
      `INSERT INTO vendor_badges (badge_code, business_id, branch_id, branch_name, badge_tier, audit_score, issued_by, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'active') RETURNING *`,
      [
        badgeCode,
        b.business_id ? Number(b.business_id) : null,
        b.branch_id ? Number(b.branch_id) : null,
        branchName,
        String(b.badge_tier || 'CarFrnd Verified Gold'),
        Number(b.audit_score || 95),
        String(b.issued_by || 'Super Admin'),
      ]
    );
    res.status(201).json({ ok: true, success: true, badge: inserted.rows[0] });
  });

  // ── Service Bookings ───────────────────────────────────────────────────────
  router.get('/service-bookings', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM service_bookings ORDER BY id DESC`)).rows;
    res.json({ bookings: rows });
  });

  router.post('/service-bookings', async (req, res) => {
    const b = req.body || {};
    const bookingCode = `BK-${Date.now().toString().slice(-6)}`;
    let branchName = b.branch_name || '';
    if (!branchName && b.branch_id) {
      const br = (await db.query(`SELECT branch_name FROM partner_branches WHERE id = $1`, [Number(b.branch_id)])).rows[0];
      if (br) branchName = br.branch_name;
    }
    const inserted = await db.query(
      `INSERT INTO service_bookings (
        booking_code, branch_id, branch_name, customer_name, customer_phone,
        vehicle_reg_no, vehicle_model, service_name, service_price,
        duration_minutes, scheduled_slot, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'scheduled') RETURNING *`,
      [
        bookingCode,
        b.branch_id ? Number(b.branch_id) : null,
        branchName,
        String(b.customer_name || ''),
        String(b.customer_phone || ''),
        String(b.vehicle_reg_no || '').toUpperCase(),
        String(b.vehicle_model || ''),
        String(b.service_name || 'Express Foam Wash'),
        Number(b.service_price || 399),
        Number(b.duration_minutes || 30),
        String(b.scheduled_slot || ''),
      ]
    );
    res.status(201).json({ ok: true, success: true, booking: inserted.rows[0] });
  });

  const updateBookingStatus = async (req, res) => {
    const b = req.body || {};
    const updated = await db.query(
      `UPDATE service_bookings
       SET status = COALESCE($1, status),
           cancel_reason = COALESCE($2, cancel_reason),
           updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [b.status ?? null, b.cancel_reason ?? null, Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Booking not found.' });
    res.json({ ok: true, success: true, booking: updated.rows[0] });
  };
  router.patch('/service-bookings/:id/status', updateBookingStatus);
  router.put('/service-bookings/:id/status', updateBookingStatus);

  // ── Support & Complaints ───────────────────────────────────────────────────
  router.get('/complaints', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM complaints ORDER BY id DESC`)).rows;
    res.json({
      complaints: rows.map((r) => ({
        id: r.id,
        ticketCode: r.ticket_code,
        date: r.created_at,
        complainant: r.complainant_name,
        complainantPhone: r.complainant_phone,
        against: r.complaint_against,
        againstName: r.against_name,
        againstPhone: r.against_phone,
        againstDetails: r.against_name + (r.against_phone ? ` (${r.against_phone})` : ''),
        reason: r.reason,
        severity: r.severity,
        status: r.status,
        description: r.description,
        resolutionNotes: r.resolution_notes,
      })),
    });
  });

  router.post('/complaints', async (req, res) => {
    const b = req.body || {};
    const ticketCode = `CMP-${Math.floor(1000 + Math.random() * 9000)}`;
    const inserted = await db.query(
      `INSERT INTO complaints (
        ticket_code, complainant_name, complainant_phone, complaint_against,
        against_name, against_phone, reason, severity, status, description
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'Open',$9) RETURNING *`,
      [
        ticketCode,
        String(b.complainantName || b.complainant_name || ''),
        String(b.complainantPhone || b.complainant_phone || ''),
        String(b.complaintAgainst || b.complaint_against || 'Company'),
        String(b.againstName || b.against_name || ''),
        String(b.againstPhone || b.against_phone || ''),
        String(b.reason || ''),
        String(b.severity || 'Normal'),
        String(b.description || ''),
      ]
    );
    const r = inserted.rows[0];
    res.status(201).json({
      ok: true,
      success: true,
      complaint: {
        id: r.id,
        ticketCode: r.ticket_code,
        date: r.created_at,
        complainant: r.complainant_name,
        complainantPhone: r.complainant_phone,
        against: r.complaint_against,
        againstDetails: r.against_name + (r.against_phone ? ` (${r.against_phone})` : ''),
        reason: r.reason,
        severity: r.severity,
        status: r.status,
        description: r.description,
      },
    });
  });

  router.patch('/complaints/:id/status', async (req, res) => {
    const { status, resolutionNotes } = req.body || {};
    const updated = await db.query(
      `UPDATE complaints
       SET status = COALESCE($1, status),
           resolution_notes = COALESCE($2, resolution_notes),
           updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [status ?? null, resolutionNotes ?? null, Number(req.params.id)]
    );
    if (!updated.rows[0]) return res.status(404).json({ error: 'Complaint not found.' });
    res.json({ ok: true, success: true, complaint: updated.rows[0] });
  });

  // ── Bystander Parking Alerts ───────────────────────────────────────────────
  router.get('/alerts', async (req, res) => {
    const rows = (await db.query(`SELECT * FROM bystander_alerts ORDER BY id DESC LIMIT 100`)).rows;
    res.json(rows);
  });

  const createBystanderAlert = async (req, res) => {
    const b = req.body || {};
    const stickerIdInput = String(b.stickerId || b.serialNumber || b.token || '').trim();
    const vehicleNo = String(b.vehicleNo || '').trim();
    const customMessage = String(b.customMessage || '').trim();
    const senderPhone = String(b.senderPhone || '').replace(/\D/g, '').slice(-10);
    let reasonCode = String(b.reasonCode || 'CUSTOM_ALERT').trim();
    let reasonTitle = String(b.reasonTitle || '').trim();

    let resolvedStickerId = stickerIdInput;
    let ownerRow = null;
    if (stickerIdInput) {
      ownerRow = (
        await db.query(
          `SELECT q.sticker_id, q.status, q.vehicle_reg_number,
                  COALESCE(q.towing_alerts_enabled, TRUE) AS towing_alerts_enabled,
                  c.phone AS owner_phone
           FROM qr_stickers q
           LEFT JOIN customers c ON c.id = q.customer_id
           WHERE UPPER(q.sticker_id) = ANY($1::text[])
              OR UPPER(COALESCE(q.serial_number, '')) = ANY($1::text[])
           LIMIT 1`,
          [expandTagAliases(stickerIdInput)]
        )
      ).rows[0] || null;
      if (ownerRow) {
        if (ownerRow.status === 'deactivated') {
          return res.status(403).json({ error: 'This CarFrnd Tag has been deactivated and cannot receive alerts.' });
        }
        if (ownerRow.towing_alerts_enabled === false) {
          return res.status(403).json({
            error: 'Emergency parking & towing alerts are currently disabled by the owner for this CarFrnd Tag.',
            code: 'ALERTS_DISABLED_BY_OWNER',
          });
        }
        resolvedStickerId = ownerRow.sticker_id;
      }
    }

    if (!reasonTitle && reasonCode) {
      const reasonRow = (
        await db.query(`SELECT title FROM parking_reasons WHERE UPPER(code) = UPPER($1) LIMIT 1`, [reasonCode])
      ).rows[0];
      if (reasonRow?.title) reasonTitle = reasonRow.title;
    }
    if (!reasonTitle) reasonTitle = 'Parking Alert';

    const resolvedVehicleNo = vehicleNo || String(ownerRow?.vehicle_reg_number || '').trim();
    const inserted = await db.query(
      `INSERT INTO bystander_alerts (sticker_id, vehicle_no, reason_code, reason_title, custom_message, sender_phone, status)
       VALUES ($1,$2,$3,$4,$5,$6,'Active') RETURNING *`,
      [
        resolvedStickerId,
        resolvedVehicleNo,
        reasonCode,
        reasonTitle,
        customMessage,
        senderPhone,
      ]
    );

    let smsResult = null;
    if (ownerRow?.owner_phone) {
      const smsReason = customMessage ? `${reasonTitle} (${customMessage.slice(0, 60)})` : reasonTitle;
      smsResult = await sendParkingAlertSMS({
        mobile: ownerRow.owner_phone,
        vehicleNo: resolvedVehicleNo,
        reason: smsReason,
      }).catch((err) => {
        console.warn('Alert SMS dispatch skipped:', err.message);
        return { success: false, message: err.message };
      });
    }

    const row = inserted.rows[0];
    res.status(201).json({
      success: true,
      ok: true,
      smsDispatched: Boolean(smsResult?.success),
      smsSimulated: Boolean(smsResult?.simulated),
      smsMessage: smsResult?.message || 'Alert recorded',
      alert: {
        id: row.id,
        sticker_id: row.sticker_id,
        reason_code: row.reason_code,
        reason_title: row.reason_title,
        custom_message: row.custom_message,
        status: row.status,
        created_at: row.created_at,
      },
    });
  };
  router.post('/alerts', createBystanderAlert);
  router.post('/public/alerts', createBystanderAlert);

  router.patch('/alerts/:id/resolve', async (req, res) => {
    const updated = await db.query(
      `UPDATE bystander_alerts SET status = 'Resolved' WHERE id = $1 RETURNING *`,
      [Number(req.params.id)]
    );
    res.json({ success: true, ok: true, alert: updated.rows[0] });
  });

  // ── Customer Portal Auth & Tag Activation (MSG91 DLT Templates: CARFRND_OTP_VERIFY) ──
  const handleSendCustomerOtp = async (req, res) => {
    try {
      const clean = normalizePhone(req.body?.phone || '').slice(-10);
      if (!clean || clean.length < 10 || !isValidPhone(clean)) {
        return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      }
      const existingAcc = (await db.query(`SELECT id FROM customer_accounts WHERE phone = $1`, [clean])).rows[0];
      const existingCust = (await db.query(`SELECT id FROM customers WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1`, [clean])).rows[0];

      const result = await sendCustomerOtp(db, clean, 'CUSTOMER_AUTH');
      res.json({
        ...result,
        isExistingUser: Boolean(existingAcc || existingCust),
      });
    } catch (err) {
      res.status(err.statusCode || 500).json({
        error: err.message || 'Failed to send OTP',
        ...(err.code ? { code: err.code } : {}),
        ...(err.retryAfterSeconds ? { retryAfterSeconds: err.retryAfterSeconds, resendAfterSeconds: err.retryAfterSeconds } : {}),
        ...(err.expiresAt ? { expiresAt: err.expiresAt } : {}),
      });
    }
  };
  router.post('/customer/auth/send-otp', handleSendCustomerOtp);
  router.post('/customer/auth/resend-otp', handleSendCustomerOtp);

  router.post('/customer/auth/verify-otp', async (req, res) => {
    try {
      const clean = normalizePhone(req.body?.phone || '').slice(-10);
      const otp = String(req.body?.otp || '').trim();
      if (!clean || !otp) {
        return res.status(400).json({ error: 'Phone number and OTP are required.' });
      }

      const verifyResult = await verifyCustomerOtp(db, clean, otp, 'CUSTOMER_AUTH');
      if (!verifyResult.success) {
        return res.status(400).json({ error: verifyResult.message || 'Invalid or expired OTP' });
      }

      const acc = (await db.query(`SELECT * FROM customer_accounts WHERE phone = $1`, [clean])).rows[0];
      const legacyCust = (
        await db.query(`SELECT * FROM customers WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1 LIMIT 1`, [clean])
      ).rows[0];

      if (!acc && !legacyCust) {
        const tempToken = signToken({ phone: clean, type: 'customer_temp' }, 900);
        return res.json({
          success: true,
          isNewUser: true,
          phone: clean,
          tempToken,
          message: 'OTP verified! Please complete your profile to continue.',
        });
      }

      const vehicles = (
        await db.query(
          `SELECT q.id, q.sticker_id AS tag_id, q.vehicle_reg_number AS reg_number,
                  TRIM(CONCAT(q.vehicle_make, ' ', q.vehicle_model)) AS make_model,
                  UPPER(q.status) AS tag_status,
                  COALESCE(q.call_forwarding_enabled, TRUE) AS call_forwarding_enabled,
                  COALESCE(q.towing_alerts_enabled, TRUE) AS towing_alerts_enabled
           FROM qr_stickers q
           LEFT JOIN customers c ON c.id = q.customer_id
           WHERE RIGHT(REGEXP_REPLACE(COALESCE(c.phone, ''), '\\D', '', 'g'), 10) = $1
           ORDER BY q.id DESC`,
          [clean]
        )
      ).rows;

      const profile = {
        id: acc?.id || legacyCust?.id,
        phone: clean,
        name: acc?.name || legacyCust?.full_name || 'CarFrnd Member',
        city: acc?.city || '',
        email: acc?.email || '',
        call_forwarding_enabled: acc?.call_forwarding_enabled !== false,
        towing_alerts_enabled: acc?.towing_alerts_enabled !== false,
        vehicles,
      };
      const token = signToken({ customerPhone: clean, customerId: profile.id, type: 'customer' }, 60 * 60 * 24 * 30);
      res.json({
        success: true,
        isNewUser: false,
        customer: profile,
        token,
        message: `Welcome back, ${profile.name}!`,
      });
    } catch (err) {
      res.status(500).json({ error: err.message || 'Failed to verify OTP' });
    }
  });

  router.post('/customer/auth/register-profile', async (req, res) => {
    try {
      const clean = normalizePhone(req.body?.phone || '').slice(-10);
      const name = String(req.body?.name || '').trim();
      const city = String(req.body?.city || '').trim();
      const email = String(req.body?.email || '').trim().toLowerCase();
      if (!clean || !name || !city) {
        return res.status(400).json({ error: 'Phone, name, and city are required.' });
      }
      if (!isValidTextOnly(name)) {
        return res.status(400).json({ error: 'Full Name must contain letters only.' });
      }
      if (!isValidTextOnly(city)) {
        return res.status(400).json({ error: 'Please provide a valid city name (letters only).' });
      }
      if (email && !isValidEmail(email)) {
        return res.status(400).json({ error: 'Please enter a valid email address (check domain ending such as .com).' });
      }
      const inserted = await db.query(
        `INSERT INTO customer_accounts (phone, name, city, email)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name, city = EXCLUDED.city, email = COALESCE(NULLIF(EXCLUDED.email, ''), customer_accounts.email), updated_at = NOW()
         RETURNING *`,
        [clean, name, city, email]
      );
      const acc = inserted.rows[0];
      const token = signToken({ customerPhone: clean, customerId: acc.id, type: 'customer' }, 60 * 60 * 24 * 30);
      res.json({
        success: true,
        customer: {
          id: acc.id,
          phone: acc.phone,
          name: acc.name,
          city: acc.city,
          email: acc.email,
          call_forwarding_enabled: acc.call_forwarding_enabled !== false,
          towing_alerts_enabled: acc.towing_alerts_enabled !== false,
          vehicles: [],
        },
        token,
        message: 'Account created successfully! Welcome to CarFrnd.',
      });
    } catch (err) {
      res.status(500).json({ error: err.message || 'Failed to register customer profile' });
    }
  });

  router.get('/customer/auth/me', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const decoded = verifyToken(token);
    if (!decoded || !decoded.customerPhone) {
      return res.status(401).json({ error: 'Session expired or invalid token' });
    }
    const clean = decoded.customerPhone;
    const acc = (await db.query(`SELECT * FROM customer_accounts WHERE phone = $1`, [clean])).rows[0];
    const legacyCust = (
      await db.query(`SELECT * FROM customers WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1 LIMIT 1`, [clean])
    ).rows[0];
    if (!acc && !legacyCust) {
      return res.status(401).json({ error: 'Account no longer exists or session expired.' });
    }
    const vehicles = (
      await db.query(
        `SELECT q.id, q.sticker_id AS tag_id, q.vehicle_reg_number AS reg_number,
                TRIM(CONCAT(q.vehicle_make, ' ', q.vehicle_model)) AS make_model,
                UPPER(q.status) AS tag_status,
                COALESCE(q.call_forwarding_enabled, TRUE) AS call_forwarding_enabled,
                COALESCE(q.towing_alerts_enabled, TRUE) AS towing_alerts_enabled
         FROM qr_stickers q
         LEFT JOIN customers c ON c.id = q.customer_id
         WHERE RIGHT(REGEXP_REPLACE(COALESCE(c.phone, ''), '\\D', '', 'g'), 10) = $1
         ORDER BY q.id DESC`,
        [clean]
      )
    ).rows;
    const orders = (
      await db.query(
        `SELECT * FROM customer_orders
         WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1
            OR RIGHT(REGEXP_REPLACE(COALESCE(account_phone, ''), '\\D', '', 'g'), 10) = $1
         ORDER BY id DESC`,
        [clean]
      )
    ).rows.map((r) => ({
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
      totalPrice: Number(r.total_price),
      address: r.address,
      trackingNumber: r.tracking_number,
      primarySerial: r.primary_serial || '',
      serialNumber: r.primary_serial || '',
      serialNumbers: Array.isArray(r.serial_numbers_json) ? r.serial_numbers_json : [],
      sectorCode: r.sector_code || 'WEB',
      sectorName: r.sector_name || 'Website Orders',
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at || r.created_at,
    }));
    res.json({
      success: true,
      customer: {
        id: acc?.id || legacyCust?.id,
        phone: clean,
        name: acc?.name || legacyCust?.full_name || 'CarFrnd Member',
        city: acc?.city || '',
        email: acc?.email || '',
        call_forwarding_enabled: acc?.call_forwarding_enabled !== false,
        towing_alerts_enabled: acc?.towing_alerts_enabled !== false,
        vehicles,
        orders,
      },
    });
  });

  router.patch('/customer/auth/preferences', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const decoded = verifyToken(token);
    if (!decoded || !decoded.customerPhone) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const clean = decoded.customerPhone;
    const callFwd = req.body?.call_forwarding_enabled !== undefined ? Boolean(req.body.call_forwarding_enabled) : true;
    const towingAlerts = req.body?.towing_alerts_enabled !== undefined ? Boolean(req.body.towing_alerts_enabled) : true;

    const legacyCust = (
      await db.query(`SELECT full_name FROM customers WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1 LIMIT 1`, [clean])
    ).rows[0];

    const saved = await db.query(
      `INSERT INTO customer_accounts (phone, name, call_forwarding_enabled, towing_alerts_enabled)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (phone) DO UPDATE SET
         call_forwarding_enabled = EXCLUDED.call_forwarding_enabled,
         towing_alerts_enabled = EXCLUDED.towing_alerts_enabled,
         updated_at = NOW()
       RETURNING call_forwarding_enabled, towing_alerts_enabled`,
      [clean, legacyCust?.full_name || 'CarFrnd Member', callFwd, towingAlerts]
    );
    res.json({
      success: true,
      call_forwarding_enabled: saved.rows[0].call_forwarding_enabled !== false,
      towing_alerts_enabled: saved.rows[0].towing_alerts_enabled !== false,
    });
  });

  router.patch('/customer/tags/:stickerId/preferences', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const decoded = verifyToken(token);
    if (!decoded || !decoded.customerPhone) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const cleanPhone = normalizePhone(decoded.customerPhone).slice(-10);
    const stickerIdParam = String(req.params.stickerId || '').trim();
    const aliases = expandTagAliases(stickerIdParam);
    if (!aliases.length) {
      return res.status(400).json({ error: 'Sticker ID is required.' });
    }

    const ownedRow = (
      await db.query(
        `SELECT q.id, q.sticker_id,
                COALESCE(q.call_forwarding_enabled, TRUE) AS call_forwarding_enabled,
                COALESCE(q.towing_alerts_enabled, TRUE) AS towing_alerts_enabled
         FROM qr_stickers q
         JOIN customers c ON c.id = q.customer_id
         WHERE (UPPER(q.sticker_id) = ANY($1::text[]) OR UPPER(COALESCE(q.serial_number, '')) = ANY($1::text[]))
           AND RIGHT(REGEXP_REPLACE(COALESCE(c.phone, ''), '\\D', '', 'g'), 10) = $2
         LIMIT 1`,
        [aliases, cleanPhone]
      )
    ).rows[0];

    if (!ownedRow) {
      return res.status(404).json({ error: 'QR sticker not found on your account.' });
    }

    const nextCallFwd =
      req.body?.call_forwarding_enabled !== undefined
        ? Boolean(req.body.call_forwarding_enabled)
        : ownedRow.call_forwarding_enabled !== false;
    const nextTowingAlerts =
      req.body?.towing_alerts_enabled !== undefined
        ? Boolean(req.body.towing_alerts_enabled)
        : ownedRow.towing_alerts_enabled !== false;

    const updated = await db.query(
      `UPDATE qr_stickers
       SET call_forwarding_enabled = $1,
           towing_alerts_enabled = $2,
           updated_at = NOW()
       WHERE id = $3
       RETURNING sticker_id AS tag_id, call_forwarding_enabled, towing_alerts_enabled`,
      [nextCallFwd, nextTowingAlerts, ownedRow.id]
    );

    res.json({
      success: true,
      ok: true,
      tag_id: updated.rows[0].tag_id,
      call_forwarding_enabled: updated.rows[0].call_forwarding_enabled !== false,
      towing_alerts_enabled: updated.rows[0].towing_alerts_enabled !== false,
    });
  });

  router.delete('/customer/auth/delete-account', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const decoded = verifyToken(token);
    const clean = decoded?.customerPhone ? normalizePhone(decoded.customerPhone).slice(-10) : '';
    if (!clean) {
      return res.status(401).json({ error: 'Authentication required to delete account.' });
    }

    await withTransaction(db, async (client) => {
      // 1. Deactivate all QR stickers owned by this customer's legacy profiles so they cannot stay linked or be re-claimed without admin action
      const custRows = (
        await client.query(
          `SELECT id FROM customers WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1`,
          [clean]
        )
      ).rows;
      const custIds = custRows.map((c) => c.id);
      if (custIds.length > 0) {
        await client.query(
          `UPDATE qr_stickers
           SET status = 'deactivated',
               customer_id = NULL,
               block = '',
               flat_number = '',
               vehicle_reg_number = '',
               vehicle_make = '',
               vehicle_model = '',
               deactivated_at = NOW()
           WHERE customer_id = ANY($1::int[])`,
          [custIds]
        );
        await client.query(
          `UPDATE customers
           SET full_name = 'Deleted User',
               phone = CONCAT('DEL-', id),
               emergency_contact = '',
               block = '',
               flat_number = '',
               updated_at = NOW()
           WHERE id = ANY($1::int[])`,
          [custIds]
        );
      }

      // 2. Anonymise PII on website orders while retaining payment ledger for compliance
      await client.query(
        `UPDATE customer_orders
         SET name = 'Deleted Account',
             phone = CONCAT('DEL-', id),
             account_phone = '',
             email = '',
             address = ''
         WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1
            OR RIGHT(REGEXP_REPLACE(COALESCE(account_phone, ''), '\\D', '', 'g'), 10) = $1`,
        [clean]
      );

      // 3. Remove OTP history & primary customer account record so same mobile can register cleanly later
      await client.query(
        `DELETE FROM otp_verifications WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1`,
        [clean]
      );
      await client.query(`DELETE FROM otp_sms_logs WHERE phone = $1`, [clean]);
      await client.query(`DELETE FROM customer_accounts WHERE phone = $1`, [clean]);
    });

    res.json({ success: true, ok: true, message: 'Customer account deleted and associated data cleared.' });
  });

  router.get('/customer/orders/my', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const decoded = verifyToken(token);
    if (!decoded || !decoded.customerPhone) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const clean = String(decoded.customerPhone).replace(/\D/g, '').slice(-10);
    const active = await db.query(
      `SELECT 1 FROM customer_accounts WHERE phone = $1
       UNION ALL
       SELECT 1 FROM customers WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1
       LIMIT 1`,
      [clean]
    );
    if (!active.rows[0]) {
      return res.status(401).json({ error: 'Account no longer exists or session expired.' });
    }
    const rows = (
      await db.query(
        `SELECT * FROM customer_orders
         WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1
            OR RIGHT(REGEXP_REPLACE(COALESCE(account_phone, ''), '\\D', '', 'g'), 10) = $1
         ORDER BY id DESC`,
        [clean]
      )
    ).rows;
    res.json({
      success: true,
      orders: rows.map((r) => ({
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
        sectorCode: r.sector_code || 'WEB',
        sectorName: r.sector_name || 'Website Orders',
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at || r.created_at,
      })),
    });
  });

  router.post('/customer/qr/activate', async (req, res) => {
    const b = req.body || {};
    const stickerId = String(b.tagId || b.stickerId || '').trim();
    const cleanPhone = normalizePhone(b.ownerPhone || '').slice(-10);
    const cleanReg = normalizeVehicleReg(b.vehicleNo || '');
    if (!stickerId || !cleanPhone || !cleanReg) {
      return res.status(400).json({ error: 'Tag ID, Owner Phone, and Vehicle Number are required.' });
    }
    if (!/^\d{10}$/.test(cleanPhone) || !isValidPhone(cleanPhone)) {
      return res.status(400).json({ error: 'Owner Phone must be a valid 10-digit mobile number.' });
    }
    if (!isValidVehicleReg(cleanReg)) {
      return res.status(400).json({ error: 'Please enter a valid alphanumeric Vehicle Registration Number (e.g. MH01AB1234).' });
    }

    const ownerName = String(b.ownerName || b.name || '').trim();
    if (ownerName && !isValidTextOnly(ownerName)) {
      return res.status(400).json({ error: 'Owner Full Name must contain letters only (no numbers or symbols).' });
    }

    const ownerEmail = String(b.email || '').trim().toLowerCase();
    if (ownerEmail && !isValidEmail(ownerEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const rawVehicleMake = String(b.vehicleMake || b.vehicle_make || '').trim();
    if (rawVehicleMake && !isValidTextOnly(rawVehicleMake)) {
      return res.status(400).json({ error: 'Vehicle Make / Brand must contain letters only (no numbers).' });
    }

    const rawEmergencyPhone = b.emergencyPhone ? normalizePhone(b.emergencyPhone).slice(-10) : '';
    if (b.emergencyPhone && (!/^\d{10}$/.test(rawEmergencyPhone) || !isValidPhone(rawEmergencyPhone))) {
      return res.status(400).json({ error: 'Secondary Emergency Contact must be a valid 10-digit mobile number.' });
    }

    const sticker = (
      await db.query(
        `SELECT q.*, s.fields_json AS sector_fields_json
         FROM qr_stickers q
         LEFT JOIN sectors s ON s.id = q.sector_id
         WHERE UPPER(q.sticker_id) = ANY($1::text[])
            OR UPPER(COALESCE(q.serial_number, '')) = ANY($1::text[])
         LIMIT 1`,
        [expandTagAliases(stickerId)]
      )
    ).rows[0];
    if (!sticker) {
      return res.status(404).json({ error: `QR Sticker #${stickerId} was not found. Please check your Tag ID and try again.` });
    }
    const canonicalStickerId = sticker.sticker_id;
    if (sticker.status === 'deactivated') {
      return res.status(403).json({ error: 'This QR sticker has been deactivated / blocked.' });
    }
    if (sticker.status === 'active') {
      return res.status(409).json({
        error: `Tag #${stickerId} is already Active / Linked to a vehicle and cannot be re-activated. Contact support if ownership transfer is needed.`,
      });
    }

    const rawSectorData = b.sectorData && typeof b.sectorData === 'object' ? b.sectorData : (b.sector_data && typeof b.sector_data === 'object' ? b.sector_data : {});
    const sectorData = { ...rawSectorData };
    const aptCountRes = await db.query(`SELECT COUNT(*)::int AS cnt FROM apartments WHERE is_active = TRUE`);
    const hasApartments = Number(aptCountRes.rows[0]?.cnt || 0) > 0;
    const sectorFields = Array.isArray(sticker.sector_fields_json) ? sticker.sector_fields_json : [];
    for (const f of sectorFields) {
      let fieldVal = sectorData[f.key];
      if (f.type === 'apartment_picker' && !hasApartments && !String(fieldVal ?? '').trim() && String(sectorData.apartment_name ?? '').trim()) {
        fieldVal = sectorData.apartment_name;
      }
      const check = validateSectorFieldValue(f, fieldVal, { hasApartments });
      if (!check.valid) {
        return res.status(400).json({ error: check.error });
      }
      if (check.value !== '' && !(f.type === 'apartment_picker' && !hasApartments)) {
        sectorData[f.key] = check.value;
      }
    }

    const ownerCity = String(b.city || sectorData.city_area || sectorData.branch_city || sectorData.resident_city || '').trim();

    if (ownerName || ownerEmail || ownerCity) {
      await db.query(
        `INSERT INTO customer_accounts (phone, name, email, city)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (phone) DO UPDATE SET
           name = COALESCE(NULLIF(EXCLUDED.name, ''), customer_accounts.name),
           email = COALESCE(NULLIF(EXCLUDED.email, ''), customer_accounts.email),
           city = COALESCE(NULLIF(EXCLUDED.city, ''), customer_accounts.city),
           updated_at = NOW()`,
        [cleanPhone, ownerName, ownerEmail, ownerCity]
      );
    }

    const aptIdFromSector = sectorData.apartment_id && /^\d+$/.test(String(sectorData.apartment_id)) ? Number(sectorData.apartment_id) : null;
    let apt = aptIdFromSector
      ? (await db.query(`SELECT id FROM apartments WHERE id = $1`, [aptIdFromSector])).rows[0]
      : (await db.query(`SELECT id FROM apartments WHERE is_active = TRUE ORDER BY id ASC LIMIT 1`)).rows[0];
    if (!apt) {
      const typedAptName = String(sectorData.apartment_name || sectorData.store_name || sectorData.bunk_name || '').trim();
      const aptNameToUse = typedAptName || 'Direct Online / Self-Registered';
      const existingByName = (await db.query(`SELECT id FROM apartments WHERE LOWER(name) = LOWER($1) LIMIT 1`, [aptNameToUse])).rows[0];
      if (existingByName) {
        apt = existingByName;
      } else {
        const autoCode = `AUTO-${Date.now().toString(36).toUpperCase()}`;
        const insApt = await db.query(
          `INSERT INTO apartments (name, code, city, address) VALUES ($1, $2, $3, $4) RETURNING id`,
          [aptNameToUse, autoCode, ownerCity || 'India', typedAptName ? 'Customer Registered' : 'Online Activation']
        );
        apt = insApt.rows[0];
      }
    }
    const resolvedAptId = apt.id;
    const resolvedBlock = String(sectorData.block || 'Online').trim();
    const resolvedFlat = String(sectorData.flat_number || 'Self-Activated').trim();

    const acc = (await db.query(`SELECT * FROM customer_accounts WHERE phone = $1`, [cleanPhone])).rows[0];
    let cust = (await db.query(`SELECT * FROM customers WHERE RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) = $1 LIMIT 1`, [cleanPhone])).rows[0];

    if (sticker.status === 'active' && sticker.customer_id && cust && sticker.customer_id !== cust.id) {
      return res.status(409).json({ error: 'This QR sticker is already active under another owner.' });
    }

    const resolvedEmergency = normalizePhone(b.emergencyPhone || sectorData.emergency_contact || cleanPhone).slice(-10);
    const resolvedVehicleMake = String(b.vehicleMake || b.vehicle_make || sectorData.vehicle_make || b.vehicleType || 'Car').trim();
    const resolvedVehicleModel = String(b.makeModel || b.vehicleModel || b.vehicle_model || '').trim();

    const resolvedName = ownerName || acc?.name || 'CarFrnd Member';
    if (!cust) {
      const ins = await db.query(
        `INSERT INTO customers (full_name, phone, emergency_contact, apartment_id, block, flat_number)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [resolvedName, cleanPhone, resolvedEmergency, resolvedAptId, resolvedBlock, resolvedFlat]
      );
      cust = ins.rows[0];
    } else {
      await db.query(
        `UPDATE customers
         SET full_name = $1,
             emergency_contact = COALESCE(NULLIF($2, ''), emergency_contact),
             apartment_id = COALESCE($3, apartment_id),
             block = CASE WHEN $4 != 'Online' THEN $4 ELSE block END,
             flat_number = CASE WHEN $5 != 'Self-Activated' THEN $5 ELSE flat_number END,
             updated_at = NOW()
         WHERE id = $6`,
        [resolvedName, resolvedEmergency, aptIdFromSector || resolvedAptId || null, resolvedBlock, resolvedFlat, cust.id]
      );
    }

    const initialCallFwd = b.call_forwarding_enabled !== undefined ? Boolean(b.call_forwarding_enabled) : true;
    const initialTowingAlerts = b.towing_alerts_enabled !== undefined ? Boolean(b.towing_alerts_enabled) : true;

    await db.query(
      `UPDATE qr_stickers
       SET status = 'active',
           customer_id = $1,
           apartment_id = COALESCE($2, apartment_id),
           block = $3,
           flat_number = $4,
           sector_data_json = $5::jsonb,
           vehicle_reg_number = $6,
           vehicle_make = $7,
           vehicle_model = $8,
           call_forwarding_enabled = $9,
           towing_alerts_enabled = $10,
           activated_at = COALESCE(activated_at, NOW()),
           updated_at = NOW()
       WHERE sticker_id = $11`,
      [
        cust.id,
        resolvedAptId || null,
        resolvedBlock,
        resolvedFlat,
        JSON.stringify(sectorData),
        cleanReg,
        resolvedVehicleMake,
        resolvedVehicleModel,
        initialCallFwd,
        initialTowingAlerts,
        canonicalStickerId,
      ]
    );

    res.json({
      success: true,
      ok: true,
      tag: { serialNumber: canonicalStickerId, secureToken: canonicalStickerId, status: 'active', sector_data: sectorData },
    });
  });

  return router;
}

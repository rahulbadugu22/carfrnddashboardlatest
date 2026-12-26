import pg from 'pg';
import { hashPassword } from './auth.js';

const { Pool, Client } = pg;

export const PERMISSION_CATALOG = [
  { key: 'dashboard.super_admin', label: 'Super Admin Dashboard', category: 'Dashboards', description: 'Access full platform Super Admin overview & management workspace' },
  { key: 'dashboard.apartment_manager', label: 'Apartment Manager Dashboard', category: 'Dashboards', description: 'Access apartment-scoped management dashboard' },
  { key: 'dashboard.security', label: 'Security Personnel Portal', category: 'Dashboards', description: 'Access security QR scanner, vehicle search, and SOS trigger workspace' },

  { key: 'apartments.view', label: 'View Apartments', category: 'Apartments', description: 'View apartment details and blocks' },
  { key: 'apartments.manage', label: 'Create & Manage Apartments', category: 'Apartments', description: 'Create, update, and configure apartments' },

  { key: 'qr.view', label: 'View QR Stickers', category: 'QR Management', description: 'View QR sticker IDs and vehicle mappings' },
  { key: 'qr.generate', label: 'Generate QR Stickers', category: 'QR Management', description: 'Generate new unique QR sticker IDs' },
  { key: 'qr.activate_deactivate', label: 'Activate / Deactivate QR', category: 'QR Management', description: 'Activate or deactivate QR stickers (Super Admin control)' },
  { key: 'qr.reassign', label: 'Reassign QR Stickers', category: 'QR Management', description: 'Reassign QR stickers to another customer or vehicle' },

  { key: 'customers.view', label: 'View Customers', category: 'Customers & Vehicles', description: 'View registered customer profiles' },
  { key: 'vehicles.view', label: 'View Vehicles', category: 'Customers & Vehicles', description: 'View registered vehicle details' },

  { key: 'security.scan_qr', label: 'Scan QR Codes', category: 'Security Operations', description: 'Scan vehicle QR stickers in security portal' },
  { key: 'security.search_vehicle', label: 'Search Vehicle Number', category: 'Security Operations', description: 'Search registered vehicles manually by registration number' },
  { key: 'calls.initiate', label: 'Initiate Exotel Calls', category: 'Security Operations', description: 'Place Exotel calls to customer or emergency contact' },
  { key: 'calls.view_logs', label: 'View Call Logs', category: 'Security Operations', description: 'View Exotel call log history' },

  { key: 'sos.view', label: 'View SOS Alerts', category: 'Emergency SOS', description: 'View SOS alerts and status history' },
  { key: 'sos.create', label: 'Trigger SOS Alerts', category: 'Emergency SOS', description: 'Create Medical, Fire, or Police SOS alerts' },
  { key: 'sos.manage_status', label: 'Update SOS Status', category: 'Emergency SOS', description: 'Acknowledge or resolve SOS alerts' },

  { key: 'users.view', label: 'View Users & Security Staff', category: 'User & Access Control', description: 'View platform user accounts and assigned staff' },
  { key: 'users.manage', label: 'Manage Users & Permissions', category: 'User & Access Control', description: 'Create users, assign apartments/dashboards, and override permissions' },
  { key: 'users.change_password', label: 'Change User Passwords', category: 'User & Access Control', description: 'Reset or change passwords for any user account' },
  { key: 'roles.manage', label: 'Manage Roles & Permission Matrix', category: 'User & Access Control', description: 'Create custom roles and edit role permission templates' },
  { key: 'audit.view', label: 'View Audit Logs', category: 'User & Access Control', description: 'View security, QR, and access control audit logs' },

  { key: 'orders.view', label: 'View Sticker Orders & Print Tracking', category: 'Orders & Fulfillment', description: 'View website Razorpay orders, dealer/vendor sticker orders, and print jobs' },
  { key: 'orders.manage', label: 'Manage Orders & Print Jobs', category: 'Orders & Fulfillment', description: 'Create sticker orders, assign print shops, and update fulfillment status' },
  { key: 'batches.view', label: 'View Tag Batch History', category: 'QR Management', description: 'View generated QR batch history and re-download PDF/CSV packs' },
  { key: 'onboarding.view', label: 'View Onboarding Applications', category: 'Onboarding & Territory', description: 'View Zone Rep, Vendor, and Dealer onboarding applications' },
  { key: 'onboarding.manage', label: 'Manage Onboarding Applications', category: 'Onboarding & Territory', description: 'Submit, approve, or reject partner onboarding applications' },
  { key: 'crm.leads', label: 'Lead Pipeline CRM', category: 'Sales & Field CRM', description: 'Manage sales leads, pipeline stages, activities, and follow-ups' },
  { key: 'crm.staff', label: 'Staff & Hierarchy', category: 'Sales & Field CRM', description: 'Manage field staff hierarchy and territory transfers' },
  { key: 'finance.commissions', label: 'Commissions & Payouts', category: 'Finance & Incentives', description: 'Manage dealer/vendor commission rules and payout vouchers' },
  { key: 'finance.incentives', label: 'Incentives & Cash Collections', category: 'Finance & Incentives', description: 'Approve field incentives and verify cash collections' },
  { key: 'businesses.manage', label: 'Businesses, Branches & Badges', category: 'Partner Network', description: 'Manage partner businesses, workshop branches, and verified badges' },
  { key: 'bookings.manage', label: 'Service Bookings & Workshops', category: 'Service Operations', description: 'Manage customer service bookings and bay assignments' },
  { key: 'analytics.view', label: 'Revenue & Scan Analytics', category: 'Governance & Settings', description: 'View revenue, margin, and QR scan analytics' },
  { key: 'complaints.manage', label: 'Support & Complaints', category: 'Governance & Settings', description: 'Manage support tickets and complaints' },
  { key: 'settings.manage', label: 'Platform Pricing & Reasons Settings', category: 'Governance & Settings', description: 'Manage dynamic pricing, parking alert reasons, and gateway settings' },
];

export const ROLE_TEMPLATES = [
  {
    key: 'super_admin',
    name: 'Super Admin',
    description: 'Full platform-wide access across all apartments, QR lifecycle, SOS alerts, and RBAC user management.',
    is_system: true,
    scope_type: 'global',
    permissions: PERMISSION_CATALOG.map((p) => p.key),
  },
  {
    key: 'apartment_manager',
    name: 'Apartment Manager',
    description: 'Assigned apartment access: view customers, vehicles, QR mappings, security staff, and apartment SOS alerts.',
    is_system: true,
    scope_type: 'apartment',
    permissions: [
      'dashboard.apartment_manager',
      'apartments.view',
      'qr.view',
      'customers.view',
      'vehicles.view',
      'users.view',
      'sos.view',
      'sos.manage_status',
      'calls.view_logs',
    ],
  },
  {
    key: 'security',
    name: 'Security Personnel',
    description: 'Assigned apartment access: scan QR stickers, search vehicle numbers, call owners/emergency contacts via Exotel, and trigger SOS alerts.',
    is_system: true,
    scope_type: 'apartment',
    permissions: [
      'dashboard.security',
      'apartments.view',
      'security.scan_qr',
      'security.search_vehicle',
      'calls.initiate',
      'sos.view',
      'sos.create',
      'sos.manage_status',
    ],
  },
];

export function getDbConfig(overrides = {}) {
  const rawConnStr = overrides.connectionString ?? (!overrides.database ? process.env.DATABASE_URL : '');
  const connectionString = rawConnStr
    ? String(rawConnStr).replace(/([?&])sslmode=[^&]*(&|$)/i, (_, p1, p2) => (p1 === '?' && p2 ? '?' : p2 ? p1 : ''))
    : '';
  const isSupabaseOrCloud =
    /supabase\.(co|com)/i.test(connectionString) ||
    /supabase\.(co|com)/i.test(String(overrides.host || process.env.DB_HOST || '')) ||
    Boolean(process.env.VERCEL);

  const ssl =
    process.env.DB_SSL === 'false'
      ? false
      : process.env.DB_SSL === 'true' || isSupabaseOrCloud || /sslmode=require/i.test(String(rawConnStr || ''))
        ? { rejectUnauthorized: false }
        : undefined;

  const base = {
    max: Number(overrides.max || process.env.DB_POOL_MAX || (process.env.VERCEL ? 5 : 30)),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
    ...(ssl !== undefined ? { ssl } : {}),
  };

  if (connectionString) {
    return {
      ...base,
      connectionString,
      database: overrides.database || process.env.DB_NAME || 'postgres',
    };
  }

  return {
    ...base,
    user: overrides.user || process.env.DB_USER || 'postgres',
    password: overrides.password ?? process.env.DB_PASSWORD ?? 'Rahul@123',
    host: overrides.host || process.env.DB_HOST || 'localhost',
    port: Number(overrides.port || process.env.DB_PORT || 5432),
    database: overrides.database || process.env.DB_NAME || 'carfrndwebsite_db',
  };
}

export async function ensureDatabaseExists(config) {
  if (config.connectionString || config.database === 'postgres' || process.env.SKIP_CREATE_DB === 'true') {
    return;
  }

  const safeDbName = String(config.database).replace(/[^a-zA-Z0-9_]/g, '');
  if (!safeDbName) {
    throw new Error('Invalid PostgreSQL database name.');
  }

  const adminClient = new Client({
    user: config.user,
    password: config.password,
    host: config.host,
    port: config.port,
    database: 'postgres',
    ...(config.ssl ? { ssl: config.ssl } : {}),
  });

  await adminClient.connect();
  try {
    const existsRes = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [safeDbName]
    );
    if (existsRes.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE "${safeDbName}"`);
    }
  } finally {
    await adminClient.end();
  }
}

export async function withTransaction(pool, fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function initDatabase(options = {}) {
  const config = getDbConfig(options);
  await ensureDatabaseExists(config);

  const pool = new Pool(config);

  if (!options.forceMigrate && process.env.FORCE_DB_MIGRATE !== 'true') {
    try {
      const ready = await pool.query(`
        SELECT
          to_regclass('public.users') IS NOT NULL
          AND to_regclass('public.qr_batches') IS NOT NULL
          AND to_regclass('public.otp_sms_logs') IS NOT NULL
          AND EXISTS (SELECT 1 FROM users LIMIT 1)
          AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'customer_accounts' AND column_name = 'towing_alerts_enabled'
          )
          AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'customer_orders' AND column_name = 'account_phone'
          )
          AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'emergency_stations_json'
          )
          AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'qr_stickers' AND column_name = 'call_forwarding_enabled'
          ) AS is_ready
      `);
      if (ready.rows[0]?.is_ready) {
        return pool;
      }
    } catch {
      // Fall through to full DDL & seed initialization
    }
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS apartments (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      city TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      blocks_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS roles (
      id SERIAL PRIMARY KEY,
      key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      is_system BOOLEAN NOT NULL DEFAULT FALSE,
      scope_type TEXT NOT NULL DEFAULT 'apartment',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS permissions (
      key TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS role_permissions (
      role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
      permission_key TEXT NOT NULL REFERENCES permissions(key) ON DELETE CASCADE,
      PRIMARY KEY (role_id, permission_key)
    );

    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT UNIQUE,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      emergency_stations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      password_hash TEXT NOT NULL,
      role_id INTEGER NOT NULL REFERENCES roles(id),
      apartment_id INTEGER REFERENCES apartments(id) ON DELETE SET NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      last_login_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS user_permission_overrides (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      permission_key TEXT NOT NULL REFERENCES permissions(key) ON DELETE CASCADE,
      effect TEXT NOT NULL CHECK (effect IN ('allow', 'deny')),
      PRIMARY KEY (user_id, permission_key)
    );

    CREATE TABLE IF NOT EXISTS customers (
      id SERIAL PRIMARY KEY,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      emergency_contact TEXT NOT NULL,
      apartment_id INTEGER NOT NULL REFERENCES apartments(id),
      block TEXT NOT NULL,
      flat_number TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS sectors (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      accent_color TEXT NOT NULL DEFAULT '#FF2B85',
      default_tagline TEXT NOT NULL DEFAULT 'Smart Safety Tag',
      fields_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE sectors ADD COLUMN IF NOT EXISTS fields_json JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE sectors ADD COLUMN IF NOT EXISTS sticker_price NUMERIC(10,2) NOT NULL DEFAULT 450;
    ALTER TABLE sectors ADD COLUMN IF NOT EXISTS mrp NUMERIC(10,2) NOT NULL DEFAULT 549;
    ALTER TABLE sectors ADD COLUMN IF NOT EXISTS b2b_price NUMERIC(10,2) NOT NULL DEFAULT 25;
    ALTER TABLE sectors ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5,2) NOT NULL DEFAULT 0;
    ALTER TABLE sectors ADD COLUMN IF NOT EXISTS gst_enabled BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE sectors ADD COLUMN IF NOT EXISTS gst_inclusive BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE sectors ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0;
    ALTER TABLE sectors ADD COLUMN IF NOT EXISTS bulk_discount_qty INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE sectors ADD COLUMN IF NOT EXISTS bulk_discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0;

    CREATE TABLE IF NOT EXISTS qr_stickers (
      id SERIAL PRIMARY KEY,
      sticker_id TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'pending_registration' CHECK (status IN ('pending_registration', 'active', 'deactivated')),
      sector_id INTEGER REFERENCES sectors(id) ON DELETE SET NULL,
      sector_name TEXT NOT NULL DEFAULT '',
      sector_code TEXT NOT NULL DEFAULT '',
      serial_number TEXT NOT NULL DEFAULT '',
      location_name TEXT NOT NULL DEFAULT '',
      design_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      apartment_id INTEGER REFERENCES apartments(id) ON DELETE SET NULL,
      block TEXT NOT NULL DEFAULT '',
      flat_number TEXT NOT NULL DEFAULT '',
      vehicle_reg_number TEXT NOT NULL DEFAULT '',
      vehicle_make TEXT NOT NULL DEFAULT '',
      vehicle_model TEXT NOT NULL DEFAULT '',
      call_forwarding_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      towing_alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      activated_at TIMESTAMPTZ,
      deactivated_at TIMESTAMPTZ,
      deactivated_by INTEGER REFERENCES users(id),
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE qr_stickers ADD COLUMN IF NOT EXISTS sector_id INTEGER REFERENCES sectors(id) ON DELETE SET NULL;
    ALTER TABLE qr_stickers ADD COLUMN IF NOT EXISTS sector_name TEXT NOT NULL DEFAULT '';
    ALTER TABLE qr_stickers ADD COLUMN IF NOT EXISTS sector_code TEXT NOT NULL DEFAULT '';
    ALTER TABLE qr_stickers ADD COLUMN IF NOT EXISTS serial_number TEXT NOT NULL DEFAULT '';
    ALTER TABLE qr_stickers ADD COLUMN IF NOT EXISTS location_name TEXT NOT NULL DEFAULT '';
    ALTER TABLE qr_stickers ADD COLUMN IF NOT EXISTS design_json JSONB NOT NULL DEFAULT '{}'::jsonb;
    ALTER TABLE qr_stickers ADD COLUMN IF NOT EXISTS sector_data_json JSONB NOT NULL DEFAULT '{}'::jsonb;
    ALTER TABLE qr_stickers ADD COLUMN IF NOT EXISTS call_forwarding_enabled BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE qr_stickers ADD COLUMN IF NOT EXISTS towing_alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE;

    CREATE INDEX IF NOT EXISTS idx_qr_vehicle_reg ON qr_stickers(vehicle_reg_number);
    CREATE INDEX IF NOT EXISTS idx_qr_apartment ON qr_stickers(apartment_id);
    CREATE INDEX IF NOT EXISTS idx_qr_customer ON qr_stickers(customer_id);

    CREATE TABLE IF NOT EXISTS otp_verifications (
      id SERIAL PRIMARY KEY,
      sticker_id TEXT NOT NULL,
      phone TEXT NOT NULL,
      otp_code TEXT NOT NULL,
      payload_json JSONB NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      verified_at TIMESTAMPTZ,
      attempts INTEGER NOT NULL DEFAULT 0,
      resend_count INTEGER NOT NULL DEFAULT 0,
      last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE otp_verifications ADD COLUMN IF NOT EXISTS resend_count INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE otp_verifications ADD COLUMN IF NOT EXISTS last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

    CREATE TABLE IF NOT EXISTS otp_sms_logs (
      id SERIAL PRIMARY KEY,
      phone TEXT NOT NULL,
      scope TEXT NOT NULL DEFAULT 'CUSTOMER_AUTH',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_otp_sms_logs_phone_time ON otp_sms_logs(phone, created_at DESC);

    CREATE TABLE IF NOT EXISTS sos_alerts (
      id SERIAL PRIMARY KEY,
      alert_code TEXT NOT NULL UNIQUE,
      alert_type TEXT NOT NULL CHECK (alert_type IN ('medical', 'fire', 'police')),
      status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Acknowledged', 'Resolved')),
      apartment_id INTEGER NOT NULL REFERENCES apartments(id),
      qr_sticker_id INTEGER REFERENCES qr_stickers(id),
      sticker_id TEXT NOT NULL,
      customer_id INTEGER REFERENCES customers(id),
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      emergency_contact TEXT NOT NULL,
      block TEXT NOT NULL,
      flat_number TEXT NOT NULL,
      vehicle_reg_number TEXT NOT NULL,
      vehicle_make TEXT NOT NULL DEFAULT '',
      vehicle_model TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      triggered_by INTEGER NOT NULL REFERENCES users(id),
      triggered_by_name TEXT NOT NULL,
      triggered_by_phone TEXT NOT NULL DEFAULT '',
      acknowledged_by INTEGER REFERENCES users(id),
      acknowledged_at TIMESTAMPTZ,
      resolved_by INTEGER REFERENCES users(id),
      resolved_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS call_logs (
      id SERIAL PRIMARY KEY,
      call_sid TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT 'exotel',
      mode TEXT NOT NULL DEFAULT 'sandbox',
      caller_role TEXT NOT NULL,
      caller_user_id INTEGER REFERENCES users(id),
      caller_phone TEXT NOT NULL,
      callee_type TEXT NOT NULL,
      callee_phone TEXT NOT NULL,
      sticker_id TEXT NOT NULL,
      apartment_id INTEGER REFERENCES apartments(id),
      status TEXT NOT NULL DEFAULT 'initiated',
      response_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id SERIAL PRIMARY KEY,
      actor_user_id INTEGER REFERENCES users(id),
      actor_username TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS platform_settings (
      key TEXT PRIMARY KEY,
      value_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS parking_reasons (
      id SERIAL PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'General',
      icon TEXT NOT NULL DEFAULT 'Car',
      severity TEXT NOT NULL DEFAULT 'Medium',
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      sort_order INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS customer_accounts (
      id SERIAL PRIMARY KEY,
      phone TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      call_forwarding_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      towing_alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE customer_accounts ADD COLUMN IF NOT EXISTS call_forwarding_enabled BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE customer_accounts ADD COLUMN IF NOT EXISTS towing_alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE;

    CREATE TABLE IF NOT EXISTS bystander_alerts (
      id SERIAL PRIMARY KEY,
      sticker_id TEXT NOT NULL,
      vehicle_no TEXT NOT NULL DEFAULT '',
      reason_code TEXT NOT NULL DEFAULT 'CUSTOM_ALERT',
      reason_title TEXT NOT NULL DEFAULT 'Parking Alert',
      custom_message TEXT NOT NULL DEFAULT '',
      sender_phone TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS customer_orders (
      id SERIAL PRIMARY KEY,
      order_id TEXT NOT NULL UNIQUE,
      razorpay_order_id TEXT NOT NULL DEFAULT '',
      razorpay_payment_id TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      vehicle_no TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price NUMERIC(12,2) NOT NULL DEFAULT 450,
      total_price NUMERIC(12,2) NOT NULL DEFAULT 450,
      address TEXT NOT NULL DEFAULT '',
      tracking_number TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Confirmed',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS role_sticker_orders (
      id SERIAL PRIMARY KEY,
      order_code TEXT NOT NULL UNIQUE,
      role_type TEXT NOT NULL DEFAULT 'state_rep',
      outlet_id TEXT NOT NULL DEFAULT '',
      outlet_name TEXT NOT NULL,
      outlet_type TEXT NOT NULL DEFAULT 'dealer',
      state TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      zone TEXT NOT NULL DEFAULT '',
      quantity INTEGER NOT NULL DEFAULT 100,
      unit_price NUMERIC(12,2) NOT NULL DEFAULT 25,
      total_amount NUMERIC(12,2) NOT NULL DEFAULT 2500,
      payment_method TEXT NOT NULL DEFAULT 'Online / UPI',
      payment_status TEXT NOT NULL DEFAULT 'Paid',
      order_status TEXT NOT NULL DEFAULT 'Pending Print',
      notes TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS qr_batches (
      id SERIAL PRIMARY KEY,
      batch_code TEXT NOT NULL UNIQUE,
      state TEXT NOT NULL DEFAULT '',
      district TEXT NOT NULL DEFAULT '',
      dealer_name TEXT NOT NULL DEFAULT '',
      showroom_name TEXT NOT NULL DEFAULT '',
      quantity INTEGER NOT NULL DEFAULT 0,
      start_serial TEXT NOT NULL DEFAULT '',
      end_serial TEXT NOT NULL DEFAULT '',
      tokens_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      downloaded_by TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS print_shops (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      contact_person TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      gstin TEXT NOT NULL DEFAULT '',
      specialties_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      turnaround_days INTEGER NOT NULL DEFAULT 4,
      quality_rating NUMERIC(3,1) NOT NULL DEFAULT 4.8,
      default_rate_per_unit NUMERIC(10,2) NOT NULL DEFAULT 4.00,
      payment_terms TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active',
      notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS print_jobs (
      id TEXT PRIMARY KEY,
      job_code TEXT NOT NULL UNIQUE,
      batch_code TEXT NOT NULL DEFAULT '',
      print_shop_id TEXT NOT NULL DEFAULT '',
      print_shop_name TEXT NOT NULL DEFAULT '',
      quantity INTEGER NOT NULL DEFAULT 0,
      rate_per_unit NUMERIC(10,2) NOT NULL DEFAULT 4.00,
      total_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Assigned',
      assigned_date TEXT NOT NULL DEFAULT '',
      expected_delivery_date TEXT NOT NULL DEFAULT '',
      delivered_quantity INTEGER NOT NULL DEFAULT 0,
      damaged_quantity INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS onboarding_applications (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      applicant_name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      zone TEXT NOT NULL DEFAULT '',
      aadhaar TEXT NOT NULL DEFAULT '',
      pan TEXT NOT NULL DEFAULT '',
      business_name TEXT NOT NULL DEFAULT '',
      gst TEXT NOT NULL DEFAULT '',
      shop_type TEXT NOT NULL DEFAULT '',
      experience TEXT NOT NULL DEFAULT '',
      bank_account TEXT NOT NULL DEFAULT '',
      ifsc TEXT NOT NULL DEFAULT '',
      documents_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      status TEXT NOT NULL DEFAULT 'pending',
      reviewer_notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS field_staff (
      id SERIAL PRIMARY KEY,
      employee_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      mobile TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      role_name TEXT NOT NULL DEFAULT 'Zone Representative',
      reporting_manager_id INTEGER,
      state TEXT NOT NULL DEFAULT '',
      region_district TEXT NOT NULL DEFAULT '',
      zone TEXT NOT NULL DEFAULT '',
      pincodes TEXT NOT NULL DEFAULT '',
      incentive_plan TEXT NOT NULL DEFAULT 'CarFrnd 2026 Field Incentive Plan',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS crm_leads (
      id SERIAL PRIMARY KEY,
      lead_code TEXT NOT NULL UNIQUE,
      business_name TEXT NOT NULL,
      contact_name TEXT NOT NULL DEFAULT '',
      mobile TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Car Wash',
      stage TEXT NOT NULL DEFAULT 'New',
      source TEXT NOT NULL DEFAULT 'Field Visit',
      assigned_staff_id INTEGER,
      assigned_staff_name TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      zone TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      estimated_value NUMERIC(12,2) NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS crm_lead_activities (
      id SERIAL PRIMARY KEY,
      lead_id INTEGER NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE,
      activity_type TEXT NOT NULL DEFAULT 'Call',
      notes TEXT NOT NULL DEFAULT '',
      outcome TEXT NOT NULL DEFAULT '',
      next_followup_at TIMESTAMPTZ,
      created_by TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS crm_followups (
      id SERIAL PRIMARY KEY,
      lead_id INTEGER NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      due_at TIMESTAMPTZ NOT NULL,
      assigned_staff_name TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Pending',
      completed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS incentives (
      id SERIAL PRIMARY KEY,
      tx_code TEXT NOT NULL UNIQUE,
      staff_id INTEGER,
      staff_name TEXT NOT NULL DEFAULT '',
      incentive_type TEXT NOT NULL DEFAULT 'Onboarding Bonus',
      reference_code TEXT NOT NULL DEFAULT '',
      amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      payout_reference TEXT NOT NULL DEFAULT '',
      payout_date TEXT NOT NULL DEFAULT '',
      reversal_reason TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS cash_collections (
      id SERIAL PRIMARY KEY,
      receipt_code TEXT NOT NULL UNIQUE,
      amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      collected_by TEXT NOT NULL DEFAULT '',
      customer_vendor_name TEXT NOT NULL DEFAULT '',
      purpose TEXT NOT NULL DEFAULT 'vendor_onboarding_fee',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending_verification',
      verified_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS commission_rules (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      partner_type TEXT NOT NULL DEFAULT 'dealer',
      service_category TEXT NOT NULL DEFAULT 'QR Tag Sale',
      commission_percent NUMERIC(6,2) NOT NULL DEFAULT 15.00,
      fixed_bonus NUMERIC(12,2) NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS commission_payouts (
      id SERIAL PRIMARY KEY,
      voucher_code TEXT NOT NULL UNIQUE,
      payout_type TEXT NOT NULL DEFAULT 'dealer_commission',
      beneficiary_type TEXT NOT NULL DEFAULT 'dealer',
      beneficiary_id TEXT NOT NULL DEFAULT '',
      beneficiary_name TEXT NOT NULL,
      beneficiary_phone TEXT NOT NULL DEFAULT '',
      beneficiary_account TEXT NOT NULL DEFAULT '',
      amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      commission_percent NUMERIC(6,2) NOT NULL DEFAULT 15.00,
      service_reference TEXT NOT NULL DEFAULT '',
      transfer_mode TEXT NOT NULL DEFAULT 'Bank Transfer (NEFT/IMPS)',
      transaction_utr TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'completed',
      notes TEXT NOT NULL DEFAULT '',
      disbursed_by TEXT NOT NULL DEFAULT 'Super Admin',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS partner_businesses (
      id SERIAL PRIMARY KEY,
      business_code TEXT NOT NULL UNIQUE,
      legal_name TEXT NOT NULL,
      display_name TEXT NOT NULL,
      partner_category TEXT NOT NULL DEFAULT 'Car Wash',
      channel_type TEXT NOT NULL DEFAULT 'Automotive Partner',
      owner_name TEXT NOT NULL DEFAULT '',
      owner_phone TEXT NOT NULL DEFAULT '',
      owner_email TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      zone TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS partner_branches (
      id SERIAL PRIMARY KEY,
      business_id INTEGER NOT NULL REFERENCES partner_businesses(id) ON DELETE CASCADE,
      branch_name TEXT NOT NULL,
      branch_type TEXT NOT NULL DEFAULT 'In-Store',
      phone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      pincode TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      zone TEXT NOT NULL DEFAULT '',
      branch_manager TEXT NOT NULL DEFAULT '',
      wash_bays INTEGER NOT NULL DEFAULT 3,
      dedicated_workers INTEGER NOT NULL DEFAULT 4,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS vendor_badges (
      id SERIAL PRIMARY KEY,
      badge_code TEXT NOT NULL UNIQUE,
      business_id INTEGER,
      branch_id INTEGER,
      branch_name TEXT NOT NULL DEFAULT '',
      badge_tier TEXT NOT NULL DEFAULT 'CarFrnd Verified Gold',
      audit_score INTEGER NOT NULL DEFAULT 95,
      issued_by TEXT NOT NULL DEFAULT 'Super Admin',
      status TEXT NOT NULL DEFAULT 'active',
      issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS service_bookings (
      id SERIAL PRIMARY KEY,
      booking_code TEXT NOT NULL UNIQUE,
      branch_id INTEGER,
      branch_name TEXT NOT NULL DEFAULT '',
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      vehicle_reg_no TEXT NOT NULL,
      vehicle_model TEXT NOT NULL DEFAULT '',
      service_name TEXT NOT NULL DEFAULT 'Express Foam Wash',
      service_price NUMERIC(12,2) NOT NULL DEFAULT 399,
      duration_minutes INTEGER NOT NULL DEFAULT 30,
      scheduled_slot TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'scheduled',
      delay_minutes INTEGER NOT NULL DEFAULT 0,
      cancel_reason TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id SERIAL PRIMARY KEY,
      ticket_code TEXT NOT NULL UNIQUE,
      complainant_name TEXT NOT NULL,
      complainant_phone TEXT NOT NULL DEFAULT '',
      complaint_against TEXT NOT NULL DEFAULT 'Company',
      against_name TEXT NOT NULL DEFAULT '',
      against_phone TEXT NOT NULL DEFAULT '',
      reason TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'Normal',
      status TEXT NOT NULL DEFAULT 'Open',
      description TEXT NOT NULL DEFAULT '',
      resolution_notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS notify_subscribers (
      id SERIAL PRIMARY KEY,
      contact TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      service_name TEXT NOT NULL DEFAULT 'CarFrnd Auto Services',
      source_section TEXT NOT NULL DEFAULT 'website',
      status TEXT NOT NULL DEFAULT 'subscribed',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE customer_accounts ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';
    ALTER TABLE customer_orders ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';
    ALTER TABLE customer_orders ADD COLUMN IF NOT EXISTS primary_serial TEXT NOT NULL DEFAULT '';
    ALTER TABLE customer_orders ADD COLUMN IF NOT EXISTS serial_numbers_json JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE customer_orders ADD COLUMN IF NOT EXISTS sector_id INTEGER;
    ALTER TABLE customer_orders ADD COLUMN IF NOT EXISTS sector_code TEXT NOT NULL DEFAULT '';
    ALTER TABLE customer_orders ADD COLUMN IF NOT EXISTS sector_name TEXT NOT NULL DEFAULT '';
    ALTER TABLE customer_orders ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0;
    ALTER TABLE customer_orders ADD COLUMN IF NOT EXISTS gst_amount NUMERIC(12,2) NOT NULL DEFAULT 0;
    ALTER TABLE customer_orders ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(12,2) NOT NULL DEFAULT 0;
    ALTER TABLE customer_orders ADD COLUMN IF NOT EXISTS account_phone TEXT NOT NULL DEFAULT '';
    ALTER TABLE customer_orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

    ALTER TABLE qr_batches ADD COLUMN IF NOT EXISTS sector_id INTEGER REFERENCES sectors(id) ON DELETE SET NULL;
    ALTER TABLE qr_batches ADD COLUMN IF NOT EXISTS sector_name TEXT NOT NULL DEFAULT '';
    ALTER TABLE qr_batches ADD COLUMN IF NOT EXISTS sector_code TEXT NOT NULL DEFAULT '';
    ALTER TABLE qr_batches ADD COLUMN IF NOT EXISTS apartment_id INTEGER REFERENCES apartments(id) ON DELETE SET NULL;
    ALTER TABLE qr_batches ADD COLUMN IF NOT EXISTS location_name TEXT NOT NULL DEFAULT '';
    ALTER TABLE qr_batches ADD COLUMN IF NOT EXISTS design_json JSONB NOT NULL DEFAULT '{}'::jsonb;
    ALTER TABLE qr_batches ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE qr_batches ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'studio';
    ALTER TABLE qr_batches ADD COLUMN IF NOT EXISTS parent_batch_id INTEGER REFERENCES qr_batches(id) ON DELETE SET NULL;

    ALTER TABLE users ADD COLUMN IF NOT EXISTS emergency_stations_json JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE qr_stickers ADD COLUMN IF NOT EXISTS batch_id INTEGER REFERENCES qr_batches(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_qr_batch_id ON qr_stickers(batch_id);

    CREATE INDEX IF NOT EXISTS idx_qr_sector_status ON qr_stickers(sector_id, status);
    CREATE INDEX IF NOT EXISTS idx_qr_status_id ON qr_stickers(status, id DESC);
    CREATE INDEX IF NOT EXISTS idx_qr_upper_sticker_id ON qr_stickers(UPPER(sticker_id));
    CREATE INDEX IF NOT EXISTS idx_qr_upper_serial_number ON qr_stickers(UPPER(serial_number));
    CREATE INDEX IF NOT EXISTS idx_customers_apartment_id ON customers(apartment_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_call_logs_call_sid ON call_logs(call_sid);
    CREATE INDEX IF NOT EXISTS idx_call_logs_apt_id ON call_logs(apartment_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_sos_apt_status ON sos_alerts(apartment_id, status, id DESC);
    CREATE INDEX IF NOT EXISTS idx_customer_orders_phone ON customer_orders(phone);
    CREATE INDEX IF NOT EXISTS idx_customer_orders_order_id ON customer_orders(order_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_customer_orders_rzp_payment_uniq ON customer_orders(razorpay_payment_id) WHERE razorpay_payment_id != '';
    CREATE INDEX IF NOT EXISTS idx_otp_sticker_id ON otp_verifications(sticker_id, id DESC);
  `);

  await seedInitialData(pool, { includeSampleData: false });
  return pool;
}

export async function resetDatabaseForTests(pool) {
  await pool.query(`
    TRUNCATE TABLE
      notify_subscribers,
      complaints,
      service_bookings,
      vendor_badges,
      partner_branches,
      partner_businesses,
      commission_payouts,
      commission_rules,
      cash_collections,
      incentives,
      crm_followups,
      crm_lead_activities,
      crm_leads,
      field_staff,
      onboarding_applications,
      print_jobs,
      print_shops,
      qr_batches,
      role_sticker_orders,
      customer_orders,
      bystander_alerts,
      customer_accounts,
      parking_reasons,
      platform_settings,
      audit_logs,
      call_logs,
      sos_alerts,
      otp_sms_logs,
      otp_verifications,
      qr_stickers,
      sectors,
      customers,
      user_permission_overrides,
      users,
      role_permissions,
      roles,
      apartments
    RESTART IDENTITY CASCADE
  `);
  await seedInitialData(pool, { includeSampleData: true });
}

async function seedInitialData(pool, { includeSampleData = false } = {}) {
  await pool.query(
    `INSERT INTO permissions (key, label, category, description)
     SELECT * FROM UNNEST($1::text[], $2::text[], $3::text[], $4::text[])
     ON CONFLICT (key) DO UPDATE
     SET label = EXCLUDED.label, category = EXCLUDED.category, description = EXCLUDED.description`,
    [
      PERMISSION_CATALOG.map((p) => p.key),
      PERMISSION_CATALOG.map((p) => p.label),
      PERMISSION_CATALOG.map((p) => p.category),
      PERMISSION_CATALOG.map((p) => p.description),
    ]
  );

  for (const tmpl of ROLE_TEMPLATES) {
    await pool.query(
      `INSERT INTO roles (key, name, description, is_system, scope_type)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (key) DO NOTHING`,
      [tmpl.key, tmpl.name, tmpl.description, tmpl.is_system, tmpl.scope_type]
    );

    const roleRow = (await pool.query('SELECT id FROM roles WHERE key = $1', [tmpl.key])).rows[0];
    const countRow = (
      await pool.query('SELECT COUNT(*)::int AS cnt FROM role_permissions WHERE role_id = $1', [roleRow.id])
    ).rows[0];

    if (countRow.cnt === 0 || tmpl.key === 'super_admin') {
      await pool.query(
        `INSERT INTO role_permissions (role_id, permission_key)
         SELECT $1, UNNEST($2::text[]) ON CONFLICT DO NOTHING`,
        [roleRow.id, tmpl.permissions]
      );
    }
  }

  await seedOperationalDefaults(pool, { includeSampleData });

  const userCount = (await pool.query('SELECT COUNT(*)::int AS cnt FROM users')).rows[0].cnt;
  if (userCount > 0) return;

  const getRoleId = async (key) =>
    (await pool.query('SELECT id FROM roles WHERE key = $1', [key])).rows[0].id;

  const superAdminId = (
    await pool.query(
      `INSERT INTO users (username, email, full_name, phone, password_hash, role_id, apartment_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [
        'superadmin',
        includeSampleData ? 'superadmin@carfrnd.com' : 'rahulbadugu22@gmail.com',
        includeSampleData ? 'Karthik Verma' : 'Rahul Badugu',
        includeSampleData ? '9800000001' : '7981255989',
        hashPassword(includeSampleData ? 'Admin@123' : '7981255989'),
        await getRoleId('super_admin'),
        null,
      ]
    )
  ).rows[0].id;

  if (!includeSampleData) {
    return;
  }

  const apt1 = (
    await pool.query(
      `INSERT INTO apartments (name, code, city, address, blocks_json)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        'Prestige Shantiniketan',
        'PRESTIGE-A',
        'Bengaluru',
        'Whitefield Main Rd, Bengaluru 560048',
        JSON.stringify(['A', 'B', 'C', 'D']),
      ]
    )
  ).rows[0].id;

  const apt2 = (
    await pool.query(
      `INSERT INTO apartments (name, code, city, address, blocks_json)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        'Brigade Metropolis',
        'BRIGADE-B',
        'Bengaluru',
        'Garudachar Palya, Mahadevapura, Bengaluru 560048',
        JSON.stringify(['T1', 'T2', 'T3']),
      ]
    )
  ).rows[0].id;

  await pool.query(
    `INSERT INTO users (username, email, full_name, phone, password_hash, role_id, apartment_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      'manager_prestige',
      'rohan.prestige@carfrnd.com',
      'Rohan Sharma',
      '9800000011',
      hashPassword('Manager@123'),
      await getRoleId('apartment_manager'),
      apt1,
    ]
  );

  await pool.query(
    `INSERT INTO users (username, email, full_name, phone, password_hash, role_id, apartment_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      'manager_brigade',
      'anita.brigade@carfrnd.com',
      'Anita Nair',
      '9800000012',
      hashPassword('Manager@123'),
      await getRoleId('apartment_manager'),
      apt2,
    ]
  );

  const sec1Id = (
    await pool.query(
      `INSERT INTO users (username, email, full_name, phone, password_hash, role_id, apartment_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [
        'sec_prestige',
        'vikram.sec@carfrnd.com',
        'Vikram Rao',
        '9800000021',
        hashPassword('Security@123'),
        await getRoleId('security'),
        apt1,
      ]
    )
  ).rows[0].id;

  const sec2Id = (
    await pool.query(
      `INSERT INTO users (username, email, full_name, phone, password_hash, role_id, apartment_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [
        'sec_brigade',
        'suresh.sec@carfrnd.com',
        'Suresh Babu',
        '9800000022',
        hashPassword('Security@123'),
        await getRoleId('security'),
        apt2,
      ]
    )
  ).rows[0].id;

  const cust1Id = (
    await pool.query(
      `INSERT INTO customers (full_name, phone, emergency_contact, apartment_id, block, flat_number)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      ['Arjun Mehta', '9123456789', '9876543210', apt1, 'A', '402']
    )
  ).rows[0].id;

  const cust2Id = (
    await pool.query(
      `INSERT INTO customers (full_name, phone, emergency_contact, apartment_id, block, flat_number)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      ['Priya Nair', '9988776655', '9911223344', apt2, 'T1', '905']
    )
  ).rows[0].id;

  const s1244Id = (
    await pool.query(
      `INSERT INTO qr_stickers (
        sticker_id, status, customer_id, apartment_id, block, flat_number,
        vehicle_reg_number, vehicle_make, vehicle_model, activated_at, created_by
      ) VALUES ($1, 'active', $2, $3, $4, $5, $6, $7, $8, NOW(), $9) RETURNING id`,
      ['1244', cust1Id, apt1, 'A', '402', 'KA05ME2097', 'Hyundai', 'Creta SX', superAdminId]
    )
  ).rows[0].id;

  await pool.query(
    `INSERT INTO qr_stickers (
      sticker_id, status, customer_id, apartment_id, block, flat_number,
      vehicle_reg_number, vehicle_make, vehicle_model, activated_at, created_by
    ) VALUES ($1, 'active', $2, $3, $4, $5, $6, $7, $8, NOW(), $9)`,
    ['1243', cust1Id, apt1, 'A', '402', 'KA01BD7177', 'Maruti Suzuki', 'Swift ZXi', superAdminId]
  );

  const s2001Id = (
    await pool.query(
      `INSERT INTO qr_stickers (
        sticker_id, status, customer_id, apartment_id, block, flat_number,
        vehicle_reg_number, vehicle_make, vehicle_model, activated_at, created_by
      ) VALUES ($1, 'active', $2, $3, $4, $5, $6, $7, $8, NOW(), $9) RETURNING id`,
      ['2001', cust2Id, apt2, 'T1', '905', 'KA03AB4512', 'Honda', 'City VX', superAdminId]
    )
  ).rows[0].id;

  await pool.query(
    `INSERT INTO qr_stickers (sticker_id, status, created_by) VALUES ('1245', 'pending_registration', $1), ('1246', 'pending_registration', $1)`,
    [superAdminId]
  );

  await pool.query(
    `INSERT INTO qr_stickers (
      sticker_id, status, customer_id, apartment_id, block, flat_number,
      vehicle_reg_number, vehicle_make, vehicle_model, activated_at, deactivated_at, deactivated_by, created_by
    ) VALUES ($1, 'deactivated', $2, $3, $4, $5, $6, $7, $8, NOW() - INTERVAL '5 days', NOW(), $9, $9)`,
    ['1247', cust1Id, apt1, 'A', '402', 'KA05ZZ9999', 'Tata', 'Nexon', superAdminId]
  );

  await pool.query(
    `INSERT INTO sos_alerts (
      alert_code, alert_type, status, apartment_id, qr_sticker_id, sticker_id, customer_id,
      customer_name, customer_phone, emergency_contact, block, flat_number,
      vehicle_reg_number, vehicle_make, vehicle_model, notes,
      triggered_by, triggered_by_name, triggered_by_phone
    ) VALUES
    ('SOS-1001', 'medical', 'New', $1, $2, '1244', $3, 'Arjun Mehta', '9123456789', '9876543210', 'A', '402', 'KA05ME2097', 'Hyundai', 'Creta SX', 'Driver requested urgent medical assistance near Gate 2 basement ramp.', $4, 'Vikram Rao', '9800000021'),
    ('SOS-1002', 'police', 'Acknowledged', $5, $6, '2001', $7, 'Priya Nair', '9988776655', '9911223344', 'T1', '905', 'KA03AB4512', 'Honda', 'City VX', 'Unauthorized entry dispute near Tower 1 parking.', $8, 'Suresh Babu', '9800000022')`,
    [apt1, s1244Id, cust1Id, sec1Id, apt2, s2001Id, cust2Id, sec2Id]
  );
}

async function seedOperationalDefaults(pool, { includeSampleData = false } = {}) {
  await pool.query(
    `INSERT INTO platform_settings (key, value_json) VALUES
     ('pricing', $1::jsonb),
     ('privacy', $2::jsonb),
     ('payment_gateway', $3::jsonb),
     ('qr_design', $4::jsonb)
     ON CONFLICT (key) DO NOTHING`,
    [
      JSON.stringify({
        base_price: 25,
        gst_enabled: false,
        gst_rate: 0,
        customer_price: 490,
        mrp: 549,
        delivery_fee: 0,
        custom_fees: [],
      }),
      JSON.stringify({
        maskNumbers: true,
        allowWhatsAppNotification: true,
        allowDirectVirtualCall: true,
        callCooldownSeconds: 120,
        smsSenderId: 'CARFND',
        emergencyBypassPin: '9988',
      }),
      JSON.stringify({
        gateway: 'razorpay',
        mode: process.env.RAZORPAY_MODE === 'live' ? 'live' : 'test',
        test_key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_U84mk0LZSxL22Q',
        test_key_secret: process.env.RAZORPAY_KEY_SECRET || '',
        live_key_id: process.env.RAZORPAY_LIVE_KEY_ID || '',
        live_key_secret: process.env.RAZORPAY_LIVE_KEY_SECRET || '',
        is_active: true,
      }),
      JSON.stringify({
        showHeader: true,
        locationLabel: 'CARFRND SMART NETWORK',
        showroomName: '',
        contactPhone: 'Ph: 9876543210',
        smartTagLabel: 'Smart Safety Tag',
        assistHeading: 'PARKING ASSIST & PRIVACY CALLING',
        bullet1: 'Need me to move this car?',
        bullet2: 'Lights left ON / Sunroof open?',
        ctaText: 'SCAN QR TO CONTACT OWNER PRIVATELY',
        showPromo: true,
        promoOfferText: 'SPECIAL OFFER: Rs 50* DISCOUNT AT CARFRND CAR WASH',
        footerProtocolText: 'Powered by CarFrnd Privacy Protocol • No App Required to Scan',
        headerBgColor: '#0B3C95',
        headerTextColor: '#FFFFFF',
        headerSubtextColor: '#E0E7FF',
        stickerBorderColor: '#0B3C95',
        smartTagLabelColor: '#0B3C95',
        qrBoxBorderColor: '#0B3C95',
        qrCodeColor: '#0B3C95',
        tagIdColor: '#0B3C95',
        assistHeadingColor: '#0F172A',
        bulletIconColor: '#0B3C95',
        bulletTextColor: '#0F172A',
        ctaBgColor: '#0B3C95',
        ctaTextColor: '#FFFFFF',
        promoBgColor: '#F0F7FF',
        promoBorderColor: '#BFDBFE',
        promoIconColor: '#0B3C95',
        promoTextColor: '#0B3C95',
        footerTextColor: '#64748B',
      }),
    ]
  );

  const sectorDefaults = [
    {
      name: 'Apartments',
      code: 'APT',
      description: 'Residential apartments, gated communities & societies',
      accent_color: '#FF2B85',
      default_tagline: 'Apartment Resident Smart Tag',
      fields: [
        { key: 'apartment_id', label: 'Apartment / Community', type: 'apartment_picker', placeholder: 'Select Apartment', options: [], required: true },
        { key: 'block', label: 'Block / Tower', type: 'text', placeholder: 'e.g. A, B, Tower 1', options: [], required: true },
        { key: 'flat_number', label: 'Flat Number', type: 'text', placeholder: 'e.g. 402', options: [], required: true },
        { key: 'resident_type', label: 'Resident Type', type: 'select', placeholder: 'Select Resident Type', options: ['Owner', 'Tenant', 'Family Member', 'Guest / Visitor'], required: true },
        { key: 'parking_slot', label: 'Parking Slot / Bay No', type: 'text', placeholder: 'e.g. B1-402 / Slot 12', options: [], required: false },
        { key: 'emergency_name', label: 'Emergency Contact Name', type: 'text_only', placeholder: 'Letters only (e.g. Family or neighbor name)', options: [], required: false },
        { key: 'emergency_contact', label: 'Emergency Contact Phone', type: 'tel', placeholder: '10-digit emergency number', options: [], required: true },
      ],
    },
    {
      name: 'Petrol Bunks',
      code: 'PTB',
      description: 'Fuel stations, EV charging points & highway service bays',
      accent_color: '#0B3C95',
      default_tagline: 'Fuel Station Customer Tag',
      fields: [
        { key: 'bunk_name', label: 'Petrol Bunk / Station Name', type: 'text', placeholder: 'e.g. IndianOil Highway Station', options: [], required: true },
        { key: 'pump_brand', label: 'Fuel Brand / Operator', type: 'select', placeholder: 'Select fuel brand', options: ['IndianOil', 'Bharat Petroleum (BPCL)', 'Hindustan Petroleum (HPCL)', 'Reliance / Jio-bp', 'Shell', 'Nayara Energy'], required: false },
        { key: 'city_area', label: 'City / Highway Location', type: 'text_only', placeholder: 'Letters only (e.g. Bengaluru)', options: [], required: false },
      ],
    },
    {
      name: 'Super Markets',
      code: 'SMK',
      description: 'Supermarkets, retail parking & shopping plazas',
      accent_color: '#059669',
      default_tagline: 'Super Market Parking Tag',
      fields: [
        { key: 'store_name', label: 'Super Market / Mall Name', type: 'text', placeholder: 'e.g. Reliance Smart Indiranagar', options: [], required: true },
        { key: 'parking_zone', label: 'Parking Level / Zone', type: 'select', placeholder: 'Select parking zone', options: ['Ground Level', 'Basement 1', 'Basement 2', 'Open Lot', 'EV Charging Bay'], required: false },
        { key: 'branch_city', label: 'City / Branch', type: 'text_only', placeholder: 'Letters only (e.g. Bengaluru)', options: [], required: false },
      ],
    },
    {
      name: 'Website Orders',
      code: 'WEB',
      description: 'Direct online CarFrnd Tag orders paid via Website & Razorpay',
      accent_color: '#FF2B85',
      default_tagline: 'Website Smart Safety Tag',
      sticker_price: 490,
      mrp: 549,
      fields: [
        { key: 'resident_city', label: 'City', type: 'text_only', placeholder: 'Letters only (e.g. Bengaluru)', options: [], required: true },
        { key: 'delivery_pincode', label: 'Pincode', type: 'number', placeholder: '6-digit pincode (numbers only)', options: [], required: false },
        { key: 'emergency_contact', label: 'Emergency Contact Phone', type: 'tel', placeholder: '10-digit emergency number', options: [], required: true },
      ],
    },
  ];

  for (const s of sectorDefaults) {
    await pool.query(
      `INSERT INTO sectors (name, code, description, accent_color, default_tagline, sticker_price, mrp, fields_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
       ON CONFLICT (code) DO NOTHING`,
      [s.name, s.code, s.description, s.accent_color, s.default_tagline, Number(s.sticker_price ?? 490), Number(s.mrp ?? 549), JSON.stringify(s.fields)]
    );
    await pool.query(
      `UPDATE sectors SET fields_json = $1::jsonb
       WHERE code = $2
         AND (
           fields_json IS NULL
           OR fields_json = '[]'::jsonb
           OR ($2 = 'APT' AND jsonb_array_length(fields_json) = 3)
         )`,
      [JSON.stringify(s.fields), s.code]
    );
  }

  const reasonCnt = (await pool.query('SELECT COUNT(*)::int AS cnt FROM parking_reasons')).rows[0].cnt;
  if (reasonCnt === 0) {
    const defaults = [
      ['BLOCKING_GATE', 'Vehicle Blocking Driveway / Gate', 'Car is parked in front of a private garage, residential gate, or blocking entrance/exit.', 'Obstruction', 'Car', 'High', 1],
      ['NO_PARKING_ZONE', 'Parked in No-Parking / Tow Zone', 'Vehicle parked in a restricted commercial bay, emergency lane, or municipal tow-away spot.', 'Violation', 'ShieldAlert', 'High', 2],
      ['WINDOW_OPEN', 'Windows / Sunroof Left Open', 'Car windows or panoramic sunroof left rolled down in public space with weather/theft risk.', 'Security', 'ShieldAlert', 'Medium', 3],
      ['LIGHTS_ON', 'Headlights / Hazard Lights Left ON', 'Parking lights, headlights, or hazard flashers left active with battery draining risk.', 'Maintenance', 'Sparkles', 'Medium', 4],
      ['ALARM_TRIGGERED', 'Car Security Alarm / Horn Triggered', 'Security siren or vehicle horn is sounding continuously and disturbing the neighborhood.', 'Security', 'Bell', 'Urgent', 5],
      ['ACCIDENT_SCRATCH', 'Minor Scratch / Bump / Incident Alert', 'Vehicle was brushed or tapped while parked outside or during tight parking maneuvers.', 'Incident', 'AlertTriangle', 'Medium', 6],
      ['EMERGENCY_MOVE', 'Emergency Move Required (Utility / Ambulance)', 'Immediate relocation required for road repair, utility digging, or emergency access.', 'Urgent Need', 'Truck', 'Urgent', 7],
    ];
    for (const [code, title, desc, cat, icon, sev, order] of defaults) {
      await pool.query(
        `INSERT INTO parking_reasons (code, title, description, category, icon, severity, is_active, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE, $7) ON CONFLICT (code) DO NOTHING`,
        [code, title, desc, cat, icon, sev, order]
      );
    }
  }

  if (includeSampleData) {
    const shopCnt = (await pool.query('SELECT COUNT(*)::int AS cnt FROM print_shops')).rows[0].cnt;
    if (shopCnt === 0) {
      await pool.query(
        `INSERT INTO print_shops (id, name, contact_person, phone, email, city, state, address, gstin, specialties_json, turnaround_days, quality_rating, default_rate_per_unit, payment_terms, status, notes)
         VALUES
         ('SHOP-001', 'Apex High-Tech Screen & UV Printers', 'Rajesh Sharma', '+91 98450 33441', 'apexprint.hyd@gmail.com', 'Hyderabad', 'Telangana', 'Plot 14, Phase 2, IDA Cherlapally, Hyderabad - 500051', '36AAEPA1234F1ZP', '["UV Flatbed Varnish","Hologram Foil Press","Die-Cut Vinyl Rolls"]'::jsonb, 4, 4.9, 3.80, '50% Advance, 50% on Delivery', 'Active', 'Primary vendor for windshield holographic security stickers and bulk vinyl.'),
         ('SHOP-002', 'Metro Digital Flex & Security Prints', 'Vinod Kulkarni', '+91 98220 55678', 'metroprint.blr@gmail.com', 'Bengaluru', 'Karnataka', '88, 5th Cross, Peenya Industrial Area Phase 1, Bengaluru - 560058', '29AABCM9988G1ZQ', '["High-Speed Roll-to-Roll","3M Weatherproof Matte","Tamper Evident"]'::jsonb, 3, 4.8, 4.10, 'Net 15 Days after Invoice', 'Active', 'Handles high-volume South Zone dealer batches and 3M matte outdoor stickers.'),
         ('SHOP-003', 'Shree Balaji UV Packaging & Labels', 'Amol Deshmukh', '+91 97660 12890', 'balaji.uv@gmail.com', 'Pune', 'Maharashtra', 'Unit 7, Bhosari MIDC Sector 7, Pune - 411026', '27AADCS7721H1ZR', '["Waterproof Vinyl","Tamper Proof Hologram"]'::jsonb, 5, 4.7, 3.95, 'Net 7 Days', 'Active', 'West Zone fulfillment printing press.')
         ON CONFLICT (id) DO NOTHING`
      );
    }
  }

  const ruleCnt = (await pool.query('SELECT COUNT(*)::int AS cnt FROM commission_rules')).rows[0].cnt;
  if (ruleCnt === 0) {
    await pool.query(
      `INSERT INTO commission_rules (name, partner_type, service_category, commission_percent, fixed_bonus, is_active)
       VALUES
       ('Dealer QR Tag Margin', 'dealer', 'QR Tag Sale', 15.00, 0, TRUE),
       ('Vendor Detailing Commission', 'vendor', 'Car Detailing & Wash', 12.00, 50, TRUE)`
    );
  }
}

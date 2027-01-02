import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDatabase } from './db.js';
import { createAuthMiddleware } from './auth.js';
import { createAuthRouter } from './routes/auth.js';
import { createPublicRouter } from './routes/public.js';
import { createApartmentsRouter } from './routes/apartments.js';
import { createQrRouter } from './routes/qr.js';
import { createSecurityRouter } from './routes/security.js';
import { createCallsRouter } from './routes/calls.js';
import { createSosRouter } from './routes/sos.js';
import { createAdminRouter } from './routes/admin.js';
import { createSettingsRouter } from './routes/settings.js';
import { createCommerceRouter } from './routes/commerce.js';
import { createOperationsRouter } from './routes/operations.js';
import { isExotelConfigured } from './services/exotel.js';

export async function createApp(dbOptions = {}) {
  const db = await initDatabase(dbOptions);
  const auth = createAuthMiddleware(db);
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (req, res) => {
    await db.query('SELECT 1');
    res.json({
      ok: true,
      service: 'carfrndwebsite-api',
      database: 'postgresql',
      exotel_mode: isExotelConfigured() ? 'live' : 'sandbox',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/dashboard/summary', auth.requireAuth, async (req, res) => {
    if (req.user.is_super_admin) {
      const [q, secRows] = await Promise.all([
        db.query(`
          SELECT
            (SELECT COUNT(*)::int FROM apartments WHERE is_active = TRUE) AS apartments_count,
            (SELECT COUNT(*)::int FROM qr_stickers) AS total_qrs,
            (SELECT COUNT(*)::int FROM qr_stickers WHERE status = 'active') AS active_qrs,
            (SELECT COUNT(*)::int FROM qr_stickers WHERE status = 'pending_registration') AS pending_qrs,
            (SELECT COUNT(*)::int FROM qr_stickers WHERE status = 'deactivated') AS deactivated_qrs,
            (SELECT COUNT(*)::int FROM customers) AS customers_count,
            (SELECT COUNT(*)::int FROM customer_accounts) AS web_accounts_count,
            (SELECT COUNT(*)::int FROM (
              SELECT RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) AS p FROM customers WHERE phone IS NOT NULL AND phone != ''
              UNION
              SELECT RIGHT(REGEXP_REPLACE(phone, '\\D', '', 'g'), 10) AS p FROM customer_accounts WHERE phone IS NOT NULL AND phone != ''
            ) uniq_cust) AS registered_customers_count,
            (SELECT COUNT(*)::int FROM customer_orders) AS website_orders_count,
            (SELECT COUNT(*)::int FROM notify_subscribers) AS notify_subscribers_count,
            (SELECT COUNT(*)::int FROM users WHERE is_active = TRUE) AS users_count,
            (SELECT COUNT(*)::int FROM sos_alerts WHERE status = 'New') AS sos_new,
            (SELECT COUNT(*)::int FROM sos_alerts WHERE status = 'Acknowledged') AS sos_acknowledged,
            (SELECT COUNT(*)::int FROM sos_alerts WHERE status = 'Resolved') AS sos_resolved,
            (SELECT COUNT(*)::int FROM call_logs) AS calls_count,
            (SELECT COALESCE(SUM(COALESCE(s.sticker_price, 450)), 0)::numeric FROM qr_stickers q LEFT JOIN sectors s ON s.id = q.sector_id WHERE q.status = 'active' AND COALESCE(q.sector_code, '') != 'WEB') AS activated_stickers_revenue,
            (SELECT COALESCE(SUM(total_price), 0)::numeric FROM customer_orders) AS website_orders_revenue,
            (SELECT COALESCE(SUM(total_amount), 0)::numeric FROM role_sticker_orders) AS b2b_orders_revenue,
            (SELECT COALESCE(SUM(service_price), 0)::numeric FROM service_bookings WHERE status = 'completed') AS service_revenue,
            (SELECT COALESCE(SUM(COALESCE(s.sticker_price, 450)), 0)::numeric FROM qr_stickers q LEFT JOIN sectors s ON s.id = q.sector_id WHERE q.status != 'deactivated') AS generated_stock_value,
            (SELECT COALESCE(SUM(COALESCE(s.sticker_price, 450)), 0)::numeric FROM qr_stickers q LEFT JOIN sectors s ON s.id = q.sector_id WHERE q.status = 'pending_registration') AS ready_stock_value
        `),
        db.query(`
          SELECT s.id, s.name, s.code, s.accent_color,
                 COALESCE(s.sticker_price, 450)::numeric AS sticker_price,
                 COUNT(q.id)::int AS total_stickers,
                 COUNT(*) FILTER (WHERE q.status = 'active')::int AS active_stickers,
                 COUNT(*) FILTER (WHERE q.status = 'pending_registration')::int AS pending_stickers,
                 COUNT(*) FILTER (WHERE q.status = 'deactivated')::int AS deactivated_stickers,
                 CASE WHEN s.code = 'WEB'
                   THEN COALESCE((SELECT SUM(co.total_price) FROM customer_orders co), 0)::numeric
                   ELSE (COUNT(*) FILTER (WHERE q.status = 'active') * COALESCE(s.sticker_price, 450))::numeric
                 END AS active_revenue,
                 (COUNT(*) FILTER (WHERE q.status != 'deactivated') * COALESCE(s.sticker_price, 450))::numeric AS generated_value
          FROM sectors s
          LEFT JOIN qr_stickers q ON q.sector_id = s.id
          WHERE s.is_active = TRUE
          GROUP BY s.id
          ORDER BY s.id ASC
        `),
      ]);
      const base = q.rows[0];
      const activatedStickersRevenue = Number(base.activated_stickers_revenue || 0);
      const websiteOrdersRevenue = Number(base.website_orders_revenue || 0);
      const b2bOrdersRevenue = Number(base.b2b_orders_revenue || 0);
      const serviceRevenue = Number(base.service_revenue || 0);
      const totalRevenue = activatedStickersRevenue + websiteOrdersRevenue + b2bOrdersRevenue + serviceRevenue;

      return res.json({
        summary: {
          scope: 'global',
          ...base,
          activated_stickers_revenue: activatedStickersRevenue,
          website_orders_revenue: websiteOrdersRevenue,
          b2b_orders_revenue: b2bOrdersRevenue,
          service_revenue: serviceRevenue,
          generated_stock_value: Number(base.generated_stock_value || 0),
          ready_stock_value: Number(base.ready_stock_value || 0),
          total_revenue: totalRevenue,
          sectors_breakdown: secRows.rows.map((s) => ({
            ...s,
            sticker_price: Number(s.sticker_price || 450),
            active_revenue: Number(s.active_revenue || 0),
            generated_value: Number(s.generated_value || 0),
          })),
        },
      });
    }

    const aptId = req.user.apartment_id;
    if (!aptId) {
      return res.json({
        summary: {
          scope: 'apartment',
          apartments_count: 0,
          active_qrs: 0,
          deactivated_qrs: 0,
          customers_count: 0,
          security_staff_count: 0,
          sos_new: 0,
          sos_acknowledged: 0,
          sos_resolved: 0,
        },
      });
    }

    const q = await db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM qr_stickers WHERE apartment_id = $1 AND status = 'active') AS active_qrs,
         (SELECT COUNT(*)::int FROM qr_stickers WHERE apartment_id = $1 AND status = 'deactivated') AS deactivated_qrs,
         (SELECT COUNT(DISTINCT customer_id)::int FROM qr_stickers WHERE apartment_id = $1 AND status = 'active' AND customer_id IS NOT NULL) AS customers_count,
         (SELECT COUNT(*)::int FROM users u JOIN roles r ON r.id = u.role_id WHERE u.apartment_id = $1 AND r.key = 'security' AND u.is_active = TRUE) AS security_staff_count,
         (SELECT COUNT(*)::int FROM sos_alerts WHERE apartment_id = $1 AND status = 'New') AS sos_new,
         (SELECT COUNT(*)::int FROM sos_alerts WHERE apartment_id = $1 AND status = 'Acknowledged') AS sos_acknowledged,
         (SELECT COUNT(*)::int FROM sos_alerts WHERE apartment_id = $1 AND status = 'Resolved') AS sos_resolved`,
      [aptId]
    );

    return res.json({
      summary: {
        scope: 'apartment',
        apartment_id: aptId,
        apartment_name: req.user.apartment_name,
        ...q.rows[0],
      },
    });
  });

  app.use('/api/auth', createAuthRouter(db, auth));
  app.use('/api/public', createPublicRouter(db));
  app.use('/api/apartments', createApartmentsRouter(db, auth));
  app.use('/api/qr', createQrRouter(db, auth));
  app.use('/api/security', createSecurityRouter(db, auth));
  app.use('/api/calls', createCallsRouter(db, auth));
  app.use('/api/sos', createSosRouter(db, auth));
  app.use('/api/admin', createAdminRouter(db, auth));
  app.use('/api', createSettingsRouter(db, auth));
  app.use('/api', createCommerceRouter(db));
  app.use('/api', createOperationsRouter(db));

  // Serve built Vite Dashboard UI when running as a standalone Node.js app (e.g. GoDaddy cPanel / VPS)
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const distDir = path.resolve(__dirname, '../dist');
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (!process.env.VERCEL && fs.existsSync(indexHtmlPath)) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api')) {
        return res.sendFile(indexHtmlPath);
      }
      return next();
    });
  }

  app.use((err, req, res, next) => {
    console.error('[API Error]', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  });

  return { app, db };
}

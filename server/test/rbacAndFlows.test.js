import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { createApp } from '../app.js';
import { resetDatabaseForTests } from '../db.js';
import { UNAUTHORIZED_APARTMENT_ERROR } from '../routes/security.js';

let server;
let baseUrl;
let dbPool;

async function req(path, { method = 'GET', token = '', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function login(identifier, password) {
  const { status, data } = await req('/api/auth/login', {
    method: 'POST',
    body: { identifier, password },
  });
  assert.equal(status, 200, `Login failed for ${identifier}: ${JSON.stringify(data)}`);
  return data;
}

test.before(async () => {
  // Never run destructive test resets against a production DATABASE_URL loaded from .env
  delete process.env.DATABASE_URL;
  delete process.env.DB_SSL;
  process.env.OTP_SANDBOX_MODE = 'true';
  process.env.EXOTEL_SANDBOX_MODE = 'true';
  process.env.RAZORPAY_SIMULATION_MODE = 'true';
  const { app, db } = await createApp({ database: 'carfrndwebsite_test_db' });
  dbPool = db;
  await resetDatabaseForTests(dbPool);
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (dbPool) {
    await dbPool.end();
  }
});

test('1. PostgreSQL Health, QR Generation, Multi-Vehicle Registration with OTP, Call-Only Post-Scan, & Isolated Deactivation', async () => {
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.database, 'postgresql');

  const admin = await login('superadmin', 'Admin@123');

  const gen1 = await req('/api/qr/generate', {
    method: 'POST',
    token: admin.token,
    body: { sticker_id: '8801' },
  });
  assert.equal(gen1.status, 201);

  const gen2 = await req('/api/qr/generate', {
    method: 'POST',
    token: admin.token,
    body: { sticker_id: '8802' },
  });
  assert.equal(gen2.status, 201);

  const preScan = await req('/api/public/qr/8801');
  assert.equal(preScan.status, 200);
  assert.equal(preScan.data.requires_registration, true);

  const otp1 = await req('/api/public/qr/8801/send-otp', {
    method: 'POST',
    body: {
      full_name: 'Deepak Kulkarni',
      phone: '9111222333',
      emergency_contact: '9222333444',
      apartment_id: 1,
      block: 'B',
      flat_number: '304',
      vehicle_reg_number: 'KA05MK1111',
      vehicle_make: 'Tata',
      vehicle_model: 'Harrier',
    },
  });
  assert.equal(otp1.status, 200);
  assert.ok(otp1.data.demo_otp);

  const ver1 = await req('/api/public/qr/8801/verify-otp', {
    method: 'POST',
    body: { phone: '9111222333', otp_code: otp1.data.demo_otp },
  });
  assert.equal(ver1.status, 200);
  assert.equal(ver1.data.status, 'active');

  const otp2 = await req('/api/public/qr/8802/send-otp', {
    method: 'POST',
    body: {
      full_name: 'Deepak Kulkarni',
      phone: '9111222333',
      emergency_contact: '9222333444',
      apartment_id: 1,
      block: 'B',
      flat_number: '304',
      vehicle_reg_number: 'KA01AB2222',
      vehicle_make: 'Kia',
      vehicle_model: 'Seltos',
    },
  });
  assert.equal(otp2.status, 200);

  const ver2 = await req('/api/public/qr/8802/verify-otp', {
    method: 'POST',
    body: { phone: '9111222333', otp_code: otp2.data.demo_otp },
  });
  assert.equal(ver2.status, 200);

  const postScan = await req('/api/public/qr/8801');
  assert.equal(postScan.status, 200);
  assert.equal(postScan.data.call_only, true);
  assert.equal(postScan.data.customer_name, undefined);
  assert.equal(postScan.data.phone, undefined);
  assert.ok(Array.isArray(postScan.data.reasons) && postScan.data.reasons.length > 0);

  const pubAlert = await req('/api/public/alerts', {
    method: 'POST',
    body: {
      stickerId: '8801',
      reasonCode: postScan.data.reasons[0].code,
      reasonTitle: postScan.data.reasons[0].title,
      customMessage: 'Near main gate',
      senderPhone: '9888777666',
    },
  });
  assert.equal(pubAlert.status, 201);
  assert.equal(pubAlert.data.success, true);
  assert.equal(pubAlert.data.smsDispatched, true);
  assert.equal(pubAlert.data.alert.vehicle_no, undefined);

  const pubCall = await req('/api/public/qr/8801/call', {
    method: 'POST',
    body: { caller_phone: '9888777666' },
  });
  assert.equal(pubCall.status, 200);
  assert.equal(pubCall.data.call.provider, 'exotel');

  const deact = await req('/api/qr/8801/deactivate', {
    method: 'PATCH',
    token: admin.token,
  });
  assert.equal(deact.status, 200);
  assert.equal(deact.data.sticker.status, 'deactivated');

  const deactivatedPublic = await req('/api/public/qr/8801');
  assert.equal(deactivatedPublic.status, 200);
  assert.equal(deactivatedPublic.data.accessible, false);
  assert.equal(deactivatedPublic.data.status, 'deactivated');

  const activeSibling = await req('/api/public/qr/8802');
  assert.equal(activeSibling.status, 200);
  assert.equal(activeSibling.data.status, 'active');
  assert.equal(activeSibling.data.call_only, true);
});

test('2. Security Apartment Restriction (QR Scan & Vehicle Search) & Deactivated QR Block', async () => {
  const secA = await login('sec_prestige', 'Security@123');

  const okScan = await req('/api/security/scan/1244', { token: secA.token });
  assert.equal(okScan.status, 200);
  assert.equal(okScan.data.record.vehicle_reg_number, 'KA05ME2097');
  assert.equal(okScan.data.record.customer_phone, '9123456789');

  const okVehicle = await req('/api/security/vehicle/KA01BD7177', { token: secA.token });
  assert.equal(okVehicle.status, 200);
  assert.equal(okVehicle.data.record.sticker_id, '1243');

  const blockedScan = await req('/api/security/scan/2001', { token: secA.token });
  assert.equal(blockedScan.status, 403);
  assert.equal(blockedScan.data.error, UNAUTHORIZED_APARTMENT_ERROR);

  const blockedVehicle = await req('/api/security/vehicle/KA03AB4512', { token: secA.token });
  assert.equal(blockedVehicle.status, 403);
  assert.equal(blockedVehicle.data.error, UNAUTHORIZED_APARTMENT_ERROR);

  const blockedDeactivated = await req('/api/security/scan/1247', { token: secA.token });
  assert.equal(blockedDeactivated.status, 403);
  assert.equal(blockedDeactivated.data.record, undefined);
});

test('3. Security Exotel Calls, SOS Alert Creation, Status Flow & Role-Scoped Visibility', async () => {
  const admin = await login('superadmin', 'Admin@123');
  const mgrA = await login('manager_prestige', 'Manager@123');
  const secA = await login('sec_prestige', 'Security@123');

  const callCust = await req('/api/calls/exotel', {
    method: 'POST',
    token: secA.token,
    body: { sticker_id: '1244', target_type: 'customer' },
  });
  assert.equal(callCust.status, 200);
  assert.equal(callCust.data.call.caller_phone, '9800000021');

  const callEmg = await req('/api/calls/exotel', {
    method: 'POST',
    token: secA.token,
    body: { sticker_id: '1244', target_type: 'emergency_contact' },
  });
  assert.equal(callEmg.status, 200);

  const blockedCall = await req('/api/calls/exotel', {
    method: 'POST',
    token: secA.token,
    body: { sticker_id: '2001', target_type: 'customer' },
  });
  assert.equal(blockedCall.status, 403);

  const sosCreate = await req('/api/sos', {
    method: 'POST',
    token: secA.token,
    body: { sticker_id: '1244', alert_type: 'fire', notes: 'Smoke near B1' },
  });
  assert.equal(sosCreate.status, 201);
  assert.equal(sosCreate.data.alert.status, 'New');

  const mgrAlerts = await req('/api/sos', { token: mgrA.token });
  assert.equal(mgrAlerts.status, 200);
  assert.ok(mgrAlerts.data.alerts.every((a) => a.apartment_id === 1));
  assert.ok(mgrAlerts.data.alerts.some((a) => a.alert_code === sosCreate.data.alert.alert_code));

  const adminAlerts = await req('/api/sos', { token: admin.token });
  assert.equal(adminAlerts.status, 200);
  assert.ok(adminAlerts.data.alerts.some((a) => a.apartment_id === 1));
  assert.ok(adminAlerts.data.alerts.some((a) => a.apartment_id === 2));

  const ack = await req(`/api/sos/${sosCreate.data.alert.id}/status`, {
    method: 'PATCH',
    token: mgrA.token,
    body: { status: 'Acknowledged' },
  });
  assert.equal(ack.status, 200);
  assert.equal(ack.data.alert.status, 'Acknowledged');

  const res = await req(`/api/sos/${sosCreate.data.alert.id}/status`, {
    method: 'PATCH',
    token: mgrA.token,
    body: { status: 'Resolved' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.alert.status, 'Resolved');

  const forbiddenQr = await req('/api/qr/1244/deactivate', { method: 'PATCH', token: mgrA.token });
  assert.equal(forbiddenQr.status, 403);
  const forbiddenUserCreate = await req('/api/admin/users', {
    method: 'POST',
    token: mgrA.token,
    body: { username: 'x', full_name: 'x', password: 'Password@1', role_key: 'security', apartment_id: 1 },
  });
  assert.equal(forbiddenUserCreate.status, 403);

  // Verify Call Logs sorting (latest first), duration_seconds presence, and apartment/status/date filters
  const allLogsRes = await req('/api/calls/logs', { token: admin.token });
  assert.equal(allLogsRes.status, 200);
  assert.ok(allLogsRes.data.logs.length >= 2);
  assert.ok(allLogsRes.data.logs[0].id >= allLogsRes.data.logs[1].id);
  assert.ok('duration_seconds' in allLogsRes.data.logs[0]);

  const apt1Logs = await req('/api/calls/logs?apartment_id=1&status=initiated', { token: admin.token });
  assert.equal(apt1Logs.status, 200);
  assert.ok(apt1Logs.data.logs.every((l) => l.apartment_id === 1 && String(l.status).toLowerCase() === 'initiated'));

  const futureDateLogs = await req('/api/calls/logs?from_date=2099-01-01&to_date=2099-01-02', { token: admin.token });
  assert.equal(futureDateLogs.status, 200);
  assert.equal(futureDateLogs.data.logs.length, 0);
});

test('4. Super Admin Full User Access Control: Dashboards, Removing Permissions, Password Change & Reassign', async () => {
  const admin = await login('superadmin', 'Admin@123');

  const rolesRes = await req('/api/admin/roles', { token: admin.token });
  const secRole = rolesRes.data.roles.find((r) => r.key === 'security');

  const createdUser = await req('/api/admin/users', {
    method: 'POST',
    token: admin.token,
    body: {
      username: 'sec_custom_test',
      full_name: 'Test Guard',
      phone: '9777666555',
      password: 'OldPassword@1',
      role_id: secRole.id,
      apartment_id: 1,
    },
  });
  assert.equal(createdUser.status, 201);
  const userId = createdUser.data.user.id;

  const pwdChange = await req(`/api/admin/users/${userId}/change-password`, {
    method: 'POST',
    token: admin.token,
    body: { new_password: 'NewPassword@9' },
  });
  assert.equal(pwdChange.status, 200);

  const guardSession = await login('sec_custom_test', 'NewPassword@9');
  assert.ok(guardSession.user.permissions.includes('security.search_vehicle'));

  const updatePerms = await req(`/api/admin/users/${userId}`, {
    method: 'PATCH',
    token: admin.token,
    body: {
      overrides: [
        { permission_key: 'security.search_vehicle', effect: 'deny' },
        { permission_key: 'dashboard.apartment_manager', effect: 'allow' },
      ],
    },
  });
  assert.equal(updatePerms.status, 200);
  assert.ok(!updatePerms.data.user.permissions.includes('security.search_vehicle'));
  assert.ok(updatePerms.data.user.permissions.includes('dashboard.apartment_manager'));

  const blockedSearch = await req('/api/security/vehicle/KA05ME2097', { token: guardSession.token });
  assert.equal(blockedSearch.status, 403);

  const allowedScan = await req('/api/security/scan/1244', { token: guardSession.token });
  assert.equal(allowedScan.status, 200);

  const suspend = await req(`/api/admin/users/${userId}`, {
    method: 'PATCH',
    token: admin.token,
    body: { is_active: false },
  });
  assert.equal(suspend.status, 200);

  const blockedSuspended = await req('/api/security/scan/1244', { token: guardSession.token });
  assert.equal(blockedSuspended.status, 403);

  const reassign = await req('/api/qr/1247/reassign', {
    method: 'POST',
    token: admin.token,
    body: {
      full_name: 'Neha Verma',
      phone: '9666555444',
      emergency_contact: '9555444333',
      apartment_id: 2,
      block: 'T2',
      flat_number: '601',
      vehicle_reg_number: 'KA02NN7788',
      vehicle_make: 'Volkswagen',
      vehicle_model: 'Virtus',
    },
  });
  assert.equal(reassign.status, 200);
  assert.equal(reassign.data.sticker.status, 'active');
  assert.equal(reassign.data.sticker.vehicle_reg_number, 'KA02NN7788');
});

test('5. Customer Order Placement Auth Gate, Private Tracking & Live Dashboard Status Sync', async () => {
  // 1) Unsigned visitors cannot place orders or track orders
  const unauthOrder = await req('/api/payments/create-order', {
    method: 'POST',
    body: {
      name: 'Rahul Test',
      phone: '9876501234',
      vehicleNo: 'MH01PO0987',
      address: '201 3rd cross benguluru 560001',
      quantity: 1,
    },
  });
  assert.equal(unauthOrder.status, 401);

  const unauthTrack = await req('/api/customer/orders/track/CF-123456');
  assert.equal(unauthTrack.status, 401);

  // 2) Customer 1 signs in via OTP + register-profile
  const custOtp = await req('/api/customer/auth/send-otp', {
    method: 'POST',
    body: { phone: '9876501234' },
  });
  assert.equal(custOtp.status, 200);
  assert.ok(custOtp.data.demo_otp);

  const custVer = await req('/api/customer/auth/verify-otp', {
    method: 'POST',
    body: { phone: '9876501234', otp: custOtp.data.demo_otp },
  });
  assert.equal(custVer.status, 200);

  const badEmailReg = await req('/api/customer/auth/register-profile', {
    method: 'POST',
    body: { phone: '9876501234', name: 'Rahul Test', city: 'Hyderabad', email: 'test@gmail.con' },
  });
  assert.equal(badEmailReg.status, 400);

  const reg1 = await req('/api/customer/auth/register-profile', {
    method: 'POST',
    body: { phone: '9876501234', name: 'Rahul Test', city: 'Hyderabad', email: 'rahul@test.com' },
  });
  assert.equal(reg1.status, 200);
  assert.equal(reg1.data.customer.city, 'Hyderabad');
  const cust1Token = reg1.data.token;
  assert.ok(cust1Token);

  // 3) Signed-in Customer 1 creates & verifies Razorpay order (without needing vehicleNo upfront)
  const created = await req('/api/payments/create-order', {
    method: 'POST',
    token: cust1Token,
    body: {
      name: 'Rahul Test',
      phone: '9876501234',
      email: 'rahul@test.com',
      address: '201 3rd cross benguluru 560001',
      quantity: 2,
    },
  });
  assert.equal(created.status, 200);
  assert.ok(created.data.orderId);

  const sigSecret = process.env.RAZORPAY_KEY_SECRET || '';
  const testPaymentId = 'pay_test_sync_001';
  const rzpSig = sigSecret
    ? crypto.createHmac('sha256', sigSecret).update(`${created.data.orderId}|${testPaymentId}`).digest('hex')
    : '';

  const verified = await req('/api/payments/verify', {
    method: 'POST',
    token: cust1Token,
    body: {
      razorpay_order_id: created.data.orderId,
      razorpay_payment_id: testPaymentId,
      razorpay_signature: rzpSig,
      name: 'Rahul Test',
      phone: '9876501234',
      email: 'rahul@test.com',
      address: '201 3rd cross benguluru 560001',
      quantity: 2,
    },
  });
  assert.equal(verified.status, 200);
  assert.equal(verified.data.success, true);
  const placedOrder = verified.data.order;
  assert.equal(placedOrder.status, 'Confirmed');

  // 4) Customer 2 cannot track Customer 1's order
  const reg2 = await req('/api/customer/auth/register-profile', {
    method: 'POST',
    body: { phone: '9988776600', name: 'Other Customer', city: 'Mumbai' },
  });
  assert.equal(reg2.status, 200);
  const blockedOtherTrack = await req(`/api/customer/orders/track/${placedOrder.orderId}`, {
    token: reg2.data.token,
  });
  assert.equal(blockedOtherTrack.status, 404);

  // 5) Admin-authorised updates persist production, dispatch & delivery statuses (unauthenticated PATCH blocked)
  const unauthPatch = await req(`/api/customer/orders/${placedOrder.id}/status`, {
    method: 'PATCH',
    body: { status: 'Dispatched' },
  });
  assert.equal(unauthPatch.status, 401);

  const admin = await login('superadmin', 'Admin@123');

  // Verify multi-sticker website order allocates 6-digit serials WITHOUT auto-linking vehicle before customer activation, and records qr_batches series
  assert.equal(Array.isArray(placedOrder.serialNumbers), true);
  assert.equal(placedOrder.serialNumbers.length, 2);
  assert.match(placedOrder.serialNumbers[0], /^CF-WEB-\d{6}$/);
  assert.match(placedOrder.serialNumbers[1], /^CF-WEB-\d{6}$/);

  const seriesStickersRes = await req(`/api/qr?search=${encodeURIComponent(placedOrder.orderId)}`, {
    token: admin.token,
  });
  assert.equal(seriesStickersRes.status, 200);
  assert.equal(seriesStickersRes.data.stickers.length, 2);
  for (const st of seriesStickersRes.data.stickers) {
    assert.match(st.sticker_id, /^CF-WEB-\d{6}$/);
    assert.equal(st.vehicle_reg_number, '');
    assert.equal(st.batch_code, placedOrder.orderId);
    assert.equal(st.status, 'pending_registration');
  }

  // Alias lookup compatibility: 4-digit form resolves the 6-digit tag on public scan
  const fourDigitAlias = placedOrder.serialNumbers[0].replace(/-00(\d{4})$/, '-$1');
  const aliasScan = await req(`/api/public/qr/${encodeURIComponent(fourDigitAlias)}`);
  assert.equal(aliasScan.status, 200);
  assert.equal(aliasScan.data.sticker_id, placedOrder.serialNumbers[0]);

  const batchListRes = await req(`/api/qr/batches?search=${encodeURIComponent(placedOrder.orderId)}`, {
    token: admin.token,
  });
  assert.equal(batchListRes.status, 200);
  assert.equal(batchListRes.data.batches.length, 1);
  const webBatch = batchListRes.data.batches[0];
  assert.equal(webBatch.batch_code, placedOrder.orderId);
  assert.equal(webBatch.source, 'website_order');
  assert.equal(Number(webBatch.quantity), 2);
  assert.equal(webBatch.start_serial, placedOrder.serialNumbers[0]);
  assert.equal(webBatch.end_serial, placedOrder.serialNumbers[1]);

  const batchStickersRes = await req(`/api/qr/batches/${webBatch.id}/stickers`, {
    token: admin.token,
  });
  assert.equal(batchStickersRes.status, 200);
  assert.equal(batchStickersRes.data.stickers.length, 2);
  assert.ok(batchStickersRes.data.stickers.every((s) => s.vehicle_reg_number === '' && s.data_url));

  for (const st of ['Printed', 'Dispatched', 'Out for Delivery', 'Delivered']) {
    const patchRes = await req(`/api/customer/orders/${placedOrder.id}/status`, {
      method: 'PATCH',
      token: admin.token,
      body: st === 'Dispatched' ? { status: st, trackingNumber: 'AWB-BLUE-9988' } : { status: st },
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.order.status, st);
  }

  // Mobile number tracking & invalid Order ID both return 404 (Order ID only)
  const phoneTrack = await req('/api/customer/orders/track/9876501234', { token: cust1Token });
  assert.equal(phoneTrack.status, 404);
  const badOrderTrack = await req('/api/customer/orders/track/CF-999999', { token: cust1Token });
  assert.equal(badOrderTrack.status, 404);

  // 6) Updated status & tracking number reflect immediately in Customer 1's account (/orders/my, /auth/me, /track)
  const myOrders = await req('/api/customer/orders/my', { token: cust1Token });
  assert.equal(myOrders.status, 200);
  assert.equal(myOrders.data.orders.length, 1);
  assert.equal(myOrders.data.orders[0].status, 'Delivered');
  assert.equal(myOrders.data.orders[0].trackingNumber, 'AWB-BLUE-9988');

  const meRes = await req('/api/customer/auth/me', { token: cust1Token });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.data.customer.orders[0].status, 'Delivered');
  assert.equal(meRes.data.customer.orders[0].trackingNumber, 'AWB-BLUE-9988');

  const trackOwn = await req(`/api/customer/orders/track/${placedOrder.orderId}`, { token: cust1Token });
  assert.equal(trackOwn.status, 200);
  assert.equal(trackOwn.data.order.status, 'Delivered');
  assert.equal(trackOwn.data.order.trackingNumber, 'AWB-BLUE-9988');

  // 7) Account Deletion: invalidates session, disables linked tags safely (unclaimable), anonymises PII, allows re-registration
  const genTag = await req('/api/qr/generate', {
    method: 'POST',
    token: admin.token,
    body: { sticker_id: '8899' },
  });
  assert.equal(genTag.status, 201);

  const actTag = await req('/api/customer/qr/activate', {
    method: 'POST',
    token: cust1Token,
    body: {
      tagId: '8899',
      ownerPhone: '9876501234',
      ownerName: 'Rahul Test',
      vehicleNo: 'MH01PO0987',
      vehicleMake: 'Hyundai',
      vehicleModel: 'Creta',
      apartmentId: 1,
    },
  });
  assert.equal(actTag.status, 200);

  const delAcc = await req('/api/customer/auth/delete-account', {
    method: 'DELETE',
    token: cust1Token,
  });
  assert.equal(delAcc.status, 200);

  // Old JWT is immediately rejected on auth & orders
  const staleMe = await req('/api/customer/auth/me', { token: cust1Token });
  assert.equal(staleMe.status, 401);
  const staleOrders = await req('/api/customer/orders/my', { token: cust1Token });
  assert.equal(staleOrders.status, 401);

  // Previously linked tag is deactivated (cannot be scanned for deleted user or claimed by unauthorised user)
  const checkTagAfterDel = await req('/api/public/qr/8899');
  assert.equal(checkTagAfterDel.status, 200);
  assert.equal(checkTagAfterDel.data.status, 'deactivated');
  assert.equal(checkTagAfterDel.data.requires_registration, false);

  // Same mobile number can cleanly re-register as a fresh new user
  const reOtp = await req('/api/customer/auth/send-otp', {
    method: 'POST',
    body: { phone: '9876501234' },
  });
  assert.equal(reOtp.status, 200);
  const reVer = await req('/api/customer/auth/verify-otp', {
    method: 'POST',
    body: { phone: '9876501234', otp: reOtp.data.demo_otp },
  });
  assert.equal(reVer.status, 200);
  assert.equal(reVer.data.isNewUser, true);
});

test('6. Security Person Dynamic Nearby Police & Fire Station Numbers', async () => {
  const admin = await login('superadmin', 'Admin@123');
  const usersRes = await req('/api/admin/users', { token: admin.token });
  assert.equal(usersRes.status, 200);
  const secUser = usersRes.data.users.find((u) => u.username === 'sec_prestige');
  assert.ok(secUser, 'Expected seeded sec_prestige account');

  const invalidRes = await req(`/api/admin/users/${secUser.id}/emergency-stations`, {
    method: 'PUT',
    token: admin.token,
    body: {
      emergency_stations: [{ type: 'police', station_name: 'HSR Station', phone: '12' }],
    },
  });
  assert.equal(invalidRes.status, 400);

  const saveRes = await req(`/api/admin/users/${secUser.id}/emergency-stations`, {
    method: 'PUT',
    token: admin.token,
    body: {
      emergency_stations: [
        { type: 'police', station_name: 'HSR Layout Police Station', phone: '080-22943456' },
        { type: 'fire', station_name: 'Koramangala Fire Station', phone: '101' },
      ],
    },
  });
  assert.equal(saveRes.status, 200);
  assert.equal(saveRes.data.user.emergency_stations.length, 2);
  assert.deepEqual(saveRes.data.user.emergency_stations[0], {
    type: 'police',
    station_name: 'HSR Layout Police Station',
    phone: '08022943456',
  });
  assert.deepEqual(saveRes.data.user.emergency_stations[1], {
    type: 'fire',
    station_name: 'Koramangala Fire Station',
    phone: '101',
  });

  // Verify the Security Officer receives their configured stations on /api/auth/me
  const secSession = await login('sec_prestige', 'Security@123');
  const meRes = await req('/api/auth/me', { token: secSession.token });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.data.user.emergency_stations.length, 2);
  assert.equal(meRes.data.user.emergency_stations[0].phone, '08022943456');

  // Verify Super Admin scan returns security_contacts containing sec_prestige's stations
  const scanRes = await req('/api/security/scan/1244', { token: admin.token });
  assert.equal(scanRes.status, 200);
  assert.ok(Array.isArray(scanRes.data.record.security_contacts));
  assert.ok(scanRes.data.record.security_contacts.some((c) => c.username === 'sec_prestige'));
});

test('7. Per-Sticker Masked Calling & Emergency Alert Toggles Work Independently', async () => {
  const admin = await login('superadmin', 'Admin@123');
  const gen1 = await req('/api/qr/generate', { method: 'POST', token: admin.token, body: { sticker_id: 'CF-APT-900001' } });
  const gen2 = await req('/api/qr/generate', { method: 'POST', token: admin.token, body: { sticker_id: 'CF-APT-900002' } });
  assert.equal(gen1.status, 201);
  assert.equal(gen2.status, 201);

  const otpRes = await req('/api/customer/auth/send-otp', { method: 'POST', body: { phone: '9888001122' } });
  assert.equal(otpRes.status, 200);
  const verRes = await req('/api/customer/auth/verify-otp', {
    method: 'POST',
    body: { phone: '9888001122', otp: otpRes.data.demo_otp },
  });
  assert.equal(verRes.status, 200);
  const regRes = await req('/api/customer/auth/register-profile', {
    method: 'POST',
    body: { phone: '9888001122', name: 'Two Car Owner', city: 'Bengaluru' },
  });
  assert.equal(regRes.status, 200);
  const custToken = regRes.data.token;

  const act1 = await req('/api/customer/qr/activate', {
    method: 'POST',
    token: custToken,
    body: {
      tagId: 'CF-APT-900001',
      ownerPhone: '9888001122',
      ownerName: 'Two Car Owner',
      vehicleNo: 'KA01AA1111',
      vehicleMake: 'Hyundai',
      apartmentId: 1,
    },
  });
  const act2 = await req('/api/customer/qr/activate', {
    method: 'POST',
    token: custToken,
    body: {
      tagId: 'CF-APT-900002',
      ownerPhone: '9888001122',
      ownerName: 'Two Car Owner',
      vehicleNo: 'KA01BB2222',
      vehicleMake: 'Honda',
      apartmentId: 1,
    },
  });
  assert.equal(act1.status, 200);
  assert.equal(act2.status, 200);

  // Turn off Call Forwarding ONLY on CF-APT-900001
  const pref1 = await req('/api/customer/tags/CF-APT-900001/preferences', {
    method: 'PATCH',
    token: custToken,
    body: { call_forwarding_enabled: false, towing_alerts_enabled: true },
  });
  assert.equal(pref1.status, 200);
  assert.equal(pref1.data.call_forwarding_enabled, false);
  assert.equal(pref1.data.towing_alerts_enabled, true);

  // Turn off Towing Alerts ONLY on CF-APT-900002
  const pref2 = await req('/api/customer/tags/CF-APT-900002/preferences', {
    method: 'PATCH',
    token: custToken,
    body: { call_forwarding_enabled: true, towing_alerts_enabled: false },
  });
  assert.equal(pref2.status, 200);
  assert.equal(pref2.data.call_forwarding_enabled, true);
  assert.equal(pref2.data.towing_alerts_enabled, false);

  // Customer /auth/me reflects distinct flags on each vehicle tag
  const me = await req('/api/customer/auth/me', { token: custToken });
  const t1 = me.data.customer.vehicles.find((v) => v.tag_id === 'CF-APT-900001');
  const t2 = me.data.customer.vehicles.find((v) => v.tag_id === 'CF-APT-900002');
  assert.equal(t1.call_forwarding_enabled, false);
  assert.equal(t1.towing_alerts_enabled, true);
  assert.equal(t2.call_forwarding_enabled, true);
  assert.equal(t2.towing_alerts_enabled, false);

  // Public scan & actions enforce each sticker independently
  const scan1 = await req('/api/public/qr/CF-APT-900001');
  assert.equal(scan1.data.call_forwarding_enabled, false);
  assert.equal(scan1.data.towing_alerts_enabled, true);

  const scan2 = await req('/api/public/qr/CF-APT-900002');
  assert.equal(scan2.data.call_forwarding_enabled, true);
  assert.equal(scan2.data.towing_alerts_enabled, false);

  const callBlocked1 = await req('/api/public/qr/CF-APT-900001/call', {
    method: 'POST',
    body: { caller_phone: '9911223344' },
  });
  assert.equal(callBlocked1.status, 403);

  const callOk2 = await req('/api/public/qr/CF-APT-900002/call', {
    method: 'POST',
    body: { caller_phone: '9911223344' },
  });
  assert.equal(callOk2.status, 200);

  const alertBlocked2 = await req('/api/public/alerts', {
    method: 'POST',
    body: { stickerId: 'CF-APT-900002', reasonCode: 'NO_PARKING' },
  });
  assert.equal(alertBlocked2.status, 403);

  const alertOk1 = await req('/api/public/alerts', {
    method: 'POST',
    body: { stickerId: 'CF-APT-900001', reasonCode: 'NO_PARKING' },
  });
  assert.equal(alertOk1.status, 201);
});

test('8. Website Orders ON/OFF Toggle & Dynamic Out-of-Stock Popup Enforcement', async () => {
  const admin = await login('superadmin', 'Admin@123');
  const otpRes = await req('/api/customer/auth/send-otp', { method: 'POST', body: { phone: '9777112233' } });
  const verRes = await req('/api/customer/auth/verify-otp', {
    method: 'POST',
    body: { phone: '9777112233', otp: otpRes.data.demo_otp },
  });
  const regRes = await req('/api/customer/auth/register-profile', {
    method: 'POST',
    body: { phone: '9777112233', name: 'Pause Test', city: 'Hyderabad' },
  });
  const custToken = regRes.data.token;

  // Unauthenticated PUT rejected
  const unauthSave = await req('/api/settings/website-orders', {
    method: 'PUT',
    body: { orders_enabled: false },
  });
  assert.equal(unauthSave.status, 401);

  // Admin disables website orders with custom popup message
  const pauseRes = await req('/api/settings/website-orders', {
    method: 'PUT',
    token: admin.token,
    body: {
      orders_enabled: false,
      popup_badge: 'OUT OF STOCK',
      popup_title: 'Sorry, Temporarily Out of Stock',
      popup_message: 'Fresh sticker stock arrives on Monday.',
      popup_note: 'Existing stickers keep working.',
      cta_text: 'Understood',
    },
  });
  assert.equal(pauseRes.status, 200);
  assert.equal(pauseRes.data.orders_enabled, false);

  // Public GET exposes dynamic popup config
  const pubGet = await req('/api/settings/website-orders');
  assert.equal(pubGet.status, 200);
  assert.equal(pubGet.data.orders_enabled, false);
  assert.equal(pubGet.data.popup_title, 'Sorry, Temporarily Out of Stock');
  assert.equal(pubGet.data.cta_text, 'Understood');

  // Order creation is blocked with 403 + WEBSITE_ORDERS_DISABLED popup payload
  const blockedOrder = await req('/api/payments/create-order', {
    method: 'POST',
    token: custToken,
    body: {
      name: 'Pause Test',
      phone: '9777112233',
      address: '101 Jubilee Hills Hyderabad 500033',
      quantity: 1,
    },
  });
  assert.equal(blockedOrder.status, 403);
  assert.equal(blockedOrder.data.code, 'WEBSITE_ORDERS_DISABLED');
  assert.equal(blockedOrder.data.popup.popup_message, 'Fresh sticker stock arrives on Monday.');

  // Admin re-enables website orders -> checkout works again
  const resumeRes = await req('/api/settings/website-orders', {
    method: 'PUT',
    token: admin.token,
    body: { orders_enabled: true },
  });
  assert.equal(resumeRes.status, 200);
  assert.equal(resumeRes.data.orders_enabled, true);

  const okOrder = await req('/api/payments/create-order', {
    method: 'POST',
    token: custToken,
    body: {
      name: 'Pause Test',
      phone: '9777112233',
      address: '101 Jubilee Hills Hyderabad 500033',
      quantity: 1,
    },
  });
  assert.equal(okOrder.status, 200);
  assert.ok(okOrder.data.orderId);
});

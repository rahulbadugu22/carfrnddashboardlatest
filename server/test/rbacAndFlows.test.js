import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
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
  process.env.OTP_SANDBOX_MODE = 'true';
  process.env.EXOTEL_SANDBOX_MODE = 'true';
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

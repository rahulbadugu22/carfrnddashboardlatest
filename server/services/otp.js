import crypto from 'node:crypto';
import { normalizePhone } from '../utils/helpers.js';

export async function createRegistrationOtp(db, stickerId, phone, payload) {
  const normalizedPhone = normalizePhone(phone);
  const expirySeconds = Math.max(30, Number(process.env.OTP_EXPIRY_SECONDS || 120));
  const cooldownSeconds = Math.max(5, Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 30));

  const latestOtp = (
    await db.query(
      `SELECT id, created_at, expires_at
       FROM otp_verifications
       WHERE sticker_id = $1 AND phone = $2 AND verified_at IS NULL
       ORDER BY id DESC LIMIT 1`,
      [stickerId, normalizedPhone]
    )
  ).rows[0];

  if (latestOtp?.created_at) {
    const elapsedMs = Date.now() - new Date(latestOtp.created_at).getTime();
    const cooldownMs = cooldownSeconds * 1000;
    if (elapsedMs >= 0 && elapsedMs < cooldownMs) {
      const retryAfterSeconds = Math.max(1, Math.ceil((cooldownMs - elapsedMs) / 1000));
      const err = new Error(`Please wait ${retryAfterSeconds}s before requesting another OTP.`);
      err.statusCode = 429;
      err.code = 'OTP_COOLDOWN';
      err.retryAfterSeconds = retryAfterSeconds;
      throw err;
    }
  }

  const otpCode = String(crypto.randomInt(100000, 999999));
  const expiresAt = new Date(Date.now() + expirySeconds * 1000).toISOString();

  await db.query(
    `DELETE FROM otp_verifications WHERE sticker_id = $1 AND phone = $2 AND verified_at IS NULL`,
    [stickerId, normalizedPhone]
  );

  const insertRes = await db.query(
    `INSERT INTO otp_verifications (sticker_id, phone, otp_code, payload_json, expires_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [stickerId, normalizedPhone, otpCode, JSON.stringify(payload), expiresAt]
  );

  const sandboxMode = process.env.OTP_SANDBOX_MODE !== 'false' || !process.env.MSG91_AUTH_KEY;

  if (!sandboxMode) {
    const authKey = process.env.MSG91_AUTH_KEY.trim();
    const senderId = (process.env.MSG91_SENDER_ID || 'CAFRNS').trim();
    const dltTeId = (process.env.MSG91_DLT_TE_ID || '1077481800023474584').trim();
    const formattedPhone = normalizedPhone.length === 10 ? `91${normalizedPhone}` : normalizedPhone;
    const smsMessage = `Your CarFrnd verification OTP is ${otpCode}. Use this OTP to verify your mobile number and complete your CarFrnd account verification. It is valid for 5 minutes. Please do not share this OTP with anyone.`;

    await fetch('https://api.msg91.com/api/v2/sendsms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', authkey: authKey },
      body: JSON.stringify({
        sender: senderId,
        route: '4',
        country: '91',
        DLT_TE_ID: dltTeId,
        sms: [{ message: smsMessage, to: [formattedPhone] }],
      }),
    }).catch((err) => console.warn('MSG91 QR registration OTP error:', err.message));
  }

  return {
    otp_id: insertRes.rows[0].id,
    phone: normalizedPhone,
    expires_at: expiresAt,
    expires_in_seconds: expirySeconds,
    resend_after_seconds: cooldownSeconds,
    sandbox_mode: sandboxMode,
    ...(sandboxMode ? { demo_otp: otpCode } : {}),
  };
}

export async function verifyRegistrationOtp(db, stickerId, phone, otpCode) {
  const normalizedPhone = normalizePhone(phone);
  const recordRes = await db.query(
    `SELECT * FROM otp_verifications
     WHERE sticker_id = $1 AND phone = $2 AND verified_at IS NULL
     ORDER BY id DESC LIMIT 1`,
    [stickerId, normalizedPhone]
  );

  const record = recordRes.rows[0];
  if (!record) {
    return { ok: false, error: 'No active OTP found for this sticker and mobile number. Please request a new OTP.' };
  }

  if (new Date(record.expires_at).getTime() < Date.now()) {
    return { ok: false, error: 'OTP has expired. Please request a new OTP.' };
  }

  if (record.attempts >= 5) {
    return { ok: false, error: 'Too many invalid OTP attempts. Please request a new OTP.' };
  }

  if (String(otpCode).trim() !== record.otp_code) {
    await db.query(`UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = $1`, [record.id]);
    return { ok: false, error: 'Invalid OTP code. Please check and try again.' };
  }

  await db.query(`UPDATE otp_verifications SET verified_at = NOW() WHERE id = $1`, [record.id]);

  return {
    ok: true,
    payload: typeof record.payload_json === 'string' ? JSON.parse(record.payload_json) : record.payload_json,
  };
}

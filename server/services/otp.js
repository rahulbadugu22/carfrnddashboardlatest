import crypto from 'node:crypto';
import { normalizePhone } from '../utils/helpers.js';

export async function createRegistrationOtp(db, stickerId, phone, payload) {
  const normalizedPhone = normalizePhone(phone);
  const expirySeconds = Math.max(60, Number(process.env.OTP_EXPIRY_SECONDS || 300)); // 5 minutes
  const cooldownSeconds = Math.max(5, Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 30));
  const maxResendsPerOtp = Math.max(1, Number(process.env.OTP_MAX_RESENDS || 3));
  const hourlyLimit = Math.max(4, Number(process.env.OTP_HOURLY_SMS_LIMIT || 8));
  const hourlyCooldownSeconds = Math.max(60, Number(process.env.OTP_HOURLY_COOLDOWN_SECONDS || 300));

  const formatWait = (sec) => {
    const s = Math.max(1, Math.ceil(sec));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
  };

  const hourlyRes = await db.query(
    `SELECT COUNT(*)::int AS cnt, MAX(created_at) AS latest_at
     FROM otp_sms_logs
     WHERE phone = $1 AND created_at > NOW() - INTERVAL '60 minutes'`,
    [normalizedPhone]
  );
  const hourlyCount = Number(hourlyRes.rows[0]?.cnt || 0);
  const latestSmsAt = hourlyRes.rows[0]?.latest_at ? new Date(hourlyRes.rows[0].latest_at).getTime() : 0;
  if (hourlyCount >= hourlyLimit && latestSmsAt > 0) {
    const elapsedSinceLast = Math.floor((Date.now() - latestSmsAt) / 1000);
    if (elapsedSinceLast < hourlyCooldownSeconds) {
      const retryAfterSeconds = Math.max(1, hourlyCooldownSeconds - elapsedSinceLast);
      const err = new Error(
        `Too many OTP requests right now. Please wait ${formatWait(retryAfterSeconds)} before requesting another OTP.`
      );
      err.statusCode = 429;
      err.code = 'OTP_HOURLY_LIMIT';
      err.retryAfterSeconds = retryAfterSeconds;
      throw err;
    }
  }

  const latestOtp = (
    await db.query(
      `SELECT id, otp_code, resend_count, COALESCE(last_sent_at, created_at) AS last_sent_at, expires_at
       FROM otp_verifications
       WHERE sticker_id = $1 AND phone = $2 AND verified_at IS NULL
       ORDER BY id DESC LIMIT 1`,
      [stickerId, normalizedPhone]
    )
  ).rows[0];

  const nowMs = Date.now();
  const isLatestStillValid = Boolean(latestOtp && new Date(latestOtp.expires_at).getTime() > nowMs);

  if (latestOtp?.last_sent_at) {
    const elapsedMs = nowMs - new Date(latestOtp.last_sent_at).getTime();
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

  let otpCode;
  let expiresAt;
  let otpId;
  let resendCount = 0;
  let remainingValiditySeconds = expirySeconds;

  if (isLatestStillValid) {
    const currentResends = Number(latestOtp.resend_count || 0);
    if (currentResends >= maxResendsPerOtp) {
      const retryAfterSeconds = Math.max(1, Math.ceil((new Date(latestOtp.expires_at).getTime() - nowMs) / 1000));
      const err = new Error(
        `Maximum ${maxResendsPerOtp} resends reached for this OTP. Please wait ${formatWait(retryAfterSeconds)} to request a new code.`
      );
      err.statusCode = 429;
      err.code = 'OTP_MAX_RESENDS';
      err.retryAfterSeconds = retryAfterSeconds;
      throw err;
    }

    otpCode = latestOtp.otp_code;
    expiresAt = new Date(latestOtp.expires_at).toISOString();
    resendCount = currentResends + 1;
    otpId = latestOtp.id;
    remainingValiditySeconds = Math.max(1, Math.ceil((new Date(expiresAt).getTime() - nowMs) / 1000));

    await db.query(
      `UPDATE otp_verifications SET payload_json = $1, resend_count = $2, last_sent_at = NOW() WHERE id = $3`,
      [JSON.stringify(payload), resendCount, otpId]
    );
  } else {
    otpCode = String(crypto.randomInt(100000, 999999));
    expiresAt = new Date(nowMs + expirySeconds * 1000).toISOString();

    await db.query(
      `DELETE FROM otp_verifications WHERE sticker_id = $1 AND phone = $2 AND verified_at IS NULL`,
      [stickerId, normalizedPhone]
    );

    const insertRes = await db.query(
      `INSERT INTO otp_verifications (sticker_id, phone, otp_code, payload_json, expires_at, resend_count, last_sent_at)
       VALUES ($1, $2, $3, $4, $5, 0, NOW())
       RETURNING id`,
      [stickerId, normalizedPhone, otpCode, JSON.stringify(payload), expiresAt]
    );
    otpId = insertRes.rows[0].id;
  }

  await db.query(`INSERT INTO otp_sms_logs (phone, scope) VALUES ($1, $2)`, [normalizedPhone, stickerId]);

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
    otp_id: otpId,
    phone: normalizedPhone,
    expires_at: expiresAt,
    expires_in_seconds: remainingValiditySeconds,
    total_validity_seconds: expirySeconds,
    resend_after_seconds: cooldownSeconds,
    resend_count: resendCount,
    max_resends: maxResendsPerOtp,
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

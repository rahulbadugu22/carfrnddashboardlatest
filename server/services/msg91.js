import crypto from 'node:crypto';

/**
 * MSG91 OTP & DLT Alert Gateway Service
 * Uses DLT-approved templates:
 * - OTP: CARFRND_OTP_VERIFY (template_id: 6ac3b3ba3dd079343d09a862, DLT_TE_ID: 1077481800023474584, sender: CAFRNS)
 * - Parking Alert: CarFrnd_Vehicle_Parking_Alert (template_id: 6ae52bf8a36b3693bc0bce42, DLT_TE_ID: 1077029050081432465, sender: CAFRNS)
 */

export function formatMobile(phone) {
  if (!phone) return '';
  let clean = phone.toString().replace(/\D/g, '');
  if (clean.startsWith('0')) clean = clean.substring(1);
  if (clean.length === 10) return `91${clean}`;
  if (clean.length === 12 && clean.startsWith('91')) return clean;
  return clean;
}

export function normalize10Digit(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

/**
 * Send 4-digit Customer Login / Verification OTP via MSG91 (DLT_TE_ID + Flow v5 fallback)
 * Stores OTP in PostgreSQL `otp_verifications` for reliable multi-request verification.
 */
export async function sendCustomerOtp(db, phone, scope = 'CUSTOMER_AUTH') {
  const clean10 = normalize10Digit(phone);
  const formattedPhone = formatMobile(clean10);
  if (!clean10 || clean10.length !== 10) {
    throw new Error('Please enter a valid 10-digit mobile number');
  }

  const expirySeconds = Math.max(60, Number(process.env.OTP_EXPIRY_SECONDS || 300)); // 5 minutes
  const cooldownSeconds = Math.max(5, Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 30)); // 30s
  const maxResendsPerOtp = Math.max(1, Number(process.env.OTP_MAX_RESENDS || 3));
  const hourlyLimit = Math.max(4, Number(process.env.OTP_HOURLY_SMS_LIMIT || 8));
  const hourlyCooldownSeconds = Math.max(60, Number(process.env.OTP_HOURLY_COOLDOWN_SECONDS || 300)); // 5 min short pause

  const formatWait = (sec) => {
    const s = Math.max(1, Math.ceil(sec));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
  };

  // Hourly abuse protection with short temporary pause (not a long lockout)
  const hourlyRes = await db.query(
    `SELECT COUNT(*)::int AS cnt, MAX(created_at) AS latest_at
     FROM otp_sms_logs
     WHERE phone = $1 AND created_at > NOW() - INTERVAL '60 minutes'`,
    [clean10]
  );
  const hourlyCount = Number(hourlyRes.rows[0]?.cnt || 0);
  const latestSmsAt = hourlyRes.rows[0]?.latest_at ? new Date(hourlyRes.rows[0].latest_at).getTime() : 0;
  if (hourlyCount >= hourlyLimit && latestSmsAt > 0) {
    const elapsedSinceLast = Math.floor((Date.now() - latestSmsAt) / 1000);
    if (elapsedSinceLast < hourlyCooldownSeconds) {
      const retryAfterSeconds = Math.max(1, hourlyCooldownSeconds - elapsedSinceLast);
      const err = new Error(
        `Too many OTP requests right now due to repeated SMS attempts. Please wait ${formatWait(retryAfterSeconds)} before requesting another OTP.`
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
      [scope, clean10]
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
      err.expiresAt = latestOtp.expires_at;
      throw err;
    }
  }

  let generatedOtp;
  let expiresAt;
  let resendCount = 0;
  let remainingValiditySeconds = expirySeconds;
  let reusedExistingOtp = false;

  if (isLatestStillValid) {
    const currentResends = Number(latestOtp.resend_count || 0);
    if (currentResends >= maxResendsPerOtp) {
      const msLeft = new Date(latestOtp.expires_at).getTime() - nowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil(msLeft / 1000));
      const err = new Error(
        `Maximum ${maxResendsPerOtp} resends reached for your active OTP. Please enter your current code or wait ${formatWait(retryAfterSeconds)} to request a new OTP.`
      );
      err.statusCode = 429;
      err.code = 'OTP_MAX_RESENDS';
      err.retryAfterSeconds = retryAfterSeconds;
      err.expiresAt = latestOtp.expires_at;
      throw err;
    }

    // Reuse the SAME valid OTP rather than generating multiple codes
    generatedOtp = latestOtp.otp_code;
    expiresAt = new Date(latestOtp.expires_at).toISOString();
    resendCount = currentResends + 1;
    remainingValiditySeconds = Math.max(1, Math.ceil((new Date(expiresAt).getTime() - nowMs) / 1000));
    reusedExistingOtp = true;

    await db.query(
      `UPDATE otp_verifications SET resend_count = $1, last_sent_at = NOW() WHERE id = $2`,
      [resendCount, latestOtp.id]
    );
  } else {
    const otpLength = Number(process.env.MSG91_OTP_LENGTH || 4);
    const minVal = otpLength === 6 ? 100000 : 1000;
    const maxVal = otpLength === 6 ? 999999 : 9999;
    generatedOtp = String(crypto.randomInt(minVal, maxVal + 1));
    expiresAt = new Date(nowMs + expirySeconds * 1000).toISOString();

    await db.query(
      `DELETE FROM otp_verifications WHERE sticker_id = $1 AND phone = $2 AND verified_at IS NULL`,
      [scope, clean10]
    );
    await db.query(
      `INSERT INTO otp_verifications (sticker_id, phone, otp_code, payload_json, expires_at, resend_count, last_sent_at)
       VALUES ($1, $2, $3, '{}'::jsonb, $4, 0, NOW())`,
      [scope, clean10, generatedOtp, expiresAt]
    );
  }

  await db.query(`INSERT INTO otp_sms_logs (phone, scope) VALUES ($1, $2)`, [clean10, scope]);

  const sandboxMode = process.env.OTP_SANDBOX_MODE === 'true' || !process.env.MSG91_AUTH_KEY;
  const authKey = (process.env.MSG91_AUTH_KEY || '').trim();
  const templateId = (process.env.MSG91_TEMPLATE_ID || '6ac3b3ba3dd079343d09a862').trim();
  const dltTeId = (process.env.MSG91_DLT_TE_ID || '1077481800023474584').trim();
  const senderId = (process.env.MSG91_SENDER_ID || 'CAFRNS').trim();

  // Exact DLT-approved template text matching DLT_TE_ID: 1077481800023474584
  const smsMessage = `Your CarFrnd verification OTP is ${generatedOtp}. Use this OTP to verify your mobile number and complete your CarFrnd account verification. It is valid for 5 minutes. Please do not share this OTP with anyone.`;

  if (sandboxMode) {
    return {
      success: true,
      ok: true,
      sandbox: true,
      message: reusedExistingOtp
        ? `Same verification OTP resent (${resendCount}/${maxResendsPerOtp}). Valid for ${formatWait(remainingValiditySeconds)}.`
        : `OTP sent! Valid for 5 minutes (${expirySeconds}s).`,
      phone: clean10,
      expiresInSeconds: remainingValiditySeconds,
      totalValiditySeconds: expirySeconds,
      resendAfterSeconds: cooldownSeconds,
      resendCount,
      maxResends: maxResendsPerOtp,
      reusedExistingOtp,
      expiresAt,
      demo_otp: generatedOtp,
      devNotice: `[SANDBOX] OTP: ${generatedOtp}`,
    };
  }

  let dispatchSuccess = false;
  let dispatchResponse = null;

  // Primary: MSG91 Direct Transactional SMS with DLT_TE_ID
  try {
    const res = await fetch('https://api.msg91.com/api/v2/sendsms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authkey: authKey,
      },
      body: JSON.stringify({
        sender: senderId,
        route: '4',
        country: '91',
        DLT_TE_ID: dltTeId,
        sms: [{ message: smsMessage, to: [formattedPhone] }],
      }),
    });
    dispatchResponse = await res.json();
    console.log(`📡 [MSG91 DLT SMS] Dispatched OTP to +${formattedPhone}:`, dispatchResponse);
    if (dispatchResponse.type === 'success' || dispatchResponse.message?.toLowerCase().includes('success')) {
      dispatchSuccess = true;
    }
  } catch (err) {
    console.error('⚠️ [MSG91 v2 sendsms error]:', err.message);
  }

  // Secondary Fallback: MSG91 Flow API v5 (CARFRND_OTP_VERIFY)
  if (!dispatchSuccess) {
    try {
      const flowRes = await fetch('https://control.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authkey: authKey,
        },
        body: JSON.stringify({
          template_id: templateId,
          sender: senderId,
          short_url: '0',
          mobiles: formattedPhone,
          numeric: generatedOtp,
          recipients: [{ mobiles: formattedPhone, numeric: generatedOtp, otp: generatedOtp }],
        }),
      });
      const flowData = await flowRes.json();
      console.log(`📡 [MSG91 Flow Fallback] Dispatched to +${formattedPhone}:`, flowData);
      if (flowData.type === 'success' || flowData.message?.toLowerCase().includes('success')) {
        dispatchSuccess = true;
      }
    } catch (flowErr) {
      console.error('⚠️ [MSG91 Flow error]:', flowErr.message);
    }
  }

  if (!dispatchSuccess) {
    throw new Error(dispatchResponse?.message || 'Failed to dispatch verification code via MSG91 SMS');
  }

  return {
    success: true,
    ok: true,
    sandbox: false,
    message: reusedExistingOtp
      ? `Same verification OTP resent (${resendCount}/${maxResendsPerOtp}) via SMS. Valid for ${formatWait(remainingValiditySeconds)}.`
      : `OTP sent to your mobile number via SMS. Valid for 5 minutes.`,
    phone: clean10,
    expiresInSeconds: remainingValiditySeconds,
    totalValiditySeconds: expirySeconds,
    resendAfterSeconds: cooldownSeconds,
    resendCount,
    maxResends: maxResendsPerOtp,
    reusedExistingOtp,
    expiresAt,
  };
}

/**
 * Verify Customer OTP from PostgreSQL `otp_verifications`
 */
export async function verifyCustomerOtp(db, phone, enteredOtp, scope = 'CUSTOMER_AUTH') {
  const clean10 = normalize10Digit(phone);
  const cleanOtp = String(enteredOtp || '').trim();
  if (!clean10 || !cleanOtp) {
    return { success: false, message: 'Phone number and OTP are required' };
  }

  const rec = (
    await db.query(
      `SELECT * FROM otp_verifications
       WHERE sticker_id = $1 AND phone = $2 AND verified_at IS NULL
       ORDER BY id DESC LIMIT 1`,
      [scope, clean10]
    )
  ).rows[0];

  if (!rec) {
    return { success: false, message: 'OTP has expired or was not requested. Please request a new code.' };
  }
  if (new Date(rec.expires_at).getTime() < Date.now()) {
    return { success: false, message: 'OTP has expired. Please request a new verification code.' };
  }
  if (rec.attempts >= 5) {
    return { success: false, message: 'Too many invalid attempts. Please request a new OTP.' };
  }
  if (rec.otp_code !== cleanOtp) {
    await db.query(`UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = $1`, [rec.id]);
    return { success: false, message: 'Incorrect verification code entered' };
  }

  await db.query(`UPDATE otp_verifications SET verified_at = NOW() WHERE id = $1`, [rec.id]);
  return { success: true, message: 'OTP verified successfully' };
}

/**
 * Dispatch DLT-Verified Parking Alert SMS to Vehicle Owner via MSG91
 * Template: CarFrnd_Vehicle_Parking_Alert (6ae52bf8a36b3693bc0bce42 / DLT_TE_ID: 1077029050081432465)
 */
export async function sendParkingAlertSMS({ mobile, vehicleNo, reason }) {
  const authKey = (process.env.MSG91_AUTH_KEY || '').trim();
  const alertTemplateId = (process.env.MSG91_ALERT_TEMPLATE_ID || '6ae52bf8a36b3693bc0bce42').trim();
  const dltTeId = (process.env.MSG91_ALERT_DLT_TE_ID || '1077029050081432465').trim();
  const senderId = (process.env.MSG91_ALERT_SENDER_ID || process.env.MSG91_SENDER_ID || 'CAFRNS').trim();
  const formattedPhone = formatMobile(mobile);

  if (!formattedPhone || formattedPhone.length < 10) {
    return { success: false, message: 'Invalid phone number' };
  }

  const cleanVehicleNo = (vehicleNo || 'your vehicle').trim().toUpperCase();
  const cleanReason = (reason || 'Parking assistance required').trim();
  const approvedDltMessage = `Dear Customer, a parking alert has been reported for vehicle ${cleanVehicleNo}. Reason: ${cleanReason}. Please check your vehicle. Team CarFrnd`;

  if (process.env.OTP_SANDBOX_MODE === 'true' || !authKey) {
    return { success: true, simulated: true, message: 'Alert SMS dispatched (Sandbox)', preview: approvedDltMessage };
  }

  let lastError = '';

  // Primary: Direct DLT Transactional SMS (v2/sendsms with approved DLT_TE_ID, matching OTP pipeline)
  try {
    const v2Res = await fetch('https://api.msg91.com/api/v2/sendsms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', authkey: authKey },
      body: JSON.stringify({
        sender: senderId,
        route: '4',
        country: '91',
        DLT_TE_ID: dltTeId,
        sms: [{ message: approvedDltMessage, to: [formattedPhone] }],
      }),
    });
    const v2Data = await v2Res.json().catch(() => ({}));
    if (v2Data.type === 'success' || v2Data.message?.toLowerCase().includes('success')) {
      return { success: true, message: 'Parking alert SMS dispatched via MSG91 DLT', data: v2Data };
    }
    lastError = v2Data?.message || 'MSG91 v2 DLT returned error';
  } catch (v2Err) {
    lastError = v2Err.message;
    console.error('❌ [MSG91 ALERT Direct DLT Error]:', v2Err.message);
  }

  // Secondary Fallback: MSG91 Flow v5
  try {
    const templateVars = {
      mobiles: formattedPhone,
      var1: cleanVehicleNo,
      var2: cleanReason,
      VAR1: cleanVehicleNo,
      VAR2: cleanReason,
      vehicle: cleanVehicleNo,
      vehicle_no: cleanVehicleNo,
      reason: cleanReason,
    };
    const response = await fetch('https://control.msg91.com/api/v5/flow/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', authkey: authKey },
      body: JSON.stringify({
        template_id: alertTemplateId,
        sender: senderId,
        short_url: '0',
        mobiles: formattedPhone,
        ...templateVars,
        recipients: [templateVars],
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (data.type === 'success' || data.message?.toLowerCase().includes('success')) {
      return { success: true, message: 'Parking alert SMS dispatched via MSG91 Flow', data };
    }
    lastError = data?.message || lastError || 'MSG91 Flow returned error';
  } catch (err) {
    lastError = err.message;
    console.error('❌ [MSG91 ALERT Flow API Error]:', err.message);
  }

  return { success: false, message: lastError || 'Failed to dispatch alert SMS via MSG91', preview: approvedDltMessage };
}

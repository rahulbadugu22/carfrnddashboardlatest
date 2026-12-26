import crypto from 'node:crypto';
import { normalizePhone, extractCallDurationSeconds } from '../utils/helpers.js';

export function isExotelConfigured() {
  if (process.env.EXOTEL_SANDBOX_MODE === 'true') return false;
  const sid = process.env.EXOTEL_SID || process.env.EXOTEL_ACCOUNT_SID;
  return Boolean(
    sid &&
      process.env.EXOTEL_API_KEY &&
      process.env.EXOTEL_API_TOKEN &&
      process.env.EXOTEL_CALLER_ID
  );
}

/**
 * Format 10-digit Indian phone numbers to Exotel's `0`-prefixed domestic format (e.g. 09876543210).
 */
export function formatPhoneForExotel(phone) {
  const normalized = normalizePhone(phone);
  if (!normalized) return '';
  let clean = normalized.replace(/\D/g, '');
  if (clean.startsWith('91') && clean.length === 12) {
    clean = clean.slice(2);
  }
  if (clean.startsWith('0') && clean.length === 11) {
    clean = clean.slice(1);
  }
  if (clean.length === 10) {
    return `0${clean}`;
  }
  return clean;
}

export async function triggerExotelCall(
  db,
  {
    callerRole,
    callerUserId = null,
    callerPhone,
    calleeType,
    calleePhone,
    stickerId,
    apartmentId = null,
    customField = '',
  }
) {
  const from = normalizePhone(callerPhone).slice(-10);
  const to = normalizePhone(calleePhone).slice(-10);
  const fromExotel = formatPhoneForExotel(from);
  const toExotel = formatPhoneForExotel(to);

  if (!from || !to || from.length < 10 || to.length < 10) {
    throw new Error('Both caller and destination 10-digit mobile numbers are required to place an Exotel call.');
  }

  const timeLimitSeconds = Math.max(15, Number(process.env.EXOTEL_CALL_TIME_LIMIT_SECONDS || 90));
  let mode = 'sandbox';
  let callSid = `EXO-SBX-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;
  let status = 'connected_sandbox';
  const configuredCallerId = process.env.EXOTEL_CALLER_ID || '09513886363';
  let providerPayload = {
    provider: 'exotel',
    sandbox: true,
    time_limit_seconds: timeLimitSeconds,
    message: `Exotel bridge simulated between ${from} and ${to} via ExoPhone (${configuredCallerId}). Max duration: ${timeLimitSeconds}s.`,
    from: fromExotel,
    to: toExotel,
  };

  if (isExotelConfigured()) {
    const sid = process.env.EXOTEL_SID || process.env.EXOTEL_ACCOUNT_SID;
    const apiKey = process.env.EXOTEL_API_KEY;
    const apiToken = process.env.EXOTEL_API_TOKEN;
    const subdomain = process.env.EXOTEL_SUBDOMAIN || 'api.exotel.com';
    const callerId = process.env.EXOTEL_CALLER_ID;

    const endpoint = `https://${subdomain}/v1/Accounts/${encodeURIComponent(sid)}/Calls/connect.json`;
    const authHeader = Buffer.from(`${apiKey}:${apiToken}`).toString('base64');

    const form = new URLSearchParams({
      From: fromExotel,
      To: toExotel,
      CallerId: callerId,
      CallType: 'trans',
      TimeLimit: String(timeLimitSeconds),
      TimeOut: '35',
      CustomField: customField || `Sticker:${stickerId || 'CarFrnd'}`,
    });

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    const text = await response.text();
    let parsed = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }

    if (!response.ok || parsed?.RestException) {
      throw new Error(parsed?.RestException?.Message || `Exotel API error (${response.status})`);
    }

    mode = 'live';
    callSid = parsed?.Call?.Sid || callSid;
    status = parsed?.Call?.Status || 'queued';
    providerPayload = parsed;
  }

  const insertRes = await db.query(
    `INSERT INTO call_logs (
      call_sid, provider, mode, caller_role, caller_user_id, caller_phone,
      callee_type, callee_phone, sticker_id, apartment_id, status, response_json
    ) VALUES ($1, 'exotel', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING id`,
    [
      callSid,
      mode,
      callerRole,
      callerUserId,
      from,
      calleeType,
      to,
      stickerId,
      apartmentId,
      status,
      JSON.stringify(providerPayload),
    ]
  );

  return {
    id: insertRes.rows[0].id,
    call_sid: callSid,
    provider: 'exotel',
    mode,
    status,
    virtual_number: configuredCallerId,
    time_limit_seconds: timeLimitSeconds,
    caller_phone: from,
    callee_type: calleeType,
    sticker_id: stickerId,
    message:
      mode === 'live'
        ? `Exotel call initiated via ${configuredCallerId}. Answer your phone to connect privately (auto-disconnects after ${timeLimitSeconds}s).`
        : `Exotel call initiated (Sandbox Mode, ${timeLimitSeconds}s limit). Bridge logged and ready for production Exotel keys.`,
  };
}

export async function getExotelCallStatus(db, callSid) {
  const sidParam = String(callSid || '').trim();
  if (!sidParam) {
    throw new Error('CallSid is required.');
  }

  const existing = (
    await db.query(`SELECT * FROM call_logs WHERE call_sid = $1 LIMIT 1`, [sidParam])
  ).rows[0];

  if (existing && existing.mode === 'sandbox') {
    return {
      call_sid: sidParam,
      mode: 'sandbox',
      status: 'completed',
      virtual_number: process.env.EXOTEL_CALLER_ID || '09513886363',
    };
  }

  if (!isExotelConfigured()) {
    return {
      call_sid: sidParam,
      mode: existing?.mode || 'sandbox',
      status: existing?.status || 'completed',
      virtual_number: process.env.EXOTEL_CALLER_ID || '09513886363',
    };
  }

  const accountSid = process.env.EXOTEL_SID || process.env.EXOTEL_ACCOUNT_SID;
  const apiKey = process.env.EXOTEL_API_KEY;
  const apiToken = process.env.EXOTEL_API_TOKEN;
  const subdomain = process.env.EXOTEL_SUBDOMAIN || 'api.exotel.com';
  const endpoint = `https://${subdomain}/v1/Accounts/${encodeURIComponent(accountSid)}/Calls/${encodeURIComponent(sidParam)}.json`;
  const authHeader = Buffer.from(`${apiKey}:${apiToken}`).toString('base64');

  const response = await fetch(endpoint, {
    headers: { Authorization: `Basic ${authHeader}` },
    signal: AbortSignal.timeout(4000),
  });

  const text = await response.text();
  let parsed = {};
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = { raw: text };
  }

  if (!response.ok || parsed?.RestException) {
    throw new Error(parsed?.RestException?.Message || `Failed to fetch Exotel status (${response.status})`);
  }

  const callObj = parsed.Call || {};
  const liveStatus = String(callObj.Status || existing?.status || 'in-progress').toLowerCase();

  if (existing) {
    await db.query(
      `UPDATE call_logs SET status = $1, response_json = $2 WHERE id = $3`,
      [liveStatus, JSON.stringify(parsed), existing.id]
    );
  }

  return {
    call_sid: sidParam,
    mode: 'live',
    status: liveStatus,
    duration: extractCallDurationSeconds(parsed),
    virtual_number: process.env.EXOTEL_CALLER_ID || '09513886363',
  };
}

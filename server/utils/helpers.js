import QRCode from 'qrcode';

export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

export function isValidPhone(phone) {
  const normalized = normalizePhone(phone);
  return /^[6-9]\d{9}$/.test(normalized) || /^\d{10,13}$/.test(normalized);
}

export function normalizeVehicleReg(reg) {
  return String(reg || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function expandTagAliases(rawTag) {
  const clean = String(rawTag || '').trim().toUpperCase();
  if (!clean) return [];
  const out = new Set([clean]);
  const m = clean.match(/^(CF-[A-Z0-9]+-)0*([0-9]+)$/);
  if (m) {
    const num = m[2];
    if (num.length <= 6) out.add(`${m[1]}${num.padStart(6, '0')}`);
    if (num.length <= 4) out.add(`${m[1]}${num.padStart(4, '0')}`);
  }
  return Array.from(out);
}

export function sanitizeEmergencyStations(input) {
  if (!Array.isArray(input)) return [];
  const out = [];
  for (const rawItem of input) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const rawType = String(rawItem.type || 'police').trim().toLowerCase();
    const type = rawType === 'fire' ? 'fire' : 'police';
    const stationName = String(rawItem.station_name ?? rawItem.label ?? '').trim().slice(0, 120);
    const rawPhone = String(rawItem.phone || '').trim();
    const digits = rawPhone.replace(/\D/g, '');
    if (!stationName && !rawPhone) continue;
    if (!digits || digits.length < 3 || digits.length > 15) {
      throw new Error(
        `Please enter a valid phone number (3 to 15 digits) for ${type === 'fire' ? 'Fire' : 'Police'} station${stationName ? ` "${stationName}"` : ''}.`
      );
    }
    const cleanPhone = rawPhone.startsWith('+') ? `+${digits}` : digits;
    out.push({
      type,
      station_name: stationName,
      phone: cleanPhone,
    });
  }
  return out;
}

export function extractCallDurationSeconds(responseJson) {
  if (!responseJson || typeof responseJson !== 'object') return null;
  const callObj = responseJson.Call && typeof responseJson.Call === 'object' ? responseJson.Call : responseJson;
  const numericCandidates = [
    callObj.ConversationDuration,
    callObj.Duration,
    callObj.duration_seconds,
    callObj.duration,
    responseJson.ConversationDuration,
    responseJson.Duration,
    responseJson.duration_seconds,
    responseJson.duration,
  ];
  for (const val of numericCandidates) {
    if (val !== null && val !== undefined && val !== '') {
      const n = Number(val);
      if (Number.isFinite(n) && n >= 0) return Math.round(n);
    }
  }

  const startRaw = String(callObj.StartTime || '').trim();
  const endRaw = String(callObj.EndTime || '').trim();
  if (startRaw && endRaw && !startRaw.startsWith('1970-') && !endRaw.startsWith('1970-')) {
    const parseExotelTs = (str) => {
      const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(str)
        ? `${str.replace(' ', 'T')}+05:30`
        : str;
      const ms = Date.parse(iso);
      return Number.isNaN(ms) ? null : ms;
    };
    const startMs = parseExotelTs(startRaw);
    const endMs = parseExotelTs(endRaw);
    if (startMs !== null && endMs !== null && endMs >= startMs) {
      const diffSec = Math.round((endMs - startMs) / 1000);
      if (diffSec < 86400) return diffSec;
    }
  }
  return null;
}

export function normalizeWebsiteOrdersSettings(raw = {}) {
  return {
    orders_enabled: raw.orders_enabled !== undefined ? Boolean(raw.orders_enabled) : true,
    popup_badge: String(raw.popup_badge ?? 'TEMPORARILY UNAVAILABLE').trim() || 'TEMPORARILY UNAVAILABLE',
    popup_title: String(raw.popup_title ?? 'Currently Out of Stock').trim() || 'Currently Out of Stock',
    popup_message:
      String(
        raw.popup_message ??
          'Sorry! We are currently out of stock for CarFrnd Smart Tags due to high demand. Please check back soon.'
      ).trim() || 'Sorry! We are currently out of stock for CarFrnd Smart Tags.',
    popup_note: String(
      raw.popup_note ?? 'Existing activated CarFrnd Tags continue to work normally without any interruption.'
    ).trim(),
    cta_text: String(raw.cta_text ?? 'Got It').trim() || 'Got It',
  };
}

export function isValidTextOnly(value) {
  const s = String(value || '').trim();
  if (!s) return false;
  return /^[A-Za-z][A-Za-z\s.'-]*$/.test(s) && !/\d/.test(s);
}

export function isValidNumberOnly(value) {
  const s = String(value || '').trim();
  if (!s) return false;
  return /^\d+$/.test(s);
}

export function isValidAlphanumeric(value) {
  const s = String(value || '').trim();
  if (!s) return false;
  return /^[A-Za-z0-9][A-Za-z0-9\s.,\/-]*$/.test(s);
}

const COMMON_TYPO_TLDS = new Set([
  'con', 'cmo', 'comm', 'om', 'cm', 'ocm', 'coom', 'coim', 'vom', 'xom',
  'gnail', 'gamil', 'yaho', 'hotmil', 'outloo', 'inm', 'orgn',
]);

export function isValidEmail(value) {
  const s = String(value || '').trim().toLowerCase();
  if (!s || s.length > 254 || s.includes('..')) return false;
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}$/.test(s)) return false;
  const domain = s.split('@')[1] || '';
  const labels = domain.split('.');
  if (labels.some((lbl) => !lbl || lbl.startsWith('-') || lbl.endsWith('-'))) return false;
  const tld = labels[labels.length - 1] || '';
  if (COMMON_TYPO_TLDS.has(tld)) return false;
  return true;
}

export function isValidVehicleReg(reg) {
  const clean = normalizeVehicleReg(reg);
  if (clean.length < 6 || clean.length > 13) return false;
  const digitCount = (clean.match(/\d/g) || []).length;
  const letterCount = (clean.match(/[A-Z]/g) || []).length;
  if (letterCount < 2 || digitCount < 3) return false;
  // Standard Indian plates (MH01AB1234, DL1CAB1234, KA05N1234) or BH series (22BH1234AB) or older state formats (KL01A1234)
  if (/^[0-9]{2}BH[0-9]{4}[A-Z]{1,2}$/.test(clean)) return true;
  if (/^[A-Z]{2,3}[0-9]{1,2}[A-Z]{0,3}[0-9]{3,4}$/.test(clean)) return true;
  return false;
}

export function calculateSectorPricing(sector, quantity = 1, fallbackPricing = {}) {
  const qty = Math.max(1, Math.min(10000, Number.parseInt(String(quantity), 10) || 1));

  const rawUnitPrice = Number(sector?.sticker_price ?? fallbackPricing?.customer_price ?? fallbackPricing?.customerPrice ?? 490);
  const unitPrice = Number.isFinite(rawUnitPrice) && rawUnitPrice >= 0 ? Math.round(rawUnitPrice * 100) / 100 : 490;

  const rawMrp = Number(sector?.mrp ?? fallbackPricing?.mrp ?? 549);
  const mrp = Number.isFinite(rawMrp) && rawMrp >= unitPrice ? Math.round(rawMrp * 100) / 100 : unitPrice;

  const rawB2b = Number(sector?.b2b_price ?? fallbackPricing?.base_price ?? fallbackPricing?.basePrice ?? 25);
  const b2bUnitPrice = Number.isFinite(rawB2b) && rawB2b >= 0 ? Math.round(rawB2b * 100) / 100 : 25;

  const gstEnabled =
    sector?.gst_enabled !== undefined
      ? Boolean(sector.gst_enabled)
      : fallbackPricing?.gst_enabled !== undefined
        ? Boolean(fallbackPricing.gst_enabled)
        : fallbackPricing?.gstEnabled !== undefined
          ? Boolean(fallbackPricing.gstEnabled)
          : false;

  const rawGstRate = Number(sector?.gst_rate ?? fallbackPricing?.gst_rate ?? fallbackPricing?.gstRate ?? 0);
  const gstRate = gstEnabled && Number.isFinite(rawGstRate) && rawGstRate >= 0 ? Math.min(100, rawGstRate) : 0;

  const gstInclusive = sector?.gst_inclusive !== undefined ? Boolean(sector.gst_inclusive) : true;

  const rawDelivery = Number(sector?.delivery_fee ?? fallbackPricing?.delivery_fee ?? fallbackPricing?.deliveryFee ?? 0);
  const deliveryFee = Number.isFinite(rawDelivery) && rawDelivery >= 0 ? Math.round(rawDelivery * 100) / 100 : 0;

  const bulkDiscountQty = Math.max(0, Number.parseInt(String(sector?.bulk_discount_qty ?? 0), 10) || 0);
  const rawDiscountPct = Number(sector?.bulk_discount_percent ?? 0);
  const bulkDiscountPercent =
    bulkDiscountQty > 0 && qty >= bulkDiscountQty && Number.isFinite(rawDiscountPct) && rawDiscountPct > 0
      ? Math.min(90, Math.round(rawDiscountPct * 100) / 100)
      : 0;

  const baseSubtotal = Math.round(unitPrice * qty * 100) / 100;
  const discountAmount = Math.round(((baseSubtotal * bulkDiscountPercent) / 100) * 100) / 100;
  const discountedSubtotal = Math.round(Math.max(0, baseSubtotal - discountAmount) * 100) / 100;

  let taxableAmount = discountedSubtotal;
  let gstAmount = 0;
  let subtotalWithGst = discountedSubtotal;

  if (gstEnabled && gstRate > 0) {
    if (gstInclusive) {
      taxableAmount = Math.round((discountedSubtotal / (1 + gstRate / 100)) * 100) / 100;
      gstAmount = Math.round((discountedSubtotal - taxableAmount) * 100) / 100;
      subtotalWithGst = discountedSubtotal;
    } else {
      taxableAmount = discountedSubtotal;
      gstAmount = Math.round(((discountedSubtotal * gstRate) / 100) * 100) / 100;
      subtotalWithGst = Math.round((discountedSubtotal + gstAmount) * 100) / 100;
    }
  }

  const totalPayable = Math.round((subtotalWithGst + deliveryFee) * 100) / 100;
  const mrpTotal = Math.round(mrp * qty * 100) / 100;
  const totalSavings = Math.round(Math.max(0, mrpTotal - subtotalWithGst) * 100) / 100;

  return {
    quantity: qty,
    sectorId: sector?.id ?? null,
    sectorName: sector?.name || 'Website Orders',
    sectorCode: sector?.code || 'WEB',
    unitPrice,
    mrp,
    b2bUnitPrice,
    baseSubtotal,
    bulkDiscountQty,
    bulkDiscountPercent,
    discountAmount,
    taxableAmount,
    gstEnabled,
    gstInclusive,
    gstRate,
    gstAmount,
    deliveryFee,
    totalPayable,
    mrpTotal,
    totalSavings,
  };
}

/**
 * Validates and normalizes a dynamic sector field value according to its configured type.
 * Returns { valid: true, value } or { valid: false, error }.
 */
export function validateSectorFieldValue(field, rawValue, { hasApartments = true } = {}) {
  const label = String(field?.label || field?.key || 'Field').trim();
  const type = String(field?.type || 'text').toLowerCase();
  const raw = rawValue == null ? '' : String(rawValue).trim();

  if (!raw) {
    if (field?.required) {
      return { valid: false, error: `Please provide "${label}".` };
    }
    return { valid: true, value: '' };
  }

  switch (type) {
    case 'text_only': {
      if (/\d/.test(raw) || !/^[A-Za-z][A-Za-z\s.'-]*$/.test(raw)) {
        return {
          valid: false,
          error: `"${label}" allows letters only (no numbers or special characters).`,
        };
      }
      return { valid: true, value: raw };
    }
    case 'number': {
      if (!/^\d+$/.test(raw)) {
        return {
          valid: false,
          error: `"${label}" allows numbers only (digits 0-9, no letters).`,
        };
      }
      return { valid: true, value: raw };
    }
    case 'tel': {
      const normalized = normalizePhone(raw);
      if (!/^\d{10}$/.test(normalized)) {
        return {
          valid: false,
          error: `"${label}" must be a valid 10-digit mobile number.`,
        };
      }
      return { valid: true, value: normalized };
    }
    case 'email': {
      if (!isValidEmail(raw)) {
        return {
          valid: false,
          error: `"${label}" must be a valid email address.`,
        };
      }
      return { valid: true, value: raw.toLowerCase() };
    }
    case 'select': {
      const opts = Array.isArray(field?.options)
        ? field.options.map((o) => String(o).trim()).filter(Boolean)
        : [];
      if (opts.length > 0 && !opts.includes(raw)) {
        return {
          valid: false,
          error: `Please select a valid option for "${label}".`,
        };
      }
      return { valid: true, value: raw };
    }
    case 'apartment_picker': {
      if (!hasApartments && !isValidAlphanumeric(raw)) {
        return {
          valid: false,
          error: `"${label}" contains invalid characters.`,
        };
      }
      return { valid: true, value: raw };
    }
    case 'textarea':
    case 'text':
    default: {
      if (!isValidAlphanumeric(raw) && type === 'text') {
        return {
          valid: false,
          error: `"${label}" only allows letters, numbers, spaces, and basic punctuation (.,/-).`,
        };
      }
      return { valid: true, value: raw };
    }
  }
}

export function getPublicQrUrl(stickerId) {
  const base = (process.env.PUBLIC_WEBSITE_URL || 'http://localhost:5175').replace(/\/$/, '');
  return `${base}/qr/${encodeURIComponent(stickerId)}`;
}

export async function generateQrDataUrl(stickerId, colorDark = '#0F172A') {
  const url = getPublicQrUrl(stickerId);
  return QRCode.toDataURL(url, {
    width: 420,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: colorDark || '#0F172A',
      light: '#ffffff',
    },
  });
}

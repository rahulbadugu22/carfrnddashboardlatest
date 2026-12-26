import React from 'react';
import { Gift, QrCode } from 'lucide-react';

export const DEFAULT_QR_DESIGN = {
  layoutVariant: 'classic_horizontal',
  showHeader: true,
  showHeaderSubtitle: true,
  showBrandBar: true,
  showSectorBadge: true,
  showTagId: true,
  showPromo: true,
  showFooter: true,
  locationLabel: 'CARFRND SMART NETWORK',
  showroomName: '',
  headerSubtitleText: '',
  sectorBadgeText: '',
  contactPhone: 'Ph: 9876543210',
  smartTagLabel: 'Smart Safety Tag',
  assistHeading: 'PARKING ASSIST & PRIVACY CALLING',
  bullet1: 'Need me to move this car?',
  bullet2: 'Lights left ON / Sunroof open?',
  ctaText: 'SCAN QR TO CONTACT OWNER PRIVATELY',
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
};

export const LAYOUT_TEMPLATES = [
  {
    id: 'classic_horizontal',
    name: 'Classic Split Card',
    subtitle: 'Header + Left QR + Right Assist & Offer',
    badge: 'Standard',
  },
  {
    id: 'vertical_qr_top',
    name: 'QR Above + Text Below',
    subtitle: 'Big centered QR on top, single bold text below',
    badge: 'Clean',
  },
  {
    id: 'compact_badge',
    name: 'Minimalist Shield',
    subtitle: 'Sleek square decal with Logo, QR & CTA',
    badge: 'Minimal',
  },
  {
    id: 'split_banner',
    name: 'Side Accent Strip',
    subtitle: 'Bold left brand ribbon + QR & Parking Assist',
    badge: 'Modern',
  },
  {
    id: 'dark_luxury',
    name: 'Executive Dark Frame',
    subtitle: 'High-contrast dark windshield edition',
    badge: 'Premium',
  },
];

export const DESIGN_COLOR_FIELDS = [
  { key: 'headerBgColor', label: 'Header Background' },
  { key: 'headerTextColor', label: 'Header Title & Phone' },
  { key: 'headerSubtextColor', label: 'Header Subtitle / Sector' },
  { key: 'stickerBorderColor', label: 'Outer Sticker Border' },
  { key: 'smartTagLabelColor', label: 'Smart Tag Label' },
  { key: 'qrBoxBorderColor', label: 'QR Frame Border' },
  { key: 'qrCodeColor', label: 'QR Code Color' },
  { key: 'tagIdColor', label: 'Tag ID & Serial Color' },
  { key: 'assistHeadingColor', label: 'Assist Heading' },
  { key: 'bulletIconColor', label: 'Bullet Dots' },
  { key: 'bulletTextColor', label: 'Bullet Text' },
  { key: 'ctaBgColor', label: 'CTA Button Background' },
  { key: 'ctaTextColor', label: 'CTA Button Text' },
  { key: 'promoBgColor', label: 'Offer Strip Background' },
  { key: 'promoBorderColor', label: 'Offer Strip Border' },
  { key: 'promoIconColor', label: 'Offer Gift Icon' },
  { key: 'promoTextColor', label: 'Offer Strip Text' },
  { key: 'footerTextColor', label: 'Footer Protocol Text' },
];

export const DESIGN_PRESETS = [
  {
    name: 'Classic Royal Blue',
    swatch: '#0B3C95',
    values: {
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
    },
  },
  {
    name: 'CarFrnd Magenta',
    swatch: '#FF2B85',
    values: {
      headerBgColor: '#0F172A',
      headerTextColor: '#FFFFFF',
      headerSubtextColor: '#FBCFE8',
      stickerBorderColor: '#FF2B85',
      smartTagLabelColor: '#FF2B85',
      qrBoxBorderColor: '#FF2B85',
      qrCodeColor: '#0F172A',
      tagIdColor: '#FF2B85',
      assistHeadingColor: '#0F172A',
      bulletIconColor: '#FF2B85',
      bulletTextColor: '#0F172A',
      ctaBgColor: '#FF2B85',
      ctaTextColor: '#FFFFFF',
      promoBgColor: '#FFF0F6',
      promoBorderColor: '#FFD6E8',
      promoIconColor: '#FF2B85',
      promoTextColor: '#BE185D',
      footerTextColor: '#64748B',
    },
  },
  {
    name: 'Emerald Shield',
    swatch: '#059669',
    values: {
      headerBgColor: '#064E3B',
      headerTextColor: '#FFFFFF',
      headerSubtextColor: '#A7F3D0',
      stickerBorderColor: '#059669',
      smartTagLabelColor: '#059669',
      qrBoxBorderColor: '#059669',
      qrCodeColor: '#064E3B',
      tagIdColor: '#059669',
      assistHeadingColor: '#0F172A',
      bulletIconColor: '#059669',
      bulletTextColor: '#0F172A',
      ctaBgColor: '#059669',
      ctaTextColor: '#FFFFFF',
      promoBgColor: '#ECFDF5',
      promoBorderColor: '#A7F3D0',
      promoIconColor: '#059669',
      promoTextColor: '#065F46',
      footerTextColor: '#64748B',
    },
  },
  {
    name: 'Obsidian Gold',
    swatch: '#D97706',
    values: {
      headerBgColor: '#0F172A',
      headerTextColor: '#FFFFFF',
      headerSubtextColor: '#FDE68A',
      stickerBorderColor: '#D97706',
      smartTagLabelColor: '#B45309',
      qrBoxBorderColor: '#D97706',
      qrCodeColor: '#0F172A',
      tagIdColor: '#B45309',
      assistHeadingColor: '#0F172A',
      bulletIconColor: '#D97706',
      bulletTextColor: '#0F172A',
      ctaBgColor: '#0F172A',
      ctaTextColor: '#FDE68A',
      promoBgColor: '#FFFBEB',
      promoBorderColor: '#FDE68A',
      promoIconColor: '#B45309',
      promoTextColor: '#92400E',
      footerTextColor: '#64748B',
    },
  },
];

export default function StickerCardPreview({
  stickerId = 'CF-APT-000001',
  serialNumber = 'SN-APT-000001',
  sectorName = 'Apartments',
  sectorCode = 'APT',
  locationName = '',
  qrDataUrl = '',
  design = {},
  compact = false,
}) {
  const cfg = { ...DEFAULT_QR_DESIGN, ...(design || {}) };
  const layout = cfg.layoutVariant || 'classic_horizontal';
  const resolvedLocation =
    locationName || cfg.locationLabel || cfg.dealerName || 'CARFRND SMART NETWORK';
  const resolvedSubline =
    cfg.showHeaderSubtitle === false
      ? ''
      : cfg.headerSubtitleText ||
        cfg.showroomName ||
        (sectorName ? `SECTOR: ${sectorName}` : '');
  const resolvedBadge =
    cfg.showSectorBadge === false
      ? ''
      : cfg.sectorBadgeText !== undefined && cfg.sectorBadgeText !== ''
        ? cfg.sectorBadgeText
        : sectorCode;
  const tagValue = String(stickerId || serialNumber || '').trim();
  const tagLen = tagValue.length;

  const renderQrImage = (size) =>
    qrDataUrl ? (
      <img
        src={qrDataUrl}
        alt={`QR ${stickerId}`}
        style={{ width: size, height: size, objectFit: 'contain', display: 'block' }}
      />
    ) : (
      <QrCode size={size - 8} color={cfg.qrCodeColor} />
    );

  // ── 2. CLEAN VERTICAL: QR ABOVE + ONE TEXT BELOW ────────────────────────────
  if (layout === 'vertical_qr_top') {
    return (
      <div
        className="exact-physical-sticker"
        style={{
          width: compact ? 255 : 310,
          maxWidth: '100%',
          background: '#FFFFFF',
          border: `2.5px solid ${cfg.stickerBorderColor}`,
          borderRadius: 18,
          boxShadow: '0 12px 28px rgba(15, 23, 42, 0.12)',
          overflow: 'hidden',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
          color: '#0F172A',
          margin: '0 auto',
          userSelect: 'none',
          boxSizing: 'border-box',
        }}
      >
        {cfg.showHeader !== false && (
          <div
            style={{
              background: cfg.headerBgColor,
              padding: compact ? '9px 12px' : '11px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              color: cfg.headerTextColor,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: compact ? '0.86rem' : '0.98rem',
                  fontWeight: 900,
                  textTransform: 'uppercase',
                  lineHeight: 1.15,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  color: cfg.headerTextColor,
                }}
              >
                {resolvedLocation}
              </div>
              {resolvedSubline && (
                <div
                  style={{
                    fontSize: compact ? '0.62rem' : '0.68rem',
                    fontWeight: 800,
                    color: cfg.headerSubtextColor,
                    textTransform: 'uppercase',
                    marginTop: 2,
                  }}
                >
                  {resolvedSubline}
                </div>
              )}
            </div>
            {resolvedBadge && (
              <span
                style={{
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.18)',
                  color: cfg.headerTextColor,
                  flexShrink: 0,
                }}
              >
                {resolvedBadge}
              </span>
            )}
          </div>
        )}

        <div
          style={{
            padding: compact ? '12px 14px' : '16px 18px 14px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: compact ? 8 : 10,
            textAlign: 'center',
          }}
        >
          {cfg.showBrandBar !== false && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <img src="/carfrndlogo.png" alt="CarFrnd" style={{ height: compact ? 19 : 23, width: 'auto' }} />
              <span style={{ fontSize: compact ? '0.72rem' : '0.8rem', fontWeight: 800, color: cfg.smartTagLabelColor }}>
                {cfg.smartTagLabel}
              </span>
            </div>
          )}

          {/* Large Centered QR Above */}
          <div
            style={{
              border: `2px solid ${cfg.qrBoxBorderColor}`,
              borderRadius: 14,
              padding: compact ? 8 : 10,
              background: '#FFFFFF',
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              minWidth: compact ? 148 : 186,
              boxSizing: 'border-box',
            }}
          >
            {renderQrImage(compact ? 128 : 162)}
            {cfg.showTagId !== false && (
              <div
                style={{
                  marginTop: 6,
                  paddingTop: 4,
                  borderTop: '1px solid #E2E8F0',
                  width: '100%',
                  fontSize: compact ? (tagLen > 14 ? '0.58rem' : '0.64rem') : (tagLen > 14 ? '0.68rem' : '0.74rem'),
                  fontWeight: 900,
                  color: cfg.tagIdColor,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  letterSpacing: '0',
                  whiteSpace: tagLen > 16 ? 'normal' : 'nowrap',
                  textAlign: 'center',
                  lineHeight: 1.2,
                }}
              >
                TAG ID: {tagValue}
              </div>
            )}
          </div>

          {/* One Clean Text Banner Below */}
          <div
            style={{
              width: '100%',
              background: cfg.ctaBgColor,
              color: cfg.ctaTextColor,
              borderRadius: 10,
              padding: compact ? '8px 10px' : '10px 12px',
              fontWeight: 900,
              fontSize: compact ? '0.74rem' : '0.84rem',
              letterSpacing: '0.02em',
              lineHeight: 1.25,
            }}
          >
            {cfg.ctaText}
          </div>

          {cfg.showPromo !== false && cfg.promoOfferText && (
            <div
              style={{
                width: '100%',
                background: cfg.promoBgColor,
                border: `1px solid ${cfg.promoBorderColor}`,
                borderRadius: 8,
                padding: '5px 8px',
                fontSize: compact ? '0.62rem' : '0.68rem',
                fontWeight: 800,
                color: cfg.promoTextColor,
              }}
            >
              {cfg.promoOfferText}
            </div>
          )}

          {cfg.showFooter !== false && cfg.footerProtocolText && (
            <div style={{ fontSize: compact ? '0.56rem' : '0.62rem', color: cfg.footerTextColor, fontWeight: 600 }}>
              {cfg.footerProtocolText}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── 3. MINIMALIST SHIELD BADGE ───────────────────────────────────────────────
  if (layout === 'compact_badge') {
    return (
      <div
        className="exact-physical-sticker"
        style={{
          width: compact ? 250 : 296,
          maxWidth: '100%',
          background: '#FFFFFF',
          border: `3px solid ${cfg.stickerBorderColor}`,
          borderRadius: 22,
          boxShadow: '0 10px 24px rgba(15, 23, 42, 0.1)',
          overflow: 'hidden',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
          color: '#0F172A',
          margin: '0 auto',
          userSelect: 'none',
          boxSizing: 'border-box',
          padding: compact ? 12 : 16,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: compact ? 8 : 10,
          textAlign: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <img src="/carfrndlogo.png" alt="CarFrnd" style={{ height: compact ? 20 : 24, width: 'auto' }} />
          {resolvedBadge && (
            <span
              style={{
                fontSize: '0.64rem',
                fontWeight: 900,
                padding: '2px 8px',
                borderRadius: 999,
                background: cfg.promoBgColor,
                border: `1px solid ${cfg.stickerBorderColor}`,
                color: cfg.smartTagLabelColor,
              }}
            >
              {resolvedBadge}
            </span>
          )}
        </div>

        {cfg.showHeader !== false && (
          <div style={{ width: '100%' }}>
            <div
              style={{
                fontSize: compact ? '0.88rem' : '1rem',
                fontWeight: 900,
                color: cfg.assistHeadingColor,
                textTransform: 'uppercase',
                lineHeight: 1.15,
              }}
            >
              {resolvedLocation}
            </div>
            {resolvedSubline && (
              <div style={{ fontSize: '0.64rem', fontWeight: 700, color: cfg.smartTagLabelColor, marginTop: 2 }}>
                {resolvedSubline}
              </div>
            )}
          </div>
        )}

        <div
          style={{
            border: `2px dashed ${cfg.qrBoxBorderColor}`,
            borderRadius: 14,
            padding: compact ? 8 : 10,
            background: '#FFFFFF',
          }}
        >
          {renderQrImage(compact ? 128 : 156)}
        </div>

        {cfg.showTagId !== false && (
          <div
            style={{
              fontSize: compact ? (tagLen > 14 ? '0.62rem' : '0.68rem') : (tagLen > 14 ? '0.72rem' : '0.78rem'),
              fontWeight: 900,
              color: cfg.tagIdColor,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              letterSpacing: '0.01em',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: 8,
              padding: '3px 10px',
              whiteSpace: tagLen > 18 ? 'normal' : 'nowrap',
              textAlign: 'center',
            }}
          >
            TAG ID: {tagValue}
          </div>
        )}

        <div
          style={{
            width: '100%',
            background: cfg.ctaBgColor,
            color: cfg.ctaTextColor,
            borderRadius: 999,
            padding: compact ? '7px 12px' : '9px 14px',
            fontWeight: 900,
            fontSize: compact ? '0.7rem' : '0.78rem',
            letterSpacing: '0.02em',
          }}
        >
          {cfg.ctaText}
        </div>
      </div>
    );
  }

  // ── 4. SIDE ACCENT STRIP ─────────────────────────────────────────────────────
  if (layout === 'split_banner') {
    return (
      <div
        className="exact-physical-sticker"
        style={{
          width: compact ? 360 : 464,
          maxWidth: '100%',
          background: '#FFFFFF',
          border: `2.5px solid ${cfg.stickerBorderColor}`,
          borderRadius: 18,
          boxShadow: '0 12px 28px rgba(15, 23, 42, 0.12)',
          overflow: 'hidden',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
          color: '#0F172A',
          margin: '0 auto',
          userSelect: 'none',
          boxSizing: 'border-box',
          display: 'flex',
        }}
      >
        {/* Left Accent Strip */}
        <div
          style={{
            width: compact ? 136 : 166,
            background: cfg.headerBgColor,
            color: cfg.headerTextColor,
            padding: compact ? '12px 10px' : '16px 12px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexShrink: 0,
            textAlign: 'center',
          }}
        >
          <div style={{ width: '100%' }}>
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: 8,
                padding: '4px 8px',
                display: 'inline-block',
                marginBottom: 6,
              }}
            >
              <img src="/carfrndlogo.png" alt="CarFrnd" style={{ height: compact ? 16 : 20, width: 'auto', display: 'block' }} />
            </div>
            {cfg.showHeader !== false && (
              <div style={{ fontSize: compact ? '0.68rem' : '0.76rem', fontWeight: 900, textTransform: 'uppercase', lineHeight: 1.2 }}>
                {resolvedLocation}
              </div>
            )}
            {resolvedSubline && (
              <div style={{ fontSize: '0.58rem', fontWeight: 700, color: cfg.headerSubtextColor, marginTop: 2 }}>
                {resolvedSubline}
              </div>
            )}
          </div>

          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 10,
              padding: compact ? 5 : 6,
              border: `1.5px solid ${cfg.qrBoxBorderColor}`,
            }}
          >
            {renderQrImage(compact ? 86 : 108)}
          </div>

          {cfg.showTagId !== false && (
            <div
              style={{
                fontSize: compact ? (tagLen > 14 ? '0.52rem' : '0.58rem') : (tagLen > 14 ? '0.6rem' : '0.66rem'),
                fontWeight: 900,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                color: cfg.tagIdColor,
                background: '#FFFFFF',
                borderRadius: 6,
                padding: '3px 6px',
                letterSpacing: '0',
                whiteSpace: tagLen > 16 ? 'normal' : 'nowrap',
                width: '100%',
                boxSizing: 'border-box',
                textAlign: 'center',
              }}
            >
              TAG ID: {tagValue}
            </div>
          )}
        </div>

        {/* Right Info Panel */}
        <div
          style={{
            flex: 1,
            padding: compact ? '12px 14px' : '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 8,
            minWidth: 0,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: compact ? '0.76rem' : '0.88rem', fontWeight: 900, color: cfg.smartTagLabelColor }}>
              {cfg.smartTagLabel}
            </span>
            {resolvedBadge && (
              <span
                style={{
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  padding: '2px 7px',
                  borderRadius: 999,
                  border: `1px solid ${cfg.stickerBorderColor}`,
                  color: cfg.smartTagLabelColor,
                }}
              >
                {resolvedBadge}
              </span>
            )}
          </div>

          <div>
            <div style={{ fontSize: compact ? '0.8rem' : '0.92rem', fontWeight: 900, color: cfg.assistHeadingColor, marginBottom: 6 }}>
              {cfg.assistHeading}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: compact ? '0.7rem' : '0.8rem', fontWeight: 700, color: cfg.bulletTextColor }}>
              {cfg.bullet1 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.bulletIconColor, flexShrink: 0 }} />
                  <span>{cfg.bullet1}</span>
                </div>
              )}
              {cfg.bullet2 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.bulletIconColor, flexShrink: 0 }} />
                  <span>{cfg.bullet2}</span>
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              background: cfg.ctaBgColor,
              color: cfg.ctaTextColor,
              borderRadius: 8,
              padding: compact ? '7px 10px' : '9px 12px',
              textAlign: 'center',
              fontWeight: 900,
              fontSize: compact ? '0.68rem' : '0.78rem',
            }}
          >
            {cfg.ctaText}
          </div>

          {cfg.showFooter !== false && cfg.footerProtocolText && (
            <div style={{ fontSize: compact ? '0.56rem' : '0.62rem', color: cfg.footerTextColor, fontWeight: 600 }}>
              {cfg.footerProtocolText}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── 5. EXECUTIVE DARK FRAME (QR TOP + CLEAN TEXT) ────────────────────────────
  if (layout === 'dark_luxury') {
    const darkSurface = cfg.headerBgColor === '#FFFFFF' ? '#0F172A' : cfg.headerBgColor;
    return (
      <div
        className="exact-physical-sticker"
        style={{
          width: compact ? 260 : 316,
          maxWidth: '100%',
          background: '#0F172A',
          border: `2.5px solid ${cfg.stickerBorderColor}`,
          borderRadius: 20,
          boxShadow: '0 14px 30px rgba(15, 23, 42, 0.25)',
          overflow: 'hidden',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
          color: '#FFFFFF',
          margin: '0 auto',
          userSelect: 'none',
          boxSizing: 'border-box',
          padding: compact ? '12px 14px' : '16px 18px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: compact ? 8 : 10,
          textAlign: 'center',
        }}
      >
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ background: '#FFFFFF', padding: '3px 8px', borderRadius: 7 }}>
            <img src="/carfrndlogo.png" alt="CarFrnd" style={{ height: compact ? 16 : 20, width: 'auto', display: 'block' }} />
          </div>
          {resolvedBadge && (
            <span
              style={{
                fontSize: '0.64rem',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.12)',
                border: `1px solid ${cfg.stickerBorderColor}`,
                color: '#FDE68A',
              }}
            >
              {resolvedBadge}
            </span>
          )}
        </div>

        {cfg.showHeader !== false && (
          <div style={{ width: '100%', background: darkSurface, padding: '6px 10px', borderRadius: 10 }}>
            <div style={{ fontSize: compact ? '0.84rem' : '0.96rem', fontWeight: 900, textTransform: 'uppercase', color: cfg.headerTextColor }}>
              {resolvedLocation}
            </div>
            {resolvedSubline && (
              <div style={{ fontSize: '0.6rem', fontWeight: 700, color: cfg.headerSubtextColor, marginTop: 1 }}>
                {resolvedSubline}
              </div>
            )}
          </div>
        )}

        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 14,
            padding: compact ? 8 : 10,
            border: `2px solid ${cfg.qrBoxBorderColor}`,
            display: 'inline-flex',
            flexDirection: 'column',
            alignItems: 'center',
            minWidth: compact ? 148 : 182,
            boxSizing: 'border-box',
          }}
        >
          {renderQrImage(compact ? 124 : 156)}
          {cfg.showTagId !== false && (
            <div
              style={{
                marginTop: 5,
                paddingTop: 4,
                borderTop: '1px solid #E2E8F0',
                width: '100%',
                fontSize: compact ? (tagLen > 14 ? '0.58rem' : '0.64rem') : (tagLen > 14 ? '0.66rem' : '0.72rem'),
                fontWeight: 900,
                color: cfg.tagIdColor,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                letterSpacing: '0',
                whiteSpace: tagLen > 16 ? 'normal' : 'nowrap',
                textAlign: 'center',
              }}
            >
              TAG ID: {tagValue}
            </div>
          )}
        </div>

        <div
          style={{
            width: '100%',
            background: cfg.ctaBgColor,
            color: cfg.ctaTextColor,
            borderRadius: 10,
            padding: compact ? '8px 10px' : '10px 12px',
            fontWeight: 900,
            fontSize: compact ? '0.72rem' : '0.82rem',
          }}
        >
          {cfg.ctaText}
        </div>

        {cfg.showFooter !== false && cfg.footerProtocolText && (
          <div style={{ fontSize: compact ? '0.54rem' : '0.6rem', color: '#94A3B8', fontWeight: 600 }}>
            {cfg.footerProtocolText}
          </div>
        )}
      </div>
    );
  }

  // ── 1. CLASSIC HORIZONTAL SPLIT CARD (DEFAULT) ───────────────────────────────
  return (
    <div
      className="exact-physical-sticker"
      style={{
        width: compact ? 360 : 476,
        maxWidth: '100%',
        background: '#FFFFFF',
        border: `2.5px solid ${cfg.stickerBorderColor}`,
        borderRadius: 18,
        boxShadow: '0 12px 32px rgba(11, 60, 149, 0.14)',
        overflow: 'hidden',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
        color: '#0F172A',
        margin: '0 auto',
        userSelect: 'none',
        boxSizing: 'border-box',
      }}
    >
      {/* 1. Top Header Bar */}
      {cfg.showHeader !== false && (
        <div
          style={{
            background: cfg.headerBgColor,
            padding: compact ? '10px 14px 8px' : '12px 18px 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            color: cfg.headerTextColor,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1, paddingRight: 6 }}>
            <span
              style={{
                fontSize: compact
                  ? resolvedLocation.length > 18
                    ? '0.84rem'
                    : '0.96rem'
                  : resolvedLocation.length > 20
                    ? '1.08rem'
                    : '1.28rem',
                fontWeight: 900,
                letterSpacing: '-0.01em',
                textTransform: 'uppercase',
                lineHeight: 1.15,
                wordBreak: 'break-word',
                color: cfg.headerTextColor,
              }}
            >
              {resolvedLocation}
            </span>
            {resolvedSubline && (
              <span
                style={{
                  fontSize: compact ? '0.68rem' : '0.76rem',
                  fontWeight: 800,
                  letterSpacing: '0.02em',
                  textTransform: 'uppercase',
                  color: cfg.headerSubtextColor,
                  marginTop: 2,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {resolvedSubline}
              </span>
            )}
          </div>
          {cfg.contactPhone && (
            <span
              style={{
                fontSize: compact ? '0.76rem' : '0.86rem',
                fontWeight: 800,
                letterSpacing: '0.02em',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                color: cfg.headerTextColor,
              }}
            >
              {cfg.contactPhone}
            </span>
          )}
        </div>
      )}

      {/* Sticker Interior Body */}
      <div
        style={{
          padding:
            cfg.showHeader !== false
              ? compact
                ? '10px 14px 10px'
                : '14px 18px 12px'
              : compact
                ? '14px 14px 10px'
                : '18px 18px 14px',
        }}
      >
        {/* 2. Brand Subheader: CarFrnd Logo + Smart Safety Tag + Optional Sector Chip */}
        {cfg.showBrandBar !== false && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: compact ? 8 : 12,
              gap: 8,
              width: '100%',
            }}
          >
            <img
              src="/carfrndlogo.png"
              alt="CarFrnd Logo"
              style={{ height: compact ? 21 : 26, width: 'auto', objectFit: 'contain', display: 'block', flexShrink: 0 }}
            />
            <div style={{ flex: 1, textAlign: 'center', paddingLeft: 6 }}>
              <span
                style={{
                  fontSize: compact ? '0.88rem' : '1rem',
                  fontWeight: 800,
                  color: cfg.smartTagLabelColor,
                  letterSpacing: '-0.01em',
                }}
              >
                {cfg.smartTagLabel}
              </span>
            </div>
            {resolvedBadge && (
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  padding: '2px 7px',
                  borderRadius: 999,
                  border: `1px solid ${cfg.stickerBorderColor}`,
                  color: cfg.smartTagLabelColor,
                  flexShrink: 0,
                }}
              >
                {resolvedBadge}
              </span>
            )}
          </div>
        )}

        {/* 3. Two-Column Layout: Left (QR Box + TAG ID) | Right (Parking Assist + CTA) */}
        <div
          style={{
            display: 'flex',
            gap: compact ? 12 : 16,
            alignItems: 'center',
            marginBottom: compact ? 10 : 14,
          }}
        >
          {/* Left: QR Code Box + Clear Complete TAG ID */}
          <div
            style={{
              border: `1.5px solid ${cfg.qrBoxBorderColor}`,
              borderRadius: 10,
              padding: compact ? '6px 7px' : '7px 9px',
              background: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              flexShrink: 0,
              minWidth: compact ? 138 : 170,
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                width: compact ? 96 : 120,
                height: compact ? 96 : 120,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {renderQrImage(compact ? 96 : 120)}
            </div>

            {cfg.showTagId !== false && (
              <div
                style={{
                  borderTop: '1px solid #E2E8F0',
                  paddingTop: 5,
                  marginTop: 4,
                  fontSize: compact
                    ? tagLen > 14
                      ? '0.5rem'
                      : '0.58rem'
                    : tagLen > 14
                      ? '0.62rem'
                      : '0.7rem',
                  fontWeight: 900,
                  color: cfg.tagIdColor,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  letterSpacing: '-0.02em',
                  width: '100%',
                  textAlign: 'center',
                  whiteSpace: tagLen > 18 ? 'normal' : 'nowrap',
                  lineHeight: 1.2,
                }}
              >
                TAG ID: {tagValue}
              </div>
            )}
          </div>

          {/* Right: Assist Text + Bullets + Solid CTA Banner */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: compact ? 6 : 8, minWidth: 0 }}>
            <div
              style={{
                fontSize: compact ? '0.8rem' : '0.92rem',
                fontWeight: 900,
                color: cfg.assistHeadingColor,
                letterSpacing: '-0.01em',
                lineHeight: 1.2,
              }}
            >
              {cfg.assistHeading}
            </div>

            <div
              style={{
                fontSize: compact ? '0.72rem' : '0.84rem',
                color: cfg.bulletTextColor,
                fontWeight: 800,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              {cfg.bullet1 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: cfg.bulletIconColor,
                      flexShrink: 0,
                    }}
                  />
                  <span>{cfg.bullet1}</span>
                </div>
              )}
              {cfg.bullet2 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: cfg.bulletIconColor,
                      flexShrink: 0,
                    }}
                  />
                  <span>{cfg.bullet2}</span>
                </div>
              )}
            </div>

            <div
              style={{
                background: cfg.ctaBgColor,
                color: cfg.ctaTextColor,
                borderRadius: 8,
                padding: compact ? '8px 10px' : '10px 14px',
                textAlign: 'center',
                fontWeight: 900,
                fontSize: compact ? '0.72rem' : '0.84rem',
                letterSpacing: '0.03em',
                lineHeight: 1.25,
                marginTop: 2,
                whiteSpace: 'pre-wrap',
              }}
            >
              {cfg.ctaText}
            </div>
          </div>
        </div>

        {/* 4. Bottom Special Offer Box */}
        {cfg.showPromo !== false && cfg.promoOfferText && (
          <div
            style={{
              background: cfg.promoBgColor,
              border: `1.2px solid ${cfg.promoBorderColor}`,
              borderRadius: 8,
              padding: compact ? '6px 10px' : '8px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 8,
            }}
          >
            <Gift size={compact ? 16 : 20} color={cfg.promoIconColor} style={{ flexShrink: 0 }} />
            <span
              style={{
                fontSize: compact ? '0.68rem' : '0.78rem',
                fontWeight: 900,
                color: cfg.promoTextColor,
                letterSpacing: '-0.01em',
                lineHeight: 1.2,
              }}
            >
              {cfg.promoOfferText}
            </span>
          </div>
        )}

        {/* 5. Footer Protocol Note */}
        {cfg.showFooter !== false && cfg.footerProtocolText && (
          <div
            style={{
              textAlign: 'center',
              fontSize: compact ? '0.6rem' : '0.68rem',
              color: cfg.footerTextColor,
              fontWeight: 600,
            }}
          >
            {cfg.footerProtocolText}
          </div>
        )}
      </div>
    </div>
  );
}

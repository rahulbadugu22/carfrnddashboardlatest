import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  PackageX,
  Save,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import { api } from '../api';

const DEFAULT_SETTINGS = {
  orders_enabled: true,
  popup_badge: 'TEMPORARILY UNAVAILABLE',
  popup_title: 'Currently Out of Stock',
  popup_message:
    'Sorry! We are currently out of stock for CarFrnd Smart Tags due to high demand. Please check back soon.',
  popup_note: 'Existing activated CarFrnd Tags continue to work normally without any interruption.',
  cta_text: 'Got It',
};

export default function WebsiteOrdersControlCard({ defaultExpanded = false, onSaved = null }) {
  const [form, setForm] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getWebsiteOrdersSettings()
      .then((res) => {
        if (!active) return;
        const s = res?.settings || res || {};
        setForm({ ...DEFAULT_SETTINGS, ...s });
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load website orders setting.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistSettings = async (nextPayload, successMsg) => {
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const res = await api.updateWebsiteOrdersSettings(nextPayload);
      const saved = res?.settings || nextPayload;
      setForm({ ...DEFAULT_SETTINGS, ...saved });
      setNotice(successMsg);
      if (onSaved) onSaved(saved);
      setTimeout(() => setNotice(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to save website order settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = () => {
    const nextEnabled = !form.orders_enabled;
    const next = { ...form, orders_enabled: nextEnabled };
    if (!nextEnabled) setExpanded(true);
    persistSettings(
      next,
      nextEnabled
        ? 'Website orders are now LIVE. Customers can place orders normally.'
        : 'Website orders are now PAUSED. Customers will see your Out-of-Stock popup.'
    );
  };

  const handleSaveContent = (e) => {
    e.preventDefault();
    persistSettings(form, 'Out-of-stock popup content saved.');
  };

  const isEnabled = form.orders_enabled !== false;

  return (
    <div
      style={{
        background: '#FFFFFF',
        borderRadius: 14,
        border: `1.5px solid ${isEnabled ? '#A7F3D0' : '#FECDD3'}`,
        padding: '16px 18px',
        marginBottom: 20,
        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 260px' }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: isEnabled ? '#ECFDF5' : '#FFF1F2',
              color: isEnabled ? '#059669' : '#E11D48',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {isEnabled ? <ShoppingBag size={20} /> : <PackageX size={20} />}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 800, fontSize: '0.96rem', color: '#0F172A' }}>
                Website Order Availability
              </span>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: isEnabled ? '#ECFDF5' : '#FFF1F2',
                  color: isEnabled ? '#047857' : '#BE123C',
                  border: `1px solid ${isEnabled ? '#A7F3D0' : '#FECDD3'}`,
                }}
              >
                {loading ? 'Loading...' : isEnabled ? 'ON • ACCEPTING ORDERS' : 'OFF • OUT OF STOCK POPUP'}
              </span>
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 3 }}>
              {isEnabled
                ? 'Customers on carfrnd.com can checkout and pay normally. Switch OFF to display an out-of-stock popup.'
                : 'Checkout is paused. Tapping Place Order on the website displays your dynamic out-of-stock popup.'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setPreviewOpen(true)}
            style={{ whiteSpace: 'nowrap' }}
          >
            <Eye size={14} /> Preview Popup
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setExpanded((prev) => !prev)}
            style={{ whiteSpace: 'nowrap' }}
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            <span>{expanded ? 'Hide Message Editor' : 'Edit Popup Message'}</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={isEnabled}
            disabled={saving || loading}
            onClick={handleToggleEnabled}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 14px',
              borderRadius: 999,
              border: 'none',
              cursor: saving || loading ? 'not-allowed' : 'pointer',
              background: isEnabled ? '#059669' : '#E11D48',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.8rem',
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.12)',
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: '#FFFFFF',
              }}
            />
            <span>{isEnabled ? 'Orders: ON' : 'Orders: OFF'}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="alert alert-success" style={{ marginTop: 12, marginBottom: 0 }}>
          <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="alert alert-error" style={{ marginTop: 12, marginBottom: 0 }}>
          <span>{error}</span>
        </div>
      )}

      {expanded && (
        <form
          onSubmit={handleSaveContent}
          style={{
            marginTop: 16,
            paddingTop: 16,
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            <div className="field">
              <label>Popup Badge Label</label>
              <input
                className="input"
                value={form.popup_badge}
                onChange={(e) => setForm({ ...form, popup_badge: e.target.value })}
                placeholder="TEMPORARILY UNAVAILABLE"
              />
            </div>

            <div className="field">
              <label>Popup Title *</label>
              <input
                className="input"
                value={form.popup_title}
                onChange={(e) => setForm({ ...form, popup_title: e.target.value })}
                placeholder="Currently Out of Stock"
                required
              />
            </div>

            <div className="field">
              <label>Close Button Text *</label>
              <input
                className="input"
                value={form.cta_text}
                onChange={(e) => setForm({ ...form, cta_text: e.target.value })}
                placeholder="Got It"
                required
              />
            </div>
          </div>

          <div className="field">
            <label>Popup Message *</label>
            <textarea
              className="input"
              rows={2}
              value={form.popup_message}
              onChange={(e) => setForm({ ...form, popup_message: e.target.value })}
              placeholder="Sorry! We are currently out of stock for CarFrnd Smart Tags due to high demand. Please check back soon."
              required
              style={{ resize: 'vertical' }}
            />
          </div>

          <div className="field">
            <label>Bottom Info Note (Optional)</label>
            <input
              className="input"
              value={form.popup_note}
              onChange={(e) => setForm({ ...form, popup_note: e.target.value })}
              placeholder="Existing activated CarFrnd Tags continue to work normally without any interruption."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : 'Save Popup Content'}
            </button>
          </div>
        </form>
      )}

      {previewOpen && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 9999 }}
          onClick={() => setPreviewOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 420,
              background: '#FFFFFF',
              borderRadius: 20,
              padding: '26px 24px 22px',
              boxShadow: '0 24px 50px rgba(15, 23, 42, 0.25)',
              position: 'relative',
              textAlign: 'center',
            }}
          >
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              aria-label="Close preview"
              style={{
                position: 'absolute',
                top: 14,
                right: 14,
                width: 32,
                height: 32,
                borderRadius: '50%',
                border: '1px solid #E2E8F0',
                background: '#F8FAFC',
                color: '#475569',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>

            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: '#FFF1F2',
                border: '1px solid #FECDD3',
                color: '#E11D48',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
              }}
            >
              <PackageX size={28} />
            </div>

            <div>
              <span
                style={{
                  display: 'inline-block',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  color: '#BE123C',
                  background: '#FFF1F2',
                  border: '1px solid #FECDD3',
                  padding: '3px 10px',
                  borderRadius: 999,
                  marginBottom: 10,
                }}
              >
                {form.popup_badge || 'TEMPORARILY UNAVAILABLE'}
              </span>
            </div>

            <h3 style={{ margin: '0 0 8px', fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
              {form.popup_title || 'Currently Out of Stock'}
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: '#475569', lineHeight: 1.55 }}>
              {form.popup_message}
            </p>

            {form.popup_note && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  color: '#334155',
                  fontSize: '0.78rem',
                  lineHeight: 1.45,
                  marginBottom: 16,
                }}
              >
                <ShieldCheck size={16} color="#059669" style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{form.popup_note}</span>
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={() => setPreviewOpen(false)}
            >
              {form.cta_text || 'Got It'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

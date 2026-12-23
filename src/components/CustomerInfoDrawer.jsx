import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Car,
  CheckCircle2,
  Flame,
  HeartPulse,
  PhoneCall,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function CustomerInfoDrawer({ record, onClose, onSosCreated }) {
  const { user, hasPermission } = useAuth();
  const [callState, setCallState] = useState(null);
  const [callingType, setCallingType] = useState('');
  const [sosNote, setSosNote] = useState('');
  const [sosSubmitting, setSosSubmitting] = useState('');
  const [sosResult, setSosResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!callState?.call_sid || callState?.mode !== 'live') return;
    if (['completed', 'failed', 'busy', 'no-answer', 'canceled'].includes(callState.status)) return;

    const timer = setInterval(async () => {
      try {
        const res = await api.getCallStatus(callState.call_sid);
        if (res?.status) {
          setCallState((prev) => (prev ? { ...prev, status: res.status } : prev));
        }
      } catch {
        // ignore transient poll errors
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [callState?.call_sid, callState?.mode, callState?.status]);

  if (!record) return null;

  const handleExotelCall = async (targetType) => {
    setError('');
    setCallingType(targetType);
    setCallState(null);
    try {
      const res = await api.initiateExotelCall(record.sticker_id, targetType);
      setCallState(res.call);
    } catch (err) {
      setError(err.message);
    } finally {
      setCallingType('');
    }
  };

  const handleTriggerSos = async (alertType) => {
    setError('');
    setSosSubmitting(alertType);
    setSosResult(null);
    try {
      const res = await api.createSos({
        sticker_id: record.sticker_id,
        alert_type: alertType,
        notes: sosNote,
      });
      setSosResult(res.alert);
      setSosNote('');
      if (onSosCreated) onSosCreated(res.alert);
    } catch (err) {
      setError(err.message);
    } finally {
      setSosSubmitting('');
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Customer Details Popup">
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Sticker #{record.sticker_id}
              </span>
              <span className="badge badge-success">Active</span>
            </div>
            <h3 style={{ margin: 0, fontSize: 20, color: '#fff' }}>{record.customer_name}</h3>
            <div style={{ fontSize: 13, color: '#FBCFE8', marginTop: 3 }}>
              {record.apartment_name} • Block {record.block}, Flat {record.flat_number}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'transparent' }}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          {error && (
            <div className="alert alert-error">
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          {callState && (
            <div className="alert alert-success">
              <PhoneCall size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <strong>
                  Calling via Exotel ({callState.status || 'queued'})...
                </strong>
                <div style={{ fontSize: 12.5, marginTop: 2 }}>{callState.message}</div>
                <div className="mono" style={{ fontSize: 11.5, marginTop: 4 }}>
                  Call ID: {callState.call_sid} • Line: {callState.virtual_number || '09513886363'} • Max: {callState.time_limit_seconds || 90}s • Your Phone: {callState.caller_phone}
                </div>
              </div>
            </div>
          )}

          {sosResult && (
            <div className="alert alert-warning">
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <strong>SOS Alert Saved: {sosResult.alert_code}</strong>
                <div style={{ fontSize: 12.5, marginTop: 2 }}>
                  <strong>{sosResult.alert_type.toUpperCase()}</strong> alert is now marked <strong>{sosResult.status}</strong> and visible on the dashboards.
                </div>
              </div>
            </div>
          )}

          {/* Customer Information */}
          <section className="info-block">
            <h4 className="info-block-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <User size={14} /> Owner Details
            </h4>
            <div className="info-row">
              <span className="info-label">Name</span>
              <span className="info-val">{record.customer_name}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Phone Number</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="info-val mono">{record.customer_phone}</span>
                {hasPermission('calls.initiate') && (
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    disabled={callingType === 'customer'}
                    onClick={() => handleExotelCall('customer')}
                  >
                    <PhoneCall size={13} />
                    {callingType === 'customer' ? 'Calling...' : 'Call'}
                  </button>
                )}
              </div>
            </div>
            <div className="info-row">
              <span className="info-label">Emergency Contact</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="info-val mono">{record.emergency_contact}</span>
                {hasPermission('calls.initiate') && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={callingType === 'emergency_contact'}
                    onClick={() => handleExotelCall('emergency_contact')}
                  >
                    <PhoneCall size={13} />
                    {callingType === 'emergency_contact' ? 'Calling...' : 'Call'}
                  </button>
                )}
              </div>
            </div>
            <div className="info-row">
              <span className="info-label">Apartment</span>
              <span className="info-val" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Building2 size={13} /> {record.apartment_name}
              </span>
            </div>
            <div className="info-row">
              <span className="info-label">Block & Flat</span>
              <span className="info-val">
                Block {record.block}, Flat {record.flat_number}
              </span>
            </div>
            {user?.phone && (
              <div className="info-row">
                <span className="info-label">Your Security Phone</span>
                <span className="info-val mono">{user.phone}</span>
              </div>
            )}
          </section>

          {/* Vehicle Information */}
          <section className="info-block">
            <h4 className="info-block-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Car size={14} /> Vehicle Details
            </h4>
            <div className="info-row">
              <span className="info-label">Sticker ID</span>
              <span className="info-val mono">#{record.sticker_id}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Vehicle Number</span>
              <span className="plate-pill">{record.vehicle_reg_number}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Vehicle Make</span>
              <span className="info-val">{record.vehicle_make}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Vehicle Model</span>
              <span className="info-val">{record.vehicle_model}</span>
            </div>
          </section>

          {/* Security Emergency SOS Controls */}
          {hasPermission('sos.create') && (
            <section className="info-block" style={{ background: '#FFF7ED', borderColor: '#FED7AA' }}>
              <h4 className="info-block-title" style={{ color: '#9A3412', display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldAlert size={14} /> Send Emergency SOS Alert
              </h4>
              <div className="field" style={{ marginBottom: 12 }}>
                <label htmlFor="sos-note">Short Note (Optional)</label>
                <input
                  id="sos-note"
                  className="input"
                  placeholder="Example: Gate 2 basement ramp..."
                  value={sosNote}
                  onChange={(e) => setSosNote(e.target.value)}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={Boolean(sosSubmitting)}
                  onClick={() => handleTriggerSos('medical')}
                >
                  <HeartPulse size={16} />
                  {sosSubmitting === 'medical' ? 'Sending...' : 'Medical Emergency SOS'}
                </button>
                <button
                  type="button"
                  className="btn btn-warning"
                  disabled={Boolean(sosSubmitting)}
                  onClick={() => handleTriggerSos('fire')}
                >
                  <Flame size={16} />
                  {sosSubmitting === 'fire' ? 'Sending...' : 'Fire Emergency SOS'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ background: '#1E293B', boxShadow: 'none' }}
                  disabled={Boolean(sosSubmitting)}
                  onClick={() => handleTriggerSos('police')}
                >
                  <ShieldAlert size={16} />
                  {sosSubmitting === 'police' ? 'Sending...' : 'Police Assistance SOS'}
                </button>
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}

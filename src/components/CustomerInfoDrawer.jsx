import React, { useMemo, useState } from 'react';
import {
  Building2,
  Car,
  Flame,
  PhoneCall,
  Shield,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toTelHref } from './SecurityEmergencyStationsPanel';

export default function CustomerInfoDrawer({ record, onClose }) {
  const { user, hasPermission } = useAuth();
  const [selectedStaffId, setSelectedStaffId] = useState('');

  const customerTelHref = record ? toTelHref(record.customer_phone) : '';
  const emergencyTelHref = record ? toTelHref(record.emergency_contact) : '';

  const staffOptions = useMemo(() => {
    if (!record) return [];
    const list = [];
    const ownStations = Array.isArray(user?.emergency_stations) ? user.emergency_stations : [];
    if (ownStations.length > 0 && user) {
      list.push({
        id: `user-${user.id}`,
        label: `${user.full_name} (@${user.username})`,
        emergency_stations: ownStations,
      });
    }
    if (user?.is_super_admin && Array.isArray(record.security_contacts)) {
      for (const sc of record.security_contacts) {
        if (sc.id === user.id) continue;
        list.push({
          id: `user-${sc.id}`,
          label: `${sc.full_name} (@${sc.username})${sc.apartment_name ? ` — ${sc.apartment_name}` : ''}`,
          emergency_stations: Array.isArray(sc.emergency_stations) ? sc.emergency_stations : [],
        });
      }
    }
    return list;
  }, [record, user]);

  const activeStaff = useMemo(() => {
    if (!staffOptions.length) return null;
    if (selectedStaffId) {
      const found = staffOptions.find((s) => s.id === selectedStaffId);
      if (found) return found;
    }
    return staffOptions[0];
  }, [staffOptions, selectedStaffId]);

  if (!record) return null;

  const displayedStations = activeStaff?.emergency_stations || [];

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
                {hasPermission('calls.initiate') && customerTelHref && (
                  <a
                    href={customerTelHref}
                    className="btn btn-success btn-sm"
                    style={{ textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0 }}
                  >
                    <PhoneCall size={13} />
                    Call
                  </a>
                )}
              </div>
            </div>
            <div className="info-row">
              <span className="info-label">Emergency Contact</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="info-val mono">{record.emergency_contact}</span>
                {hasPermission('calls.initiate') && emergencyTelHref && (
                  <a
                    href={emergencyTelHref}
                    className="btn btn-primary btn-sm"
                    style={{ textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0 }}
                  >
                    <PhoneCall size={13} />
                    Call
                  </a>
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

          {/* Nearby Police & Fire Station Direct Call Contacts */}
          <section className="info-block" style={{ background: '#FFF7ED', borderColor: '#FED7AA' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
              <h4 className="info-block-title" style={{ color: '#9A3412', display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
                <Shield size={14} /> Nearby Police & Fire Stations
              </h4>
              {staffOptions.length > 1 && (
                <select
                  className="select"
                  style={{ width: '100%', maxWidth: '100%', padding: '7px 10px', fontSize: 12.5, background: '#fff' }}
                  value={activeStaff?.id || ''}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  aria-label="Preview security person contacts"
                >
                  {staffOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {staffOptions.length === 1 && user?.is_super_admin && !user?.emergency_stations?.length && (
              <div style={{ fontSize: 11.5, color: '#9A3412', marginBottom: 8 }}>
                Showing stations assigned to <strong>{activeStaff.label}</strong>
              </div>
            )}

            {displayedStations.length === 0 ? (
              <div style={{ fontSize: 13, color: '#78350F', lineHeight: 1.45 }}>
                No nearby Police or Fire station numbers have been added for this security account yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {displayedStations.map((st, idx) => {
                  const isFire = st.type === 'fire';
                  const telHref = toTelHref(st.phone);
                  return (
                    <div
                      key={`${st.type}-${idx}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#FFFFFF',
                        border: `1px solid ${isFire ? '#FDBA74' : '#CBD5E1'}`,
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
                          {isFire ? <Flame size={14} color="#EA580C" style={{ flexShrink: 0 }} /> : <Shield size={14} color="#1E293B" style={{ flexShrink: 0 }} />}
                          <span style={{ overflowWrap: 'anywhere' }}>{st.station_name || (isFire ? 'Nearby Fire Station' : 'Nearby Police Station')}</span>
                        </div>
                        <div className="mono" style={{ fontSize: 12.5, color: '#475569', marginTop: 2 }}>
                          {st.phone}
                        </div>
                      </div>
                      {telHref && (
                        <a
                          href={telHref}
                          className={`btn btn-sm ${isFire ? 'btn-warning' : 'btn-primary'}`}
                          style={{
                            textDecoration: 'none',
                            flexShrink: 0,
                            whiteSpace: 'nowrap',
                            ...(isFire ? {} : { background: '#1E293B', boxShadow: 'none' }),
                          }}
                        >
                          <PhoneCall size={13} /> Call
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}

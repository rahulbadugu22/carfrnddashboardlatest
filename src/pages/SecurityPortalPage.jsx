import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertTriangle,
  Building2,
  Camera,
  CameraOff,
  Car,
  Phone,
  QrCode,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import CustomerInfoDrawer from '../components/CustomerInfoDrawer';
import SecurityEmergencyStationsPanel from '../components/SecurityEmergencyStationsPanel';

export default function SecurityPortalPage() {
  const { user, hasPermission } = useAuth();
  const [stickerInput, setStickerInput] = useState('');
  const [vehicleInput, setVehicleInput] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [cameraActive, setCameraActive] = useState(false);
  const scannerRef = useRef(null);

  const loadSosAlerts = async () => {
    if (!hasPermission('sos.view')) return;
    try {
      const res = await api.getSosAlerts();
      setSosAlerts(res.alerts || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadSosAlerts();
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const extractStickerId = (rawValue) => {
    const str = String(rawValue || '').trim();
    const match = str.match(/\/(?:qr|scan)\/([A-Za-z0-9_-]+)/i);
    if (match) return match[1];
    try {
      const url = new URL(str);
      const q = url.searchParams.get('sticker');
      if (q) return q;
    } catch {
      // not a url
    }
    return str;
  };

  const handleScanLookup = async (rawId) => {
    const id = extractStickerId(rawId);
    if (!id) {
      setLookupError('Please enter or scan a QR Sticker ID.');
      return;
    }
    setLookupError('');
    setLoading(true);
    try {
      const res = await api.securityScanQr(id);
      setSelectedRecord(res.record);
    } catch (err) {
      setSelectedRecord(null);
      setLookupError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVehicleSearch = async (reg) => {
    const clean = String(reg || '').trim();
    if (!clean) {
      setLookupError('Please enter a Vehicle Number.');
      return;
    }
    setLookupError('');
    setLoading(true);
    try {
      const res = await api.securitySearchVehicle(clean);
      setSelectedRecord(res.record);
    } catch (err) {
      setSelectedRecord(null);
      setLookupError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleCamera = async () => {
    if (cameraActive) {
      if (scannerRef.current) {
        await scannerRef.current.stop().catch(() => {});
        scannerRef.current = null;
      }
      setCameraActive(false);
      return;
    }

    setLookupError('');
    setCameraActive(true);
    setTimeout(async () => {
      try {
        const html5QrCode = new Html5Qrcode('security-qr-reader');
        scannerRef.current = html5QrCode;
        await html5QrCode.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 230, height: 230 } },
          async (decodedText) => {
            await html5QrCode.stop().catch(() => {});
            scannerRef.current = null;
            setCameraActive(false);
            const extracted = extractStickerId(decodedText);
            setStickerInput(extracted);
            handleScanLookup(extracted);
          },
          () => {}
        );
      } catch (err) {
        setCameraActive(false);
        setLookupError(
          `Camera could not start (${err?.message || 'permission needed'}). Enter the Sticker ID below instead.`
        );
      }
    }, 50);
  };

  const handleSosStatusChange = async (alertId, nextStatus) => {
    try {
      await api.updateSosStatus(alertId, nextStatus);
      loadSosAlerts();
    } catch (err) {
      setLookupError(err.message);
    }
  };

  return (
    <div>
      {/* Security Officer Assignment Header */}
      <div
        className="card"
        style={{
          marginBottom: 20,
          background: 'linear-gradient(135deg, #0F172A 0%, #3B0764 55%, #BE185D 100%)',
          color: '#fff',
          border: 'none',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#FBCFE8', fontWeight: 700 }}>
              Gate Security Desk
            </div>
            <h1 style={{ margin: '4px 0 6px', fontSize: 24, color: '#fff' }}>
              {user?.is_super_admin
                ? 'All Apartments (Super Admin View)'
                : user?.apartment_name || 'No Apartment Assigned'}
            </h1>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13.5, color: 'rgba(255,255,255,0.88)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Building2 size={15} /> Apartment: <strong style={{ color: '#fff' }}>{user?.apartment_name || 'All'}</strong>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Phone size={15} /> Your Phone: <strong className="mono" style={{ color: '#fff' }}>{user?.phone || 'Not Set'}</strong>
              </span>
            </div>
          </div>
          <span
            style={{
              background: 'rgba(255,255,255,0.16)',
              color: '#fff',
              padding: '6px 14px',
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: 700,
            }}
          >
            Only Your Apartment Vehicles Allowed
          </span>
        </div>
      </div>

      {lookupError && (
        <div className="alert alert-error" style={{ marginBottom: 18 }} role="alert">
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Cannot Open Vehicle Info:</strong>
            <div>{lookupError}</div>
          </div>
        </div>
      )}

      {/* Two Core Security Options */}
      <div className="grid-2" style={{ marginBottom: 22 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <QrCode size={18} color="#FF2B85" /> Scan QR Code
            </h3>
            {hasPermission('security.scan_qr') && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={toggleCamera}>
                {cameraActive ? <CameraOff size={14} /> : <Camera size={14} />}
                {cameraActive ? 'Close Camera' : 'Open Camera'}
              </button>
            )}
          </div>

          {!hasPermission('security.scan_qr') ? (
            <div className="alert alert-warning">Your account does not have permission to scan QR codes.</div>
          ) : (
            <>
              {cameraActive && (
                <div
                  id="security-qr-reader"
                  style={{ width: '100%', maxWidth: 340, margin: '0 auto 14px', borderRadius: 12, overflow: 'hidden' }}
                />
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleScanLookup(stickerInput);
                }}
                style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
              >
                <input
                  className="input mono"
                  style={{ flex: '1 1 200px', minWidth: 0 }}
                  placeholder="Enter Tag ID (e.g. CF-APT-000001)"
                  value={stickerInput}
                  onChange={(e) => setStickerInput(e.target.value.toUpperCase())}
                />
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <Search size={15} /> Check QR
                </button>
              </form>
              <div style={{ marginTop: 10, fontSize: 12, color: '#64748B' }}>
                Enter the full Tag ID printed below the QR code (e.g. <span className="mono">CF-APT-000001</span>) or scan with the camera.
              </div>
            </>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Car size={18} color="#FF2B85" /> Enter Vehicle Number
            </h3>
          </div>

          {!hasPermission('security.search_vehicle') ? (
            <div className="alert alert-warning">Your account does not have permission to search vehicle numbers.</div>
          ) : (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleVehicleSearch(vehicleInput);
                }}
                style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
              >
                <input
                  className="input mono"
                  style={{ flex: '1 1 200px', minWidth: 0 }}
                  placeholder="Vehicle Number (e.g. MH01AB1234)"
                  value={vehicleInput}
                  onChange={(e) => setVehicleInput(e.target.value.toUpperCase())}
                />
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <Search size={15} /> Find Vehicle
                </button>
              </form>
              <div style={{ marginTop: 10, fontSize: 12, color: '#64748B' }}>
                Spaces and hyphens are ignored automatically when searching vehicle plates.
              </div>
            </>
          )}
        </div>
      </div>

      {/* Apartment Relevant SOS Alerts */}
      {hasPermission('sos.view') && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldAlert size={18} color="#EF4444" />
              {user?.is_super_admin ? 'All Emergency SOS Alerts' : `Emergency Alerts — ${user?.apartment_name}`}
            </h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadSosAlerts}>
              Refresh
            </button>
          </div>
          {sosAlerts.length === 0 ? (
            <div style={{ color: '#64748B', fontSize: 14 }}>No emergency alerts for your apartment.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Alert ID</th>
                    <th>Type</th>
                    <th>Owner & Flat</th>
                    <th>Vehicle</th>
                    <th>Status</th>
                    <th>Update Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sosAlerts.map((alert) => (
                    <tr key={alert.id}>
                      <td>
                        <div className="mono" style={{ fontWeight: 700 }}>{alert.alert_code}</div>
                        <div style={{ fontSize: 12, color: '#64748B' }}>Sent by {alert.triggered_by_name}</div>
                      </td>
                      <td style={{ textTransform: 'capitalize', fontWeight: 700 }}>{alert.alert_type}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{alert.customer_name}</div>
                        <div style={{ fontSize: 12, color: '#64748B' }}>
                          {alert.apartment_name} • Block {alert.block}-{alert.flat_number}
                        </div>
                      </td>
                      <td>
                        <span className="plate-pill">{alert.vehicle_reg_number}</span>
                        <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>
                          Sticker #{alert.sticker_id}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            alert.status === 'New'
                              ? 'badge-danger'
                              : alert.status === 'Acknowledged'
                              ? 'badge-warning'
                              : 'badge-success'
                          }`}
                        >
                          {alert.status}
                        </span>
                      </td>
                      <td>
                        {hasPermission('sos.manage_status') && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            {alert.status === 'New' && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleSosStatusChange(alert.id, 'Acknowledged')}
                              >
                                Acknowledge
                              </button>
                            )}
                            {alert.status !== 'Resolved' && (
                              <button
                                type="button"
                                className="btn btn-success btn-sm"
                                onClick={() => handleSosStatusChange(alert.id, 'Resolved')}
                              >
                                Mark Resolved
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Admin Dynamic Configuration for Security Officer Nearby Stations */}
      {hasPermission('users.manage') && (
        <div style={{ marginTop: 18 }}>
          <SecurityEmergencyStationsPanel />
        </div>
      )}

      <CustomerInfoDrawer
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
      />
    </div>
  );
}

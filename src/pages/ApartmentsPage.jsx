import React, { useEffect, useState } from 'react';
import { Building2, Plus, X } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function ApartmentsPage() {
  const { hasPermission } = useAuth();
  const [apartments, setApartments] = useState([]);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', city: '', address: '', blocks: 'A, B, C' });

  const loadApartments = async () => {
    try {
      const res = await api.getApartments();
      setApartments(res.apartments || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadApartments();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', code: '', city: '', address: '', blocks: 'A, B, C' });
    setModalOpen(true);
  };

  const openEdit = (apt) => {
    setEditing(apt);
    setForm({
      name: apt.name,
      code: apt.code,
      city: apt.city,
      address: apt.address,
      blocks: (apt.blocks || []).join(', '),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await api.updateApartment(editing.id, form);
      } else {
        await api.createApartment(form);
      }
      setModalOpen(false);
      loadApartments();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="card-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Apartments</h1>
          <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 13.5 }}>
            Apartments and residential blocks connected to CarFrnd.
          </p>
        </div>
        {hasPermission('apartments.manage') && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Apartment
          </button>
        )}
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="grid-2">
        {apartments.map((apt) => (
          <div key={apt.id} className="card">
            <div className="card-header">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Building2 size={18} color="#FF2B85" />
                  <h3 className="card-title">{apt.name}</h3>
                </div>
                <div className="mono" style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>
                  Code: {apt.code} • {apt.city || 'India'}
                </div>
              </div>
              <span className={`badge ${apt.is_active ? 'badge-success' : 'badge-neutral'}`}>
                {apt.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>

            <p style={{ margin: '0 0 12px', fontSize: 13.5, color: '#475569' }}>{apt.address || 'No address added'}</p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              {(apt.blocks || []).map((b) => (
                <span key={b} className="badge badge-neutral">Block {b}</span>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, background: '#F8FAFC', padding: 12, borderRadius: 12, border: '1px solid #E2E8F0' }}>
              <div>
                <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700 }}>ACTIVE QRs</div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{apt.active_qrs ?? 0}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700 }}>OWNERS</div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{apt.total_customers ?? 0}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700 }}>GUARDS</div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{apt.security_count ?? 0}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700 }}>OPEN SOS</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: apt.open_sos > 0 ? '#DC2626' : '#0F172A' }}>
                  {apt.open_sos ?? 0}
                </div>
              </div>
            </div>

            {hasPermission('apartments.manage') && (
              <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(apt)}>
                  Edit Details
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="card-title">{editing ? 'Edit Apartment' : 'Add New Apartment'}</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSave} className="form-grid">
              <div className="field field-full">
                <label>Apartment Name</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Example: Sobha Dream Acres"
                  required
                />
              </div>
              <div className="field">
                <label>Short Code</label>
                <input
                  className="input mono"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="Example: SOBHA-C"
                  required
                />
              </div>
              <div className="field">
                <label>City</label>
                <input
                  className="input"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Example: Bengaluru"
                />
              </div>
              <div className="field field-full">
                <label>Blocks / Towers (comma separated)</label>
                <input
                  className="input"
                  value={form.blocks}
                  onChange={(e) => setForm({ ...form, blocks: e.target.value })}
                  placeholder="A, B, C, D"
                />
              </div>
              <div className="field field-full">
                <label>Address</label>
                <input
                  className="input"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="field-full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editing ? 'Save Changes' : 'Add Apartment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

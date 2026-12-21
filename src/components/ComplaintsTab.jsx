import React, { useState, useEffect, useCallback } from 'react';
import { 
  AlertTriangle, 
  Search, 
  Filter, 
  MessageSquareWarning, 
  User, 
  Tag, 
  Phone,
  Calendar,
  AlertCircle,
  MoreVertical,
  CheckCircle,
  Clock,
  X
} from 'lucide-react';
import { API_ENDPOINTS, getAuthHeaders } from '../config/api';

export default function ComplaintsTab() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    complaintAgainst: 'Company', // Company, Dealer, Customer
    againstName: '', // e.g. Customer Name, Dealer Name
    againstPhone: '', 
    complainantName: '',
    complainantPhone: '',
    severity: 'Normal', // Normal, High, Emergency
    reason: '',
    description: ''
  });

  // Complaints Data (Live from PostgreSQL)
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadComplaints = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(API_ENDPOINTS.complaints, { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setComplaints(Array.isArray(data.complaints) ? data.complaints : []);
      }
    } catch (err) {
      console.error('Failed to load complaints:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(API_ENDPOINTS.complaints, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok && data.complaint) {
        setComplaints(prev => [data.complaint, ...prev]);
        setShowModal(false);
        setFormData({
          complaintAgainst: 'Company',
          againstName: '',
          againstPhone: '',
          complainantName: '',
          complainantPhone: '',
          severity: 'Normal',
          reason: '',
          description: ''
        });
      }
    } catch (err) {
      console.error('Submit complaint error:', err);
    }
  };

  const handleStatusToggle = async (complaint) => {
    const nextStatus = complaint.status === 'Open' ? 'In Progress' : complaint.status === 'In Progress' ? 'Resolved' : 'Open';
    try {
      const res = await fetch(API_ENDPOINTS.complaintStatus(complaint.id), {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setComplaints(prev => prev.map(c => c.id === complaint.id ? { ...c, status: nextStatus } : c));
      }
    } catch (err) {
      console.error('Update complaint status error:', err);
    }
  };

  const getSeverityPill = (severity) => {
    switch (severity) {
      case 'Emergency': return <span className="status-pill red"><AlertTriangle size={12}/> Emergency</span>;
      case 'High': return <span className="status-pill orange"><AlertCircle size={12}/> High</span>;
      default: return <span className="status-pill blue"><Clock size={12}/> Normal</span>;
    }
  };

  const filteredComplaints = complaints.filter(c => {
    const matchesSearch = c.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          c.complainant.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          c.againstDetails.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div>
      {/* Page Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Support & Complaints</h1>
          <p className="page-subtitle">
            Manage complaints filed against the company, dealers, or other customers. Track status, severity, and resolution.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <MessageSquareWarning size={16} />
          <span>File New Complaint</span>
        </button>
      </div>

      {/* Filters */}
      <div className="dashboard-card" style={{ padding: '16px 22px', marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 300px' }}>
            <Search size={15} color="#94A3B8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input 
              type="text" 
              placeholder="Search by ID, Complainant, or Details..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', padding: '9px 12px 9px 36px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: 600, outline: 'none' }}
            />
          </div>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem', color: '#334155', fontWeight: 600, outline: 'none', minWidth: 140 }}
          >
            <option value="All">All Status</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '18px 22px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>All Complaints</h3>
          <span className="status-pill blue">{filteredComplaints.length} Records</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
          <thead>
            <tr>
              <th>Ticket ID</th>
              <th>Date</th>
              <th>Complainant Details</th>
              <th>Complaint Against</th>
              <th>Reason & Severity</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredComplaints.length > 0 ? (
              filteredComplaints.map(complaint => (
                <tr key={complaint.id}>
                  <td style={{ fontWeight: 700, color: '#0B3C95' }}>{complaint.ticketCode || complaint.id}</td>
                  <td style={{ color: '#475569', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={14} />
                      {new Date(complaint.date).toLocaleDateString('en-IN')}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#0F172A' }}>{complaint.complainant}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Phone size={12}/> {complaint.complainantPhone}
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                      {complaint.against}
                    </span>
                    <div style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.85rem' }}>
                      {complaint.againstDetails}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#334155', marginBottom: 6 }}>{complaint.reason}</div>
                    {getSeverityPill(complaint.severity)}
                  </td>
                  <td>
                    <span className={`status-pill ${complaint.status === 'Resolved' ? 'green' : 'orange'}`}>
                      {complaint.status}
                    </span>
                  </td>
                  <td>
                    <button className="btn-secondary" style={{ padding: '5px 10px', fontSize: '0.75rem' }} onClick={() => handleStatusToggle(complaint)} title="Advance Status">
                      {complaint.status === 'Open' ? 'Start Review' : complaint.status === 'In Progress' ? 'Mark Resolved' : 'Reopen'}
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                  No complaints found matching the criteria.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-card" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h3>File New Complaint</h3>
              <button className="icon-btn" onClick={() => setShowModal(false)}><X size={20}/></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: 16 }}>
                  <label className="form-label" style={{ fontWeight: 700 }}>Complainant Details (Who is filing?)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <input required type="text" className="form-input" placeholder="Complainant Name" value={formData.complainantName} onChange={e => setFormData({...formData, complainantName: e.target.value})} />
                    <input required type="text" className="form-input" placeholder="Phone Number" value={formData.complainantPhone} onChange={e => setFormData({...formData, complainantPhone: e.target.value})} />
                  </div>
                </div>

              <div style={{ marginBottom: 16, padding: 12, background: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                <label className="form-label" style={{ fontWeight: 700, color: '#0F172A' }}>Complaint Against</label>
                <select 
                  className="form-input" 
                  style={{ marginBottom: 10 }}
                  value={formData.complaintAgainst}
                  onChange={e => setFormData({...formData, complaintAgainst: e.target.value})}
                >
                  <option value="Company">The Company (CarFrnd)</option>
                  <option value="Dealer">A Dealer / Partner</option>
                  <option value="Customer">Another Customer</option>
                </select>
                
                {formData.complaintAgainst !== 'Company' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <input required type="text" className="form-input" placeholder={`${formData.complaintAgainst} Name / Tag ID`} value={formData.againstName} onChange={e => setFormData({...formData, againstName: e.target.value})} />
                    <input type="text" className="form-input" placeholder={`${formData.complaintAgainst} Phone (Optional)`} value={formData.againstPhone} onChange={e => setFormData({...formData, againstPhone: e.target.value})} />
                  </div>
                )}
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="form-label" style={{ fontWeight: 700 }}>Reason / Category</label>
                    <input required type="text" className="form-input" placeholder="e.g. Wrong Parking, App Issue" value={formData.reason} onChange={e => setFormData({...formData, reason: e.target.value})} />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontWeight: 700 }}>Severity</label>
                    <select 
                      className="form-input" 
                      value={formData.severity}
                      onChange={e => setFormData({...formData, severity: e.target.value})}
                    >
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Emergency">🚨 Emergency</option>
                    </select>
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label className="form-label" style={{ fontWeight: 700 }}>Detailed Description</label>
                <textarea 
                  required
                  className="form-input" 
                  rows="4" 
                  placeholder="Describe the complaint in detail..."
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                />
              </div>

              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Submit Complaint</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

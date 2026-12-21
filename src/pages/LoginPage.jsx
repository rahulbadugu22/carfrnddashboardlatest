import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Lock, Mail, QrCode, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(identifier.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-shell">
        {/* Left Brand & Control Panel Overview */}
        <div className="login-hero">
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                background: '#FFFFFF',
                padding: '9px 15px',
                borderRadius: 12,
                marginBottom: 24,
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.18)',
              }}
            >
              <img src="/carfrndlogo.png" alt="CarFrnd" style={{ height: 32, width: 'auto' }} />
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 999,
                background: 'rgba(255, 255, 255, 0.14)',
                color: '#FBCFE8',
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                marginBottom: 14,
              }}
            >
              <ShieldCheck size={13} /> Operations &amp; Security Control Center
            </div>

            <h1 style={{ fontSize: 28, lineHeight: 1.22, margin: '0 0 14px', color: '#FFFFFF', fontWeight: 800 }}>
              CarFrnd Command Portal
            </h1>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.85)', fontSize: 14.5, lineHeight: 1.65 }}>
              Centralized management for Sector QR generation, Razorpay website orders, customer privacy calling, and emergency SOS monitoring.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 28 }}>
            {[
              {
                icon: QrCode,
                title: 'Unified Sector QR Studio',
                desc: 'Dynamic sticker templates, serial tracking & custom activation fields.',
              },
              {
                icon: ShieldAlert,
                title: 'Role-Based Access & Security',
                desc: 'Scoped permissions for Super Admins, Apartment Managers & Gate Guards.',
              },
              {
                icon: CheckCircle2,
                title: 'Real-Time Website & Order Sync',
                desc: 'Live Razorpay order fulfillment, OTP activations & masked call logs.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      background: 'rgba(255, 255, 255, 0.16)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={16} color="#FFFFFF" />
                  </div>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: '#FFFFFF' }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)', marginTop: 2 }}>{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Clean Sign In Form */}
        <div className="login-form-panel">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: '#FF2B85',
              fontWeight: 800,
              fontSize: 12,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              marginBottom: 8,
            }}
          >
            <ShieldCheck size={16} /> Authorized Personnel Only
          </div>
          <h2 style={{ margin: '0 0 6px', fontSize: 26, fontWeight: 800, color: '#0F172A' }}>
            Sign in to Dashboard
          </h2>
          <p style={{ margin: '0 0 24px', color: '#64748B', fontSize: 14 }}>
            Use your registered email address, mobile number, or username.
          </p>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 18 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="field">
              <label htmlFor="login-id">Email, Mobile Number, or Username</label>
              <div style={{ position: 'relative' }}>
                <Mail
                  size={16}
                  style={{
                    position: 'absolute',
                    left: 13,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#94A3B8',
                  }}
                />
                <input
                  id="login-id"
                  className="input"
                  style={{ paddingLeft: 38 }}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your email or mobile number"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="login-pw">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock
                  size={16}
                  style={{
                    position: 'absolute',
                    left: 13,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#94A3B8',
                  }}
                />
                <input
                  id="login-pw"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  style={{ paddingLeft: 38, paddingRight: 42 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  title={showPassword ? 'Hide password' : 'View password'}
                  aria-label={showPassword ? 'Hide password' : 'View password'}
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    color: '#64748B',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ width: '100%', padding: '12px 18px', fontSize: 15, marginTop: 4 }}
            >
              <Lock size={16} />
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </form>

          <div
            style={{
              marginTop: 26,
              paddingTop: 18,
              borderTop: '1px solid #E2E8F0',
              fontSize: 12.5,
              color: '#64748B',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span>Secured by CarFrnd RBAC</span>
            <span>© {new Date().getFullYear()} Aramel Tech Pvt Ltd</span>
          </div>
        </div>
      </div>
    </div>
  );
}

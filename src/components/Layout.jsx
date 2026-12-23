import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  Calendar,
  Car,
  Coins,
  GitMerge,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquareWarning,
  Network,
  PackageCheck,
  PhoneCall,
  QrCode,
  ScanLine,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const { user, logout, hasPermission, hasAnyPermission } = useAuth();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);

  const handleSignOut = () => {
    logout();
    navigate('/', { replace: true });
  };

  const navSections = [
    {
      label: 'Operations',
      items: [
        ...(hasAnyPermission('dashboard.super_admin', 'dashboard.apartment_manager')
          ? [{ to: '/', label: user?.is_super_admin ? 'Home Overview' : 'Apartment Home', icon: LayoutDashboard }]
          : []),
        ...(hasAnyPermission('dashboard.security', 'security.scan_qr', 'security.search_vehicle')
          ? [{ to: '/security', label: 'Security Scanner', icon: ScanLine }]
          : []),
        ...(hasPermission('apartments.view')
          ? [{ to: '/apartments', label: 'Apartments', icon: Building2 }]
          : []),
        ...(hasPermission('qr.view')
          ? [{ to: '/qr-stickers', label: 'QR & Sector Studio', icon: QrCode }]
          : []),
        ...(hasPermission('customers.view')
          ? [{ to: '/customers', label: 'Customers & Vehicles', icon: Car }]
          : []),
        ...(hasPermission('sos.view')
          ? [{ to: '/sos-alerts', label: 'Emergency SOS', icon: ShieldAlert }]
          : []),
        ...(hasPermission('calls.view_logs')
          ? [{ to: '/call-logs', label: 'Call History', icon: PhoneCall }]
          : []),
      ],
    },
    {
      label: 'Onboarding',
      items: [
        ...(hasAnyPermission('onboarding.view', 'onboarding.manage')
          ? [
              { to: '/onboarding', label: 'Onboarding Hub', icon: GitMerge, exact: true },
              { to: '/onboarding/zone-rep', label: 'Onboard Zone Rep', icon: MapPin },
              { to: '/onboarding/vendor', label: 'Onboard Vendor', icon: Store },
              { to: '/onboarding/dealer', label: 'Onboard Dealer', icon: ShoppingBag },
            ]
          : []),
      ],
    },
    {
      label: 'Orders',
      items: [
        ...(hasAnyPermission('orders.view', 'orders.manage')
          ? [
              { to: '/orders', label: 'Orders Monitor', icon: PackageCheck, exact: true },
              { to: '/orders/website', label: 'Website Orders (Razorpay)', icon: ShoppingBag },
            ]
          : []),
      ],
    },
    {
      label: 'Sales & CRM',
      items: [
        ...(hasPermission('crm.leads')
          ? [{ to: '/leads', label: 'Lead Pipeline CRM', icon: UserCheck }]
          : []),
        ...(hasPermission('crm.staff')
          ? [{ to: '/staff', label: 'Staff & Hierarchy', icon: Network }]
          : []),
      ],
    },
    {
      label: 'Finance & Incentives',
      items: [
        ...(hasPermission('finance.commissions')
          ? [{ to: '/commissions', label: 'Commissions & Payouts', icon: Wallet }]
          : []),
        ...(hasPermission('finance.incentives')
          ? [{ to: '/incentives', label: 'Incentives & Cash', icon: Coins }]
          : []),
      ],
    },
    {
      label: 'Partners & Services',
      items: [
        ...(hasPermission('businesses.manage')
          ? [{ to: '/businesses', label: 'Businesses & Branches', icon: Building2 }]
          : []),
        ...(hasPermission('bookings.manage')
          ? [{ to: '/bookings', label: 'Service Bookings', icon: Calendar }]
          : []),
      ],
    },
    {
      label: 'Governance & Settings',
      items: [
        ...(hasPermission('analytics.view')
          ? [{ to: '/analytics', label: 'Analytics & Revenue', icon: BarChart3 }]
          : []),
        ...(hasPermission('complaints.manage')
          ? [{ to: '/complaints', label: 'Support & Complaints', icon: MessageSquareWarning }]
          : []),
        ...(hasAnyPermission('users.view', 'users.manage', 'roles.manage')
          ? [
              {
                to: '/access-control',
                label: hasAnyPermission('users.manage', 'roles.manage') ? 'Team & Access' : 'Security Team',
                icon: Users,
              },
            ]
          : []),
        ...(hasPermission('settings.manage')
          ? [{ to: '/settings', label: 'Settings', icon: Settings }]
          : []),
      ],
    },
  ].filter((sec) => sec.items.length > 0);

  const handleCloseSidebar = () => {
    if (window.innerWidth <= 960) {
      setMobileNavOpen(false);
    } else {
      setDesktopSidebarOpen(false);
    }
  };

  const handleToggleSidebar = () => {
    if (window.innerWidth <= 960) {
      setMobileNavOpen((prev) => !prev);
    } else {
      setDesktopSidebarOpen((prev) => !prev);
    }
  };

  return (
    <div className={`app-shell${desktopSidebarOpen ? '' : ' sidebar-collapsed'}`}>
      {mobileNavOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar${mobileNavOpen ? ' open' : ''}${desktopSidebarOpen ? '' : ' desktop-closed'}`}>
        <div className="brand">
          <img src="/carfrndlogo.png" alt="CarFrnd" className="brand-logo-img" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <span className="brand-pill">Portal</span>
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={handleCloseSidebar}
              title="Close sidebar"
              aria-label="Close navigation menu"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <nav>
          {navSections.map((sec) => (
            <div key={sec.label} style={{ marginBottom: 10 }}>
              <div className="nav-section-label">{sec.label}</div>
              {sec.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/' || Boolean(item.exact)}
                    onClick={() => setMobileNavOpen(false)}
                    className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#0F172A', fontWeight: 700 }}>
            <ShieldCheck size={15} color="#FF2B85" /> {user?.role_name}
          </div>
          <div style={{ marginTop: 4, color: '#64748B' }}>
            {user?.is_super_admin
              ? 'Access: All Apartments'
              : `Apartment: ${user?.apartment_name || 'Not Assigned'}`}
          </div>
          <a
            href={import.meta.env.VITE_PUBLIC_WEBSITE_URL || 'http://localhost:5175'}
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-block',
              marginTop: 10,
              color: '#FF2B85',
              fontSize: 12.5,
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Open Customer QR Site ↗
          </a>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="sidebar-toggle-btn"
              onClick={handleToggleSidebar}
              title={desktopSidebarOpen ? 'Hide menu' : 'Open menu'}
              aria-label="Toggle navigation menu"
            >
              <Menu size={19} />
            </button>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 15.5, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.full_name}
              </div>
              <div style={{ fontSize: 12, color: '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                @{user?.username}
                {user?.phone ? ` • ${user.phone}` : ''}
              </div>
            </div>
          </div>
          <div className="topbar-right">
            <span className={`badge ${user?.is_super_admin ? 'badge-dark' : 'badge-info'}`}>
              {user?.role_name}
            </span>
            {user?.apartment_name && (
              <span className="badge badge-neutral">
                <Building2 size={12} /> {user.apartment_name}
              </span>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleSignOut}>
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}

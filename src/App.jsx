import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import OverviewPage from './pages/OverviewPage';
import SecurityPortalPage from './pages/SecurityPortalPage';
import ApartmentsPage from './pages/ApartmentsPage';
import QrStickersPage from './pages/QrStickersPage';
import CustomersPage from './pages/CustomersPage';
import SosAlertsPage from './pages/SosAlertsPage';
import CallLogsPage from './pages/CallLogsPage';
import AccessControlPage from './pages/AccessControlPage';

// Merged Missing Modules from carfrnddashboard
import OnboardingTab from './components/OnboardingTab';
import OnboardingFormTab from './components/OnboardingFormTab';
import OrdersTab from './components/OrdersTab';
import LeadDashboardTab from './components/LeadDashboardTab';
import StaffManagementTab from './components/StaffManagementTab';
import CommissionsTab from './components/CommissionsTab';
import IncentivesTab from './components/IncentivesTab';
import BusinessesTab from './components/BusinessesTab';
import BookingsTab from './components/BookingsTab';
import AnalyticsTab from './components/AnalyticsTab';
import ComplaintsTab from './components/ComplaintsTab';
import SettingsTab from './components/SettingsTab';

function GuardedRoute({ anyOf, children }) {
  const { hasAnyPermission } = useAuth();
  if (!hasAnyPermission(...anyOf)) {
    return (
      <div className="card">
        <div className="alert alert-error">
          Access Denied: Your account does not have permission to open this module.
        </div>
      </div>
    );
  }
  return children;
}

function HomeRouter() {
  const { hasAnyPermission } = useAuth();
  if (hasAnyPermission('dashboard.super_admin', 'dashboard.apartment_manager')) {
    return <OverviewPage />;
  }
  if (hasAnyPermission('dashboard.security', 'security.scan_qr', 'security.search_vehicle')) {
    return <Navigate to="/security" replace />;
  }
  return (
    <div className="card">
      <div className="alert alert-warning">
        No dashboard module is currently assigned to your account. Contact your Super Admin.
      </div>
    </div>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#475569' }}>
        Loading CarFrnd Command Center...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Layout>
      <Routes>
        {/* Core Canonical Routes */}
        <Route path="/" element={<HomeRouter />} />
        <Route path="/overview" element={<Navigate to="/" replace />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />

        <Route
          path="/security"
          element={
            <GuardedRoute anyOf={['dashboard.security', 'security.scan_qr', 'security.search_vehicle']}>
              <SecurityPortalPage />
            </GuardedRoute>
          }
        />

        <Route
          path="/apartments"
          element={
            <GuardedRoute anyOf={['apartments.view']}>
              <ApartmentsPage />
            </GuardedRoute>
          }
        />

        <Route
          path="/qr-stickers"
          element={
            <GuardedRoute anyOf={['qr.view']}>
              <QrStickersPage />
            </GuardedRoute>
          }
        />
        <Route path="/qr-tags" element={<Navigate to="/qr-stickers" replace />} />
        <Route path="/tags" element={<Navigate to="/qr-stickers" replace />} />
        <Route path="/vendor-supply" element={<Navigate to="/qr-stickers" replace />} />
        <Route path="/qr-generator" element={<Navigate to="/qr-stickers" replace />} />
        <Route path="/batch-history" element={<Navigate to="/qr-stickers" replace />} />
        <Route path="/batches" element={<Navigate to="/qr-stickers" replace />} />
        <Route path="/supply-history" element={<Navigate to="/qr-stickers" replace />} />

        <Route
          path="/customers"
          element={
            <GuardedRoute anyOf={['customers.view']}>
              <CustomersPage />
            </GuardedRoute>
          }
        />
        <Route path="/users-directory" element={<Navigate to="/customers" replace />} />
        <Route path="/vehicles" element={<Navigate to="/customers" replace />} />
        <Route path="/partner-insights" element={<Navigate to="/customers" replace />} />

        <Route
          path="/sos-alerts"
          element={
            <GuardedRoute anyOf={['sos.view']}>
              <SosAlertsPage />
            </GuardedRoute>
          }
        />
        <Route path="/alerts" element={<Navigate to="/sos-alerts" replace />} />
        <Route path="/emergency-alerts" element={<Navigate to="/sos-alerts" replace />} />

        <Route
          path="/call-logs"
          element={
            <GuardedRoute anyOf={['calls.view_logs']}>
              <CallLogsPage />
            </GuardedRoute>
          }
        />

        <Route
          path="/access-control"
          element={
            <GuardedRoute anyOf={['users.view', 'users.manage', 'roles.manage']}>
              <AccessControlPage />
            </GuardedRoute>
          }
        />
        <Route path="/users" element={<Navigate to="/access-control" replace />} />
        <Route path="/user-management" element={<Navigate to="/access-control" replace />} />

        {/* Onboarding & Territory Hierarchy */}
        <Route
          path="/onboarding"
          element={
            <GuardedRoute anyOf={['onboarding.view', 'onboarding.manage']}>
              <OnboardingTab />
            </GuardedRoute>
          }
        />
        <Route
          path="/onboarding/zone-rep"
          element={
            <GuardedRoute anyOf={['onboarding.view', 'onboarding.manage']}>
              <OnboardingFormTab type="zone_rep" />
            </GuardedRoute>
          }
        />
        <Route
          path="/onboarding/vendor"
          element={
            <GuardedRoute anyOf={['onboarding.view', 'onboarding.manage']}>
              <OnboardingFormTab type="vendor" />
            </GuardedRoute>
          }
        />
        <Route
          path="/onboarding/dealer"
          element={
            <GuardedRoute anyOf={['onboarding.view', 'onboarding.manage']}>
              <OnboardingFormTab type="dealer" />
            </GuardedRoute>
          }
        />

        {/* Customer & Website Orders (legacy sticker printing / role order routes redirect to unified QR & Sector Studio) */}
        <Route
          path="/orders"
          element={
            <GuardedRoute anyOf={['orders.view', 'orders.manage']}>
              <OrdersTab />
            </GuardedRoute>
          }
        />
        <Route
          path="/orders/website"
          element={
            <GuardedRoute anyOf={['orders.view', 'orders.manage']}>
              <OrdersTab initialTab="customer_orders" />
            </GuardedRoute>
          }
        />
        <Route path="/print-tracking" element={<Navigate to="/qr-stickers" replace />} />
        <Route path="/sticker-printing" element={<Navigate to="/qr-stickers" replace />} />
        <Route path="/orders/state-rep" element={<Navigate to="/qr-stickers" replace />} />
        <Route path="/orders/zone-rep" element={<Navigate to="/qr-stickers" replace />} />
        <Route path="/orders/batches" element={<Navigate to="/qr-stickers" replace />} />
        <Route path="/orders/new" element={<Navigate to="/qr-stickers" replace />} />

        {/* Sales & Field CRM */}
        <Route
          path="/leads"
          element={
            <GuardedRoute anyOf={['crm.leads']}>
              <LeadDashboardTab />
            </GuardedRoute>
          }
        />
        <Route path="/crm" element={<Navigate to="/leads" replace />} />

        <Route
          path="/staff"
          element={
            <GuardedRoute anyOf={['crm.staff']}>
              <StaffManagementTab />
            </GuardedRoute>
          }
        />
        <Route path="/hierarchy" element={<Navigate to="/staff" replace />} />

        {/* Finance & Incentives */}
        <Route
          path="/commissions"
          element={
            <GuardedRoute anyOf={['finance.commissions']}>
              <CommissionsTab />
            </GuardedRoute>
          }
        />
        <Route path="/payouts" element={<Navigate to="/commissions" replace />} />
        <Route path="/partner-commissions" element={<Navigate to="/commissions" replace />} />

        <Route
          path="/incentives"
          element={
            <GuardedRoute anyOf={['finance.incentives']}>
              <IncentivesTab />
            </GuardedRoute>
          }
        />

        {/* Businesses & Service Bookings */}
        <Route
          path="/businesses"
          element={
            <GuardedRoute anyOf={['businesses.manage']}>
              <BusinessesTab />
            </GuardedRoute>
          }
        />
        <Route path="/branches" element={<Navigate to="/businesses" replace />} />

        <Route
          path="/bookings"
          element={
            <GuardedRoute anyOf={['bookings.manage']}>
              <BookingsTab />
            </GuardedRoute>
          }
        />
        <Route path="/services" element={<Navigate to="/bookings" replace />} />

        {/* Governance & Settings */}
        <Route
          path="/analytics"
          element={
            <GuardedRoute anyOf={['analytics.view']}>
              <AnalyticsTab />
            </GuardedRoute>
          }
        />

        <Route
          path="/complaints"
          element={
            <GuardedRoute anyOf={['complaints.manage']}>
              <ComplaintsTab />
            </GuardedRoute>
          }
        />

        <Route
          path="/settings"
          element={
            <GuardedRoute anyOf={['settings.manage']}>
              <SettingsTab />
            </GuardedRoute>
          }
        />

        {/* Fallback Redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

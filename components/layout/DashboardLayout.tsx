'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { SupportChatWidget } from './SupportChatWidget';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { UserRole } from '@/types/auth';
import { 
  BiShieldX, 
  BiArrowBack, 
  BiTransferAlt, 
  BiTimeFive, 
  BiError, 
  BiErrorCircle, 
  BiLockAlt, 
  BiCreditCard,
  BiBell,
  BiCheckCircle,
  BiVolumeFull,
  BiVolumeMute
} from 'react-icons/bi';
import Link from 'next/link';

interface DashboardLayoutProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  darkTheme?: boolean;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ 
  children, 
  allowedRoles,
  darkTheme = true,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { 
    role, 
    isAuthenticated,
    isAuthReady,
    switchRole,
    subscriptionStatus,
    subscriptionPlan,
    trialDaysRemaining,
    trialTotalDays,
    graceDaysRemaining,
    nextPaymentDate,
    currentBranch,
  } = useAuth();
  const {
    isConnected,
    ringingAlarms,
    acknowledgeAlarm,
    soundEnabled,
    setSoundEnabled,
    joinOutlet,
  } = useSocket();

  useEffect(() => {
    if (isAuthenticated && currentBranch?.id && !currentBranch.id.startsWith('branch-')) {
      joinOutlet(currentBranch.id);
    }
  }, [isAuthenticated, currentBranch?.id, joinOutlet]);

  useEffect(() => {
    if (isAuthReady && !isAuthenticated) {
      const target = pathname?.startsWith('/super-admin') ? '/super-admin/login' : '/login';
      router.replace(target);
    }
  }, [isAuthReady, isAuthenticated, pathname, router]);

  if (!isAuthReady || !isAuthenticated) {
    return (
      <div
        className="zestora-dark-shell min-vh-100 d-flex flex-column align-items-center justify-content-center p-4"
        style={{ backgroundColor: '#070D18', color: '#E2E8F0' }}
      >
        <div
          className="d-flex align-items-center justify-content-center rounded-3 text-white fw-bold shadow-sm mb-3"
          style={{
            width: '48px',
            height: '48px',
            fontSize: '24px',
            background: 'linear-gradient(135deg, #E63946 0%, #C92F3B 100%)',
          }}
        >
          Z
        </div>
        <div className="spinner-border text-danger mb-3" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="small mb-0 fw-medium" style={{ color: '#94A3B8' }}>
          {isAuthReady ? 'Redirecting to login...' : 'Verifying session...'}
        </p>
      </div>
    );
  }

  const isAllowed = !allowedRoles || allowedRoles.includes(role);
  const isSuperAdmin = role === 'super_admin';

  return (
    <div
      className={`dashboard-root ${darkTheme ? 'zestora-dark-shell' : 'bg-surface'}`}
      style={darkTheme ? { backgroundColor: '#070D18' } : undefined}
    >
      {/* Fixed Sidebar */}
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Fixed Header */}
      <Navbar 
        collapsed={collapsed}
        onToggleMobile={() => setMobileOpen(!mobileOpen)} 
      />

      {/* Scrollable Main Content Area */}
      <div 
        className={`dashboard-main-wrapper flex-grow-1 ${
          collapsed ? 'sidebar-collapsed' : 'sidebar-expanded'
        }`}
        style={darkTheme ? { backgroundColor: '#070D18' } : undefined}
      >
        <main className="p-3 p-md-4">
          {/* LIVE ORDER READY ALARM BANNER */}
          {ringingAlarms.length > 0 && (
            <div
              className="alert border-0 text-white px-3 py-2.5 rounded-3 mb-3 d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-2 shadow-lg"
              style={{
                background: 'linear-gradient(90deg, #10B981 0%, #059669 100%)',
                animation: 'pulse 2s infinite',
              }}
            >
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <BiBell size={22} className="flex-shrink-0" />
                <div>
                  <div className="fw-bold small">
                    ORDER READY ALARM ({ringingAlarms.length} Ringing) &bull; {isConnected ? 'Live Socket' : 'Syncing'}
                  </div>
                  <div className="small opacity-90">
                    {ringingAlarms.map((a) => `#${a.kotNumber || a.orderNumber || a.orderId}${a.tableNumber ? ` (Table ${a.tableNumber})` : ''}`).join(' • ')}
                  </div>
                </div>
              </div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className="btn btn-sm btn-outline-light d-flex align-items-center gap-1"
                >
                  {soundEnabled ? <BiVolumeFull size={16} /> : <BiVolumeMute size={16} />}
                  <span>{soundEnabled ? 'Mute' : 'Unmute'}</span>
                </button>
                {ringingAlarms.slice(0, 2).map((alarm) => (
                  <div key={alarm.id} className="d-flex gap-1">
                    <button
                      type="button"
                      onClick={() => acknowledgeAlarm(alarm.id, false)}
                      className="btn btn-sm btn-light text-success fw-bold"
                    >
                      Acknowledge #{alarm.tableNumber || alarm.kotNumber || 'Order'}
                    </button>
                    <button
                      type="button"
                      onClick={() => acknowledgeAlarm(alarm.id, true)}
                      className="btn btn-sm btn-dark text-white fw-bold d-flex align-items-center gap-1"
                    >
                      <BiCheckCircle size={15} /> Served
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUBSCRIPTION LIFECYCLE TOP BANNER (Shown for business tenant roles) */}
          {!isSuperAdmin && (
            <>
              {subscriptionStatus === 'Trial' && (
                <div className="alert alert-warning border-0 bg-warning bg-opacity-10 px-3 py-2 rounded-3 mb-3 d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 shadow-sm">
                  <div className="d-flex align-items-center gap-2">
                    <BiTimeFive size={18} className="text-warning flex-shrink-0" />
                    <span className="small text-navy">
                      <strong>7-Day Free Trial:</strong> {trialDaysRemaining} of {trialTotalDays} days remaining. Upgrade today to lock in 20% annual savings.
                    </span>
                  </div>
                  <Link
                    href={`/owner/subscription/checkout?plan=${encodeURIComponent(subscriptionPlan)}&cycle=Yearly`}
                    className="btn btn-brand btn-sm text-white py-1 px-3 fw-semibold text-nowrap"
                    style={{ fontSize: '12px' }}
                  >
                    Upgrade Plan
                  </Link>
                </div>
              )}

              {subscriptionStatus === 'Payment Due' && (
                <div className="alert alert-info border-0 bg-info bg-opacity-10 px-3 py-2 rounded-3 mb-3 d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 shadow-sm">
                  <div className="d-flex align-items-center gap-2">
                    <BiError size={18} className="text-info flex-shrink-0" />
                    <span className="small text-navy">
                      <strong>Renewal Notice:</strong> Subscription payment is due on {nextPaymentDate}. Settle bill to ensure uninterrupted POS sync.
                    </span>
                  </div>
                  <Link
                    href={`/owner/subscription/checkout?plan=${encodeURIComponent(subscriptionPlan)}&cycle=Yearly`}
                    className="btn btn-primary btn-sm text-white py-1 px-3 fw-semibold text-nowrap"
                    style={{ fontSize: '12px' }}
                  >
                    Pay Due Invoice
                  </Link>
                </div>
              )}

              {subscriptionStatus === 'Grace Period' && (
                <div className="alert alert-danger border-0 bg-danger bg-opacity-10 px-3 py-2 rounded-3 mb-3 d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 shadow-sm">
                  <div className="d-flex align-items-center gap-2">
                    <BiErrorCircle size={18} className="text-danger flex-shrink-0" />
                    <span className="small text-danger fw-medium">
                      <strong>Payment Overdue:</strong> 7-Day Grace Period active ({graceDaysRemaining} days remaining). Settle invoice to avoid restricted mode.
                    </span>
                  </div>
                  <Link
                    href={`/owner/subscription/checkout?plan=${encodeURIComponent(subscriptionPlan)}&cycle=Monthly`}
                    className="btn btn-danger btn-sm text-white py-1 px-3 fw-bold text-nowrap"
                    style={{ fontSize: '12px' }}
                  >
                    Settle Overdue Bill
                  </Link>
                </div>
              )}

              {subscriptionStatus === 'Suspended' && (
                <div className="alert alert-dark border-0 bg-dark text-white px-3 py-2 rounded-3 mb-3 d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 shadow-sm">
                  <div className="d-flex align-items-center gap-2">
                    <BiLockAlt size={18} className="text-brand flex-shrink-0" />
                    <span className="small text-white">
                      <strong>Restricted Read-Only Mode:</strong> Subscription expired. Order creation is paused. All business data is safely preserved.
                    </span>
                  </div>
                  <Link
                    href={`/owner/subscription/checkout?plan=${encodeURIComponent(subscriptionPlan)}&cycle=Yearly`}
                    className="btn btn-brand btn-sm text-white py-1 px-3 fw-bold text-nowrap"
                    style={{ fontSize: '12px' }}
                  >
                    Pay & Restore Access
                  </Link>
                </div>
              )}
            </>
          )}

          {isAllowed ? (
            children
          ) : (
            <div className="app-card p-5 text-center my-4 mx-auto" style={{ maxWidth: '600px' }}>
              <div 
                className="d-inline-flex align-items-center justify-content-center rounded-circle bg-danger bg-opacity-10 text-danger p-4 mb-3"
              >
                <BiShieldX size={48} />
              </div>
              <h4 className="fw-bold text-navy mb-2">Restricted Section for Role</h4>
              <p className="text-muted-custom mb-4">
                Your currently active role is <strong className="text-capitalize text-brand">{role.replace('_', ' ')}</strong>.
                This screen requires one of: {allowedRoles?.map(r => r.replace('_', ' ')).join(', ')}.
              </p>
              <div className="d-flex justify-content-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => switchRole('restaurant_owner')}
                  className="btn btn-brand d-flex align-items-center gap-2"
                >
                  <BiTransferAlt size={18} /> Switch to Restaurant Owner
                </button>
                <button
                  type="button"
                  onClick={() => switchRole('super_admin')}
                  className="btn btn-outline-secondary d-flex align-items-center gap-2"
                >
                  Switch to Super Admin
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
      <SupportChatWidget />
    </div>
  );
};

export default DashboardLayout;


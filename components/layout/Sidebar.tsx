'use client';

import React, { useRef, useEffect, useLayoutEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useHospitality } from '@/context/HospitalityContext';
import {
  BiSolidDashboard,
  BiFoodMenu,
  BiStore,
  BiReceipt,
  BiGroup,
  BiBarChartAlt2,
  BiCog,
  BiLogOut,
  BiBuilding,
  BiCreditCard,
  BiShieldQuarter,
  BiPackage,
  BiChevronLeft,
  BiChevronRight,
  BiCalendar,
  BiWallet,
  BiSolidDiscount,
  BiSupport,
  BiBell,
  BiGlobe,
  BiCart,
  BiDish,
  BiTrash,
  BiGift,
  BiStar,
  BiBroadcast,
  BiCalendarCheck,
  BiTimeFive,
  BiNetworkChart,
  BiBrain,
  BiTrendingUp,
  BiPieChartAlt2,
  BiError,
  BiPlug,
  BiShoppingBag,
  BiPurchaseTag,
  BiX,
  BiBed,
  BiHotel,
  BiCompass,
  BiShieldAlt2,
  BiFile,
  BiCheckShield,
  BiDevices,
  BiSync,
  BiTv,
  BiMobileAlt,
  BiCycling,
  BiUserCheck,
  BiWrench,
  BiBriefcase,
  BiBookOpen,
} from 'react-icons/bi';
import { MdOutlinePointOfSale, MdTableRestaurant, MdOutlineCleaningServices, MdOutlineMonitor } from 'react-icons/md';
import { TbToolsKitchen2, TbFileInvoice, TbTent } from 'react-icons/tb';
import { FiUsers } from 'react-icons/fi';
import { BusinessFeatures } from '@/types/restaurant';

interface NavItem {
  section?: string;
  label: string;
  href: string;
  icon: any;
  roles?: string[];
  featureKey?: keyof BusinessFeatures;
  badge?: string;
  badgeColor?: string;
  highlight?: boolean;
  external?: boolean;
}

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

// Module-level persistent scroll state across Next.js client-side page transitions
let cachedOwnerScroll = 0;
let cachedAdminScroll = 0;

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const pathname = usePathname();
  const { role, user, logout } = useAuth();
  const {
    t,
    activeProperty,
    activePlanTier,
    readyBoardOrders,
    formIIIRecords,
    approvals,
    syncQueue,
    notifications,
  } = useHospitality();

  const isSuperAdmin = role === 'super_admin';

  const readyCount = readyBoardOrders.filter(o => o.stage === 'READY').length;
  const pendingFormIIICount = formIIIRecords.filter(r => r.status !== 'Submitted').length;
  const pendingApprovalCount = approvals.filter(a => a.status === 'Pending').length;
  const pendingSyncCount = syncQueue.filter(s => s.status !== 'Synced').length;
  const unreadNotifCount = notifications.filter(n => !n.read).length;

  const navScrollRef = useRef<HTMLDivElement>(null);
  const activeLinkRef = useRef<HTMLAnchorElement>(null);

  useIsomorphicLayoutEffect(() => {
    const container = navScrollRef.current;
    if (!container) return;

    const storageKey = isSuperAdmin ? 'zestora_sidebar_scroll_admin' : 'zestora_sidebar_scroll_owner';

    let targetScroll = isSuperAdmin ? cachedAdminScroll : cachedOwnerScroll;
    if (targetScroll <= 0 && typeof window !== 'undefined') {
      const saved = sessionStorage.getItem(storageKey);
      if (saved !== null) {
        targetScroll = Number(saved);
      }
    }

    if (targetScroll > 0) {
      container.scrollTop = targetScroll;
    }

    const rafId = requestAnimationFrame(() => {
      if (activeLinkRef.current && container) {
        const containerRect = container.getBoundingClientRect();
        const itemRect = activeLinkRef.current.getBoundingClientRect();
        const isAbove = itemRect.top < containerRect.top;
        const isBelow = itemRect.bottom > containerRect.bottom;

        if (isAbove || isBelow) {
          activeLinkRef.current.scrollIntoView({ block: 'nearest' });
          const newPos = container.scrollTop;
          if (isSuperAdmin) cachedAdminScroll = newPos;
          else cachedOwnerScroll = newPos;
          if (typeof window !== 'undefined') {
            sessionStorage.setItem(storageKey, newPos.toString());
          }
        }
      }
    });

    return () => cancelAnimationFrame(rafId);
  }, [pathname, isSuperAdmin]);

  const handleNavScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const currentScroll = e.currentTarget.scrollTop;
    if (isSuperAdmin) cachedAdminScroll = currentScroll;
    else cachedOwnerScroll = currentScroll;
  };

  const handleLinkClick = () => {
    if (navScrollRef.current) {
      const currentScroll = navScrollRef.current.scrollTop;
      if (isSuperAdmin) cachedAdminScroll = currentScroll;
      else cachedOwnerScroll = currentScroll;
      if (typeof window !== 'undefined') {
        const storageKey = isSuperAdmin ? 'zestora_sidebar_scroll_admin' : 'zestora_sidebar_scroll_owner';
        sessionStorage.setItem(storageKey, currentScroll.toString());
      }
    }
    onCloseMobile();
  };

  const superAdminLinks: NavItem[] = [
    { section: 'Platform Console', label: 'Platform Dashboard', href: '/super-admin/dashboard', icon: BiSolidDashboard },
    { section: 'Platform Console', label: 'Tenants & Properties', href: '/super-admin/restaurants', icon: BiStore },
    { section: 'Platform Console', label: 'Owner Management', href: '/super-admin/owners', icon: BiShieldQuarter },
    { section: 'Platform Console', label: 'Outlets & Branches', href: '/super-admin/branches', icon: BiBuilding },
    { section: 'Plans & Monetization', label: 'Plan Tiers (S / G / E)', href: '/super-admin/subscriptions', icon: BiCreditCard },
    { section: 'Plans & Monetization', label: 'Gateways & Settlements', href: '/super-admin/payments', icon: BiWallet },
    { section: 'Plans & Monetization', label: 'Platform Invoices', href: '/super-admin/invoices', icon: TbFileInvoice },
    { section: 'Plans & Monetization', label: 'Feature Marketplace', href: '/super-admin/marketplace', icon: BiShoppingBag },
    { section: 'Plans & Monetization', label: 'SaaS Coupons', href: '/super-admin/coupons', icon: BiPurchaseTag },
    { section: 'Governance & Care', label: 'Revenue Reports', href: '/super-admin/reports', icon: BiBarChartAlt2 },
    { section: 'Governance & Care', label: 'Support Access & Tickets', href: '/super-admin/tickets', icon: BiSupport, badge: '4', badgeColor: 'bg-danger text-white' },
    { section: 'Governance & Care', label: 'Notifications', href: '/super-admin/notifications', icon: BiBell },
    { section: 'Governance & Care', label: 'Platform Settings', href: '/super-admin/settings', icon: BiCog },
  ];

  const bistroLinks: NavItem[] = [
    { section: 'MANAGEMENT CONSOLE', label: 'Dashboard', href: '/owner/dashboard', icon: BiSolidDashboard },
    { section: 'MANAGEMENT CONSOLE', label: 'Live Operations', href: '/queue-board', icon: BiTv, badge: readyCount > 0 ? `${readyCount} Ready` : 'Live', badgeColor: 'bg-emerald text-white' },
    { section: 'MANAGEMENT CONSOLE', label: 'Sales & Analytics', href: '/owner/reports', icon: BiBarChartAlt2 },
    { section: 'MANAGEMENT CONSOLE', label: 'Menu Engineering', href: '/owner/menu', icon: BiFoodMenu },
    { section: 'MANAGEMENT CONSOLE', label: 'Inventory & Recipes', href: '/owner/recipes', icon: BiDish },
    { section: 'MANAGEMENT CONSOLE', label: 'Staff & Attendance', href: '/owner/staff', icon: FiUsers },
    { section: 'MANAGEMENT CONSOLE', label: 'Multi-Store Sync', href: '/owner/sync-center', icon: BiSync },
    { section: 'MANAGEMENT CONSOLE', label: 'Hardware & Terminals', href: '/owner/devices', icon: BiDevices },
  ];

  const activeLinks: NavItem[] = isSuperAdmin ? superAdminLinks : bistroLinks;

  return (
    <>
      {mobileOpen && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-lg-none"
          style={{ zIndex: 1040 }}
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`dashboard-sidebar d-flex flex-column flex-shrink-0 text-white ${collapsed ? 'sidebar-collapsed' : 'sidebar-expanded'
          } ${mobileOpen ? 'd-flex' : 'd-none d-lg-flex'}`}
        style={{
          width: collapsed ? '80px' : '260px',
          height: '100vh',
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 1045,
          backgroundColor: '#0D1424',
          boxShadow: '4px 0 24px rgba(0, 0, 0, 0.35)',
          border: 'none',
          borderRight: '1px solid rgba(255, 255, 255, 0.06)',
          outline: 'none',
        }}
      >
        {/* Brand Header: The Amber Oak Bistro POS Portal (Figma Match) */}
        <div
          className={`d-flex align-items-center ${collapsed ? 'justify-content-center' : 'justify-content-between'} px-3`}
          style={{ height: '70px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', backgroundColor: '#0D1424' }}
        >
          <Link
            href="/owner/dashboard"
            className="d-flex align-items-center text-decoration-none text-white overflow-hidden gap-2"
          >
            <div
              className="d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0 shadow"
              style={{
                width: '38px',
                height: '38px',
                fontSize: '18px',
                lineHeight: 1,
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)',
              }}
            >
              <BiDish size={22} />
            </div>
            {!collapsed && (
              <div className="d-flex flex-column justify-content-center" style={{ lineHeight: 1.15 }}>
                <span
                  className="fw-bold fs-6 text-white tracking-wide"
                  style={{ letterSpacing: '0.2px' }}
                >
                  The Amber Oak
                </span>
                <span className="text-primary-subtle fw-semibold mt-1" style={{ fontSize: '9.5px', letterSpacing: '0.08em', color: '#818CF8' }}>
                  BISTRO POS PORTAL
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="btn btn-sm btn-link text-white-50 p-1 d-none d-lg-flex align-items-center justify-content-center text-decoration-none hover-light"
            style={{ width: '32px', height: '32px' }}
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <BiChevronRight size={20} /> : <BiChevronLeft size={20} />}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="btn btn-sm btn-link text-white-50 p-1 d-lg-none text-decoration-none"
            title="Close Navigation"
            aria-label="Close navigation"
          >
            <BiX size={26} />
          </button>
        </div>

        {/* Section Header: MANAGEMENT CONSOLE */}
        {!collapsed && (
          <div className="px-3 pt-3 pb-1">
            <span className="text-uppercase fw-bold" style={{ fontSize: '9.5px', color: '#64748B', letterSpacing: '0.08em' }}>
              MANAGEMENT CONSOLE
            </span>
          </div>
        )}

        {/* Navigation Menu */}
        <div
          ref={navScrollRef}
          onScroll={handleNavScroll}
          className="sidebar-scroll flex-grow-1 overflow-y-auto py-2 px-2"
          style={{ border: 'none', borderRight: 'none', backgroundColor: '#0D1424' }}
        >
          <ul className="nav nav-pills flex-column gap-1 mb-auto">
            {activeLinks.map((item, idx) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <li className="nav-item" key={item.href + idx}>
                  <Link
                    href={item.href}
                    scroll={false}
                    ref={isActive ? activeLinkRef : undefined}
                    onClick={handleLinkClick}
                    className={`nav-link d-flex align-items-center px-3 py-2 text-nowrap transition-all ${isActive
                      ? 'text-white fw-bold shadow-sm'
                      : 'text-white-50 hover-light'
                      }`}
                    style={{
                      borderRadius: '10px',
                      backgroundColor: isActive ? '#4F46E5' : 'transparent',
                      color: isActive ? '#ffffff' : '#94A3B8',
                      boxShadow: isActive ? '0 4px 14px rgba(79, 70, 229, 0.4)' : undefined,
                      transition: 'all 0.15s ease-in-out',
                    }}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon
                      size={19}
                      className={`flex-shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`}
                      style={{ color: isActive ? '#ffffff' : '#94A3B8' }}
                    />
                    {!collapsed && (
                      <span className="ms-3 flex-grow-1 text-truncate" style={{ fontSize: '13px', fontWeight: isActive ? 600 : 500 }}>
                        {item.label}
                      </span>
                    )}
                    {!collapsed && item.badge && (
                      <span
                        className="badge rounded-pill ms-1 text-white"
                        style={{
                          fontSize: '9.5px',
                          padding: '0.25em 0.6em',
                          backgroundColor: isActive ? '#10B981' : '#059669',
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Connected Terminals Status Banner (Figma Match) */}
        {!collapsed && (
          <div
            className="p-2 mx-2 mb-2 rounded-3 d-flex align-items-center justify-content-between"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.08)' }}
          >
            <div className="d-flex align-items-center gap-2 overflow-hidden">
              <span
                className="d-inline-block rounded-circle bg-success flex-shrink-0"
                style={{ width: '8px', height: '8px', boxShadow: '0 0 8px #10B981' }}
              />
              <span className="text-white small text-truncate" style={{ fontSize: '11px' }}>
                Terminals Connected
              </span>
            </div>
            <span className="text-white-50 small" style={{ fontSize: '10.5px' }}>
              6 POS &bull; 4 KDS
            </span>
          </div>
        )}

        {/* User Footer: Amit Sharma - General Manager (Figma Match) */}
        <div
          className="p-3 border-0"
          style={{
            backgroundColor: '#090E1A',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          }}
        >
          <div className="d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&h=80&q=80"
                alt="Amit Sharma"
                className="rounded-circle flex-shrink-0"
                style={{ width: '36px', height: '36px', objectFit: 'cover', border: '2px solid #6366F1' }}
              />
              {!collapsed && (
                <div className="ms-2 overflow-hidden">
                  <div className="text-white text-truncate fw-semibold" style={{ fontSize: '12.5px' }}>
                    Amit Sharma
                  </div>
                  <div className="text-white-50 text-truncate" style={{ fontSize: '10.5px' }}>
                    General Manager
                  </div>
                </div>
              )}
            </div>

            {!collapsed && (
              <button
                type="button"
                onClick={logout}
                className="btn btn-sm btn-link text-white-50 hover-danger p-1 text-decoration-none"
                title={t('logout')}
              >
                <BiLogOut size={18} />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

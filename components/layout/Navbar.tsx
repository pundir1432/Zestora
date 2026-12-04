'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { useHospitality } from '@/context/HospitalityContext';
import { backendService } from '@/lib/backendService';
import {
  BiMenu,
  BiBell,
  BiStore,
  BiUser,
  BiLogOut,
  BiSearch,
  BiCheckCircle,
  BiChevronDown,
} from 'react-icons/bi';
import { MdOutlinePointOfSale } from 'react-icons/md';

interface NavbarProps {
  onToggleMobile: () => void;
  collapsed?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleMobile, collapsed = false }) => {
  const { user, currentBranch, currentRestaurant, switchBranch, logout, logoutAll } = useAuth();
  const { isConnected, eventTick, joinOutlet } = useSocket();
  const { notifications: fallbackNotifications, markNotificationRead } = useHospitality();
  const [liveNotifications, setLiveNotifications] = useState<any[]>(fallbackNotifications);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await backendService.getNotifications();
      const list = Array.isArray(data) ? data : data?.notifications || [];
      if (list.length > 0) {
        setLiveNotifications(
          list.map((n: any) => ({
            id: n._id || n.id,
            title: n.title || 'Alert',
            message: n.message || '',
            read: !!n.read || !!n.isRead,
          }))
        );
      }
    } catch {
      // fallback
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications, eventTick]);

  const notifications = liveNotifications;

  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const unreadNotifs = notifications.filter(n => !n.read);

  const handleReadNotif = async (id: string) => {
    try {
      await backendService.markNotificationRead(id);
    } catch {
      // fallback
    }
    markNotificationRead(id);
    setLiveNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const closeAllDropdowns = () => {
    setShowNotifDropdown(false);
    setShowProfileDropdown(false);
  };

  return (
    <header
      className={`dashboard-header border-bottom border-subtle shadow-sm px-3 px-md-4 py-2 ${
        collapsed ? 'sidebar-collapsed' : 'sidebar-expanded'
      }`}
      style={{ zIndex: 1030, height: '70px', backgroundColor: '#0D1424' }}
    >
      <div className="d-flex align-items-center justify-content-between h-100 gap-2 w-100">
        {/* Left Section: Mobile Menu & Restaurant Branch Identity */}
        <div className="d-flex align-items-center gap-2 overflow-hidden" style={{ minWidth: 0 }}>
          <button
            type="button"
            className="btn btn-outline-secondary d-lg-none p-1 border-0"
            onClick={onToggleMobile}
            aria-label="Toggle Navigation"
          >
            <BiMenu size={26} />
          </button>

          <div className="d-flex align-items-center gap-2 flex-wrap overflow-hidden">
            {/* Store Outlet Selector (Figma Match) */}
            <div className="d-flex align-items-center gap-1 px-2 py-1 rounded-3 bg-surface border border-subtle">
              <span className="p-1 rounded-2 bg-primary bg-opacity-10 text-primary d-none d-sm-inline-flex">
                <BiStore size={16} />
              </span>
              <select
                className="form-select form-select-sm border-0 bg-transparent fw-bold text-navy py-0 ps-1 pe-4"
                style={{ fontSize: '13px', maxWidth: '220px' }}
                value={currentBranch?.id || 'all'}
                onChange={(e) => {
                  const val = e.target.value;
                  switchBranch(val);
                  if (val !== 'all' && !val.startsWith('branch-')) {
                    joinOutlet(val);
                  }
                }}
              >
                {currentRestaurant.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Cloud Sync & Socket Status */}
            <span className="badge-soft-success px-2 py-1 rounded-pill small d-none d-lg-inline-flex align-items-center gap-1" style={{ fontSize: '11px' }}>
              <span
                className={`d-inline-block rounded-circle ${isConnected ? 'bg-success' : 'bg-warning'}`}
                style={{ width: '6px', height: '6px' }}
              />
              {isConnected ? 'Live Socket Connected' : 'REST API Mode'}
            </span>
          </div>
        </div>

        {/* Center Section: Quick Screen Navigators (Queue Board, Order Tracker, Seal Preview) */}
        <div className="d-none d-xl-flex align-items-center gap-1">
          <Link
            href="/queue-board"
            className="btn btn-sm btn-outline-secondary py-1 px-2 rounded-pill d-flex align-items-center gap-1"
            style={{ fontSize: '11.5px' }}
          >
            <span>📺 TV Queue Board</span>
          </Link>
          <Link
            href="/thermal-seal"
            className="btn btn-sm btn-outline-secondary py-1 px-2 rounded-pill d-flex align-items-center gap-1"
            style={{ fontSize: '11.5px' }}
          >
            <span>🏷️ Bag Seal Print</span>
          </Link>
        </div>

        {/* Right Section: Quick POS Button, Notification Icon Button, Profile Avatar */}
        <div className="d-flex align-items-center gap-2 flex-shrink-0 pe-1">
          {/* Quick POS Action */}
          <Link
            href="/owner/pos"
            className="btn btn-brand btn-sm d-flex align-items-center gap-1 text-white text-decoration-none shadow-sm px-2 px-md-3"
            style={{ borderRadius: '8px', minHeight: '34px', whiteSpace: 'nowrap' }}
          >
            <MdOutlinePointOfSale size={16} />
            <span className="fw-semibold" style={{ fontSize: '12px' }}>+ POS Billing</span>
          </Link>

          {/* Notification Icon Button with Badge (Matching Image 5) */}
          <div className="position-relative">
            <button
              type="button"
              className="btn-icon"
              onClick={() => {
                const next = !showNotifDropdown;
                closeAllDropdowns();
                setShowNotifDropdown(next);
              }}
              aria-label="Notifications"
              title="Notifications"
            >
              <BiBell size={20} />
              {unreadNotifs.length > 0 && (
                <span className="btn-icon-badge">
                  {unreadNotifs.length > 9 ? '9+' : unreadNotifs.length}
                </span>
              )}
            </button>

            {showNotifDropdown && (
              <div
                className="dropdown-menu dropdown-menu-end show position-absolute shadow-lg border-subtle p-0 mt-2"
                style={{ width: 'min(340px, calc(100vw - 24px))', right: 0, zIndex: 1055 }}
              >
                <div className="p-3 border-bottom border-subtle d-flex justify-content-between align-items-center">
                  <span className="fw-bold text-navy small">Kitchen &amp; Order Alerts</span>
                  <span className="badge badge-soft-brand" style={{ fontSize: '10px' }}>
                    {unreadNotifs.length} New
                  </span>
                </div>
                <div className="p-2" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  {notifications.slice(0, 5).map(n => (
                    <div
                      key={n.id}
                      onClick={() => {
                        handleReadNotif(n.id);
                        closeAllDropdowns();
                      }}
                      className="d-block p-2 border-bottom border-subtle rounded-2 hover-bg-light transition-all cursor-pointer"
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="d-flex align-items-center gap-2">
                        <span className="d-inline-block rounded-circle bg-danger" style={{ width: '6px', height: '6px' }} />
                        <span className="fw-semibold text-navy text-truncate" style={{ fontSize: '12px' }}>
                          {n.title}
                        </span>
                      </div>
                      <div className="text-muted-custom mt-1 text-truncate" style={{ fontSize: '11px' }}>
                        {n.message}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Avatar with Dropdown */}
          <div className="position-relative">
            <button
              type="button"
              className="btn btn-sm p-0 border-0 d-flex align-items-center gap-2 bg-transparent"
              onClick={() => {
                const next = !showProfileDropdown;
                closeAllDropdowns();
                setShowProfileDropdown(next);
              }}
              aria-label="User Profile"
            >
              <img
                src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&h=80&q=80'}
                alt={user?.name || 'User'}
                className="rounded-circle"
                style={{ width: '36px', height: '36px', objectFit: 'cover', border: '2px solid #E63946' }}
              />
              <div className="d-none d-lg-block text-start lh-1">
                <div className="fw-bold text-navy text-truncate" style={{ fontSize: '12.5px', maxWidth: '120px' }}>
                  {user?.name || 'Owner'}
                </div>
                <div className="text-muted-custom text-truncate mt-1" style={{ fontSize: '10px' }}>
                  {user?.roleTitle || 'Restaurant Admin'}
                </div>
              </div>
              <BiChevronDown size={14} className="text-muted-custom d-none d-lg-inline" />
            </button>

            {showProfileDropdown && (
              <div
                className="dropdown-menu dropdown-menu-end show position-absolute shadow-lg border-subtle p-2 mt-2"
                style={{ width: 'min(220px, calc(100vw - 24px))', right: 0, zIndex: 1055 }}
              >
                <div className="px-2 py-1 border-bottom border-subtle mb-1">
                  <div className="fw-bold text-navy text-truncate">{user?.name || 'Owner'}</div>
                  <div className="text-muted-custom small text-truncate" style={{ fontSize: '11px' }}>
                    {user?.email || user?.phone || 'Authenticated Session'}
                  </div>
                </div>
                <Link
                  href="/owner/pos"
                  className="dropdown-item d-flex align-items-center gap-2 py-2 rounded-2 text-navy small"
                  onClick={closeAllDropdowns}
                >
                  <MdOutlinePointOfSale size={16} className="text-brand" /> POS Counter
                </Link>
                <Link
                  href="/owner/settings"
                  className="dropdown-item d-flex align-items-center gap-2 py-2 rounded-2 text-navy small"
                  onClick={closeAllDropdowns}
                >
                  <BiUser size={16} /> Restaurant Settings
                </Link>
                <button
                  type="button"
                  className="dropdown-item d-flex align-items-center gap-2 py-2 rounded-2 text-danger small"
                  onClick={() => {
                    closeAllDropdowns();
                    logout();
                  }}
                >
                  <BiLogOut size={16} /> Sign Out
                </button>
                <button
                  type="button"
                  className="dropdown-item d-flex align-items-center gap-2 py-2 rounded-2 text-danger small"
                  onClick={() => {
                    closeAllDropdowns();
                    logoutAll();
                  }}
                >
                  <BiLogOut size={16} /> Logout All Devices
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { API_BASE_URL } from '@/lib/api';
import {
  BiLockAlt,
  BiEnvelope,
  BiRightArrowAlt,
  BiStore,
  BiPhone,
  BiShow,
  BiHide,
  BiTimeFive,
  BiQrScan,
  BiCheckShield,
  BiShieldQuarter,
} from 'react-icons/bi';

export default function LoginPage() {
  const { loginWithBackend, loginAsRole } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleFormLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your Owner or Staff email / phone and password.');
      return;
    }

    setIsLoading(true);
    const result = await loginWithBackend(identifier, password, 'restaurant');
    if (!result.success) {
      setError(result.error || 'Authentication failed. Check credentials or backend server on port 5000.');
      setIsLoading(false);
    }
  };

  return (
    <div
      className="zestora-dark-shell min-vh-100 d-flex flex-column justify-content-between position-relative overflow-hidden"
      style={{
        backgroundColor: '#070D18',
        color: '#E2E8F0',
        backgroundImage:
          'radial-gradient(circle at 12% 18%, rgba(230, 57, 70, 0.14) 0%, transparent 42%), radial-gradient(circle at 88% 80%, rgba(79, 70, 229, 0.16) 0%, transparent 44%)',
      }}
    >
      {/* Top Navbar */}
      <header
        className="py-3 px-3 px-md-4"
        style={{
          backgroundColor: 'rgba(13, 20, 36, 0.85)',
          borderBottom: '1px solid #1E293B',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div className="container d-flex align-items-center justify-content-between gap-2">
          <Link href="/" className="d-flex align-items-center gap-2 text-decoration-none">
            <div
              className="d-flex align-items-center justify-content-center text-white fw-bold shadow-sm"
              style={{
                width: '38px',
                height: '38px',
                fontSize: '19px',
                lineHeight: 1,
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #E63946 0%, #FF6B6B 100%)',
              }}
            >
              Z
            </div>
            <div>
              <div className="fw-bold fs-5 text-white lh-1">
                ZEST<span style={{ color: '#E63946' }}>ORA</span>
              </div>
              <div style={{ fontSize: '10px', color: '#64748B', letterSpacing: '0.8px' }} className="fw-semibold">
                BISTRO POS &bull; LIVE ERP
              </div>
            </div>
          </Link>

          <div className="d-flex align-items-center gap-2">
            <Link
              href="/verify-otp"
              className="btn btn-sm rounded-3 px-3 fw-semibold"
              style={{
                backgroundColor: '#131B2E',
                border: '1px solid #23314E',
                color: '#E2E8F0',
                fontSize: '12.5px',
              }}
            >
              Staff Invite OTP
            </Link>
            <span
              className="d-none d-sm-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill fw-semibold"
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#10B981',
                fontSize: '11.5px',
              }}
            >
              <span
                className="d-inline-block rounded-circle"
                style={{ width: '7px', height: '7px', backgroundColor: '#10B981', boxShadow: '0 0 8px #10B981' }}
              />
              Restaurant Tenant Realm
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container my-auto py-4 py-md-5">
        <div className="row align-items-center justify-content-center g-4 g-lg-5">
          {/* Left Bistro Telemetry Showcase (Desktop) */}
          <div className="col-lg-6 d-none d-lg-block">
            <div className="pe-lg-4">
              <div className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill mb-3"
                style={{
                  backgroundColor: 'rgba(230, 57, 70, 0.12)',
                  border: '1px solid rgba(230, 57, 70, 0.28)',
                  color: '#FF6B6B',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  letterSpacing: '0.6px',
                }}
              >
                <span
                  className="d-inline-block rounded-circle"
                  style={{ width: '7px', height: '7px', backgroundColor: '#E63946' }}
                />
                LIVE RESTAURANT OPERATIONS SUITE
              </div>

              <h1 className="fw-bold text-white mb-3" style={{ fontSize: '40px', lineHeight: 1.15, letterSpacing: '-0.8px' }}>
                Power Every Table, Kitchen KOT &amp; Settlement.
              </h1>
              <p className="mb-4" style={{ color: '#94A3B8', fontSize: '15px', lineHeight: 1.6 }}>
                Sign in with your Restaurant Owner or Staff account to access live Socket.IO kitchen timers, Captain ordering, GST billing, and instant Table QR payments.
              </p>

              <div className="d-flex flex-column gap-3 mb-4">
                <div
                  className="p-3 rounded-4 d-flex align-items-start gap-3"
                  style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}
                >
                  <div
                    className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                    style={{ width: '40px', height: '40px', backgroundColor: 'rgba(245, 158, 11, 0.14)', color: '#F59E0B' }}
                  >
                    <BiTimeFive size={21} />
                  </div>
                  <div>
                    <div className="fw-bold text-white" style={{ fontSize: '14px' }}>
                      Real-Time Kitchen KDS &amp; Order Ready Alarms
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#94A3B8' }}>
                      Automatic countdown timers from KOT start and instant audio alerts on Captain &amp; TV Queue displays.
                    </div>
                  </div>
                </div>

                <div
                  className="p-3 rounded-4 d-flex align-items-start gap-3"
                  style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}
                >
                  <div
                    className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                    style={{ width: '40px', height: '40px', backgroundColor: 'rgba(16, 185, 129, 0.14)', color: '#10B981' }}
                  >
                    <BiQrScan size={20} />
                  </div>
                  <div>
                    <div className="fw-bold text-white" style={{ fontSize: '14px' }}>
                      Table QR Menu &amp; Instant GST Settlement
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#94A3B8' }}>
                      Customers scan, order, track live cooking progress, and settle via UPI or Razorpay with auto-synced dashboard revenue.
                    </div>
                  </div>
                </div>

                <div
                  className="p-3 rounded-4 d-flex align-items-start gap-3"
                  style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}
                >
                  <div
                    className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                    style={{ width: '40px', height: '40px', backgroundColor: 'rgba(79, 70, 229, 0.16)', color: '#818CF8' }}
                  >
                    <BiCheckShield size={20} />
                  </div>
                  <div>
                    <div className="fw-bold text-white" style={{ fontSize: '14px' }}>
                      Outlet Role Limits &amp; Instant Session Guard
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#94A3B8' }}>
                      Granular discount/refund caps, approval workflows, and live Socket.IO session enforcement.
                    </div>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                {['Restaurant Owner', 'Outlet Manager', 'Cashier / POS', 'Captain App', 'Kitchen KDS'].map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-pill fw-semibold"
                    style={{
                      backgroundColor: '#0D1424',
                      border: '1px solid #1E293B',
                      color: '#94A3B8',
                      fontSize: '11.5px',
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="col-12 col-sm-10 col-md-8 col-lg-5">
            <div
              className="p-4 p-sm-5 rounded-4 shadow-lg"
              style={{
                backgroundColor: '#0D1424',
                border: '1px solid #1E293B',
                boxShadow: '0 24px 64px rgba(0, 0, 0, 0.55)',
              }}
            >
              <div className="text-center mb-4">
                <div
                  className="d-inline-flex align-items-center justify-content-center text-white fw-bold mb-3"
                  style={{
                    width: '52px',
                    height: '52px',
                    fontSize: '22px',
                    borderRadius: '14px',
                    background: 'linear-gradient(135deg, #E63946 0%, #C92F3B 100%)',
                    boxShadow: '0 10px 24px rgba(230, 57, 70, 0.32)',
                  }}
                >
                  <BiStore size={26} />
                </div>
                <h3 className="fw-bold text-white mb-1" style={{ letterSpacing: '-0.4px' }}>
                  Restaurant Sign In
                </h3>
                <p className="mb-0" style={{ color: '#94A3B8', fontSize: '13.5px' }}>
                  Enter Owner or Staff credentials to launch POS &amp; Back Office
                </p>
              </div>

              {error && (
                <div
                  className="p-3 rounded-3 mb-3 small"
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    color: '#FCA5A5',
                  }}
                >
                  <div className="fw-semibold">{error}</div>
                </div>
              )}

              <form onSubmit={handleFormLogin}>
                <div className="mb-3">
                  <label className="form-label fw-semibold" style={{ color: '#CBD5E1', fontSize: '12.5px' }}>
                    Email or Phone Number
                  </label>
                  <div className="input-group">
                    <span className="input-group-text">
                      {identifier.includes('@') || !identifier ? (
                        <BiEnvelope size={18} />
                      ) : (
                        <BiPhone size={18} />
                      )}
                    </span>
                    <input
                      type="text"
                      className="form-control py-2"
                      placeholder="owner@restaurant.com or +919876543210"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      autoComplete="username"
                      required
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <div className="d-flex justify-content-between align-items-center mb-1.5">
                    <label className="form-label fw-semibold mb-0" style={{ color: '#CBD5E1', fontSize: '12.5px' }}>
                      Password
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-decoration-none fw-semibold"
                      style={{ color: '#FF6B6B', fontSize: '12px' }}
                    >
                      Forgot Password?
                    </Link>
                  </div>
                  <div className="input-group">
                    <span className="input-group-text">
                      <BiLockAlt size={18} />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-control py-2"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      className="input-group-text"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <BiHide size={18} /> : <BiShow size={18} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn w-100 py-2.5 fw-semibold d-flex align-items-center justify-content-center gap-2 text-white mt-3 rounded-3"
                  style={{
                    minHeight: '46px',
                    background: 'linear-gradient(135deg, #E63946 0%, #C92F3B 100%)',
                    border: 'none',
                    boxShadow: '0 8px 20px rgba(230, 57, 70, 0.28)',
                  }}
                >
                  <span>{isLoading ? 'Authenticating...' : 'Sign In to Restaurant POS'}</span>
                  <BiRightArrowAlt size={20} />
                </button>
              </form>

              <div className="mt-4 pt-3" style={{ borderTop: '1px solid #1E293B' }}>
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <Link
                      href="/verify-otp"
                      className="btn btn-sm w-100 py-2 fw-semibold rounded-3 d-flex align-items-center justify-content-center gap-1"
                      style={{
                        backgroundColor: '#131B2E',
                        border: '1px solid #23314E',
                        color: '#E2E8F0',
                        fontSize: '12px',
                      }}
                    >
                      <BiPhone size={15} />
                      <span>Staff OTP Invite</span>
                    </Link>
                  </div>
                  <div className="col-6">
                    <button
                      type="button"
                      onClick={() => loginAsRole('restaurant_owner')}
                      className="btn btn-sm w-100 py-2 fw-semibold rounded-3 d-flex align-items-center justify-content-center gap-1"
                      style={{
                        backgroundColor: 'rgba(230, 57, 70, 0.12)',
                        border: '1px solid rgba(230, 57, 70, 0.3)',
                        color: '#FF6B6B',
                        fontSize: '12px',
                      }}
                    >
                      <BiStore size={15} />
                      <span>Offline Demo</span>
                    </button>
                  </div>
                </div>

                <div className="d-flex flex-column align-items-center gap-1.5 text-center">
                  <div style={{ fontSize: '11px', color: '#64748B' }}>
                    Auth Endpoint: <code style={{ color: '#94A3B8' }}>{API_BASE_URL}/auth/login</code>
                  </div>
                  <Link
                    href="/super-admin/login"
                    className="text-decoration-none d-inline-flex align-items-center gap-1 fw-medium"
                    style={{ fontSize: '11.5px', color: '#818CF8' }}
                  >
                    <BiShieldQuarter size={14} />
                    <span>Platform Super Admin Console &rarr;</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer
        className="py-3 text-center"
        style={{ backgroundColor: '#0D1424', borderTop: '1px solid #1E293B' }}
      >
        <span style={{ color: '#64748B', fontSize: '12px' }}>
          Zestora &bull; Restaurant Management &amp; Live POS &copy; 2026.
        </span>
      </footer>
    </div>
  );
}

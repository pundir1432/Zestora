'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { API_BASE_URL } from '@/lib/api';
import {
  BiLockAlt,
  BiEnvelope,
  BiRightArrowAlt,
  BiShieldQuarter,
  BiShow,
  BiHide,
  BiStore,
} from 'react-icons/bi';

export default function SuperAdminLoginPage() {
  const { loginWithBackend, loginAsRole } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your Platform Admin email and password.');
      return;
    }

    setIsLoading(true);
    const result = await loginWithBackend(email, password, 'platform');
    if (!result.success) {
      setError(result.error || 'Platform authentication failed. Verify credentials or backend on port 5000.');
      setIsLoading(false);
    }
  };

  return (
    <div
      className="zestora-dark-shell min-vh-100 d-flex flex-column justify-content-between"
      style={{
        backgroundColor: '#070D18',
        color: '#E2E8F0',
        backgroundImage:
          'radial-gradient(circle at 20% 20%, rgba(79, 70, 229, 0.18) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(16, 185, 129, 0.1) 0%, transparent 45%)',
      }}
    >
      <header
        className="py-3 px-3 px-md-4"
        style={{
          backgroundColor: 'rgba(13, 20, 36, 0.85)',
          borderBottom: '1px solid #1E293B',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div className="container d-flex align-items-center justify-content-between">
          <Link href="/" className="d-flex align-items-center gap-2 text-decoration-none">
            <div
              className="d-flex align-items-center justify-content-center text-white fw-bold shadow-sm"
              style={{
                width: '38px',
                height: '38px',
                fontSize: '19px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)',
              }}
            >
              <BiShieldQuarter size={20} />
            </div>
            <div>
              <div className="fw-bold fs-5 text-white lh-1">
                ZEST<span style={{ color: '#818CF8' }}>ORA</span>
              </div>
              <div style={{ fontSize: '10px', color: '#64748B', letterSpacing: '0.8px' }} className="fw-semibold">
                PLATFORM SUPER ADMIN CONSOLE
              </div>
            </div>
          </Link>

          <Link
            href="/login"
            className="btn btn-sm rounded-3 px-3 fw-semibold d-flex align-items-center gap-1.5"
            style={{
              backgroundColor: '#131B2E',
              border: '1px solid #23314E',
              color: '#E2E8F0',
              fontSize: '12.5px',
            }}
          >
            <BiStore size={15} />
            <span>Restaurant POS Login</span>
          </Link>
        </div>
      </header>

      <main className="container my-auto py-5">
        <div className="row justify-content-center">
          <div className="col-12 col-sm-10 col-md-7 col-lg-5 col-xl-4">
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
                  className="d-inline-flex align-items-center justify-content-center text-white mb-3"
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '14px',
                    background: 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)',
                    boxShadow: '0 10px 24px rgba(79, 70, 229, 0.35)',
                  }}
                >
                  <BiShieldQuarter size={26} />
                </div>
                <h3 className="fw-bold text-white mb-1" style={{ letterSpacing: '-0.4px' }}>
                  Platform Console
                </h3>
                <p className="mb-0" style={{ color: '#94A3B8', fontSize: '13.5px' }}>
                  Manage Restaurant Tenants, Subscriptions &amp; Kill-Switch Controls
                </p>
              </div>

              {error && (
                <div
                  className="p-3 rounded-3 mb-3 small fw-semibold"
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    color: '#FCA5A5',
                  }}
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold" style={{ color: '#CBD5E1', fontSize: '12.5px' }}>
                    Platform Admin Email
                  </label>
                  <div className="input-group">
                    <span className="input-group-text">
                      <BiEnvelope size={18} />
                    </span>
                    <input
                      type="email"
                      className="form-control py-2"
                      placeholder="platform@saas.local"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label fw-semibold" style={{ color: '#CBD5E1', fontSize: '12.5px' }}>
                    Password
                  </label>
                  <div className="input-group">
                    <span className="input-group-text">
                      <BiLockAlt size={18} />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-control py-2"
                      placeholder="Enter platform password"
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
                  className="btn w-100 py-2.5 fw-semibold d-flex align-items-center justify-content-center gap-2 text-white rounded-3"
                  style={{
                    minHeight: '46px',
                    background: 'linear-gradient(135deg, #4F46E5 0%, #4338CA 100%)',
                    border: 'none',
                    boxShadow: '0 8px 20px rgba(79, 70, 229, 0.3)',
                  }}
                >
                  <span>{isLoading ? 'Authenticating...' : 'Sign In to Platform Console'}</span>
                  <BiRightArrowAlt size={20} />
                </button>
              </form>

              <div className="mt-4 pt-3 text-center" style={{ borderTop: '1px solid #1E293B' }}>
                <button
                  type="button"
                  onClick={() => loginAsRole('super_admin')}
                  className="btn btn-sm w-100 py-2 fw-semibold rounded-3 mb-2"
                  style={{
                    backgroundColor: 'rgba(79, 70, 229, 0.14)',
                    border: '1px solid rgba(79, 70, 229, 0.3)',
                    color: '#A5B4FC',
                    fontSize: '12px',
                  }}
                >
                  Preview Platform UI (Offline Demo)
                </button>
                <div style={{ fontSize: '11px', color: '#64748B' }}>
                  Auth Endpoint: <code style={{ color: '#94A3B8' }}>{API_BASE_URL}/platform/auth/login</code>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer
        className="py-3 text-center"
        style={{ backgroundColor: '#0D1424', borderTop: '1px solid #1E293B' }}
      >
        <span style={{ color: '#64748B', fontSize: '12px' }}>
          Zestora Platform Governance &bull; Multi-Tenant Control Plane &copy; 2026.
        </span>
      </footer>
    </div>
  );
}

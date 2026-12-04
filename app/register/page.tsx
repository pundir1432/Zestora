'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { backendService } from '@/lib/backendService';
import { getApiErrorMessage } from '@/lib/api';
import { BiShieldX, BiLockAlt, BiRightArrowAlt, BiInfoCircle } from 'react-icons/bi';

export default function RegisterDisabledPage() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [apiNotice, setApiNotice] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const handleCheckRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setApiNotice('');
    try {
      await backendService.registerDisabledCheck({ name, email });
    } catch (err: any) {
      setApiNotice(
        getApiErrorMessage(err, 'Public signup is disabled (HTTP 403). Tenants must be provisioned by Platform Super Admin.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="zestora-dark-shell min-vh-100 d-flex flex-column justify-content-between"
      style={{
        backgroundColor: '#070D18',
        color: '#E2E8F0',
        backgroundImage: 'radial-gradient(circle at 15% 20%, rgba(230, 57, 70, 0.12) 0%, transparent 45%)',
      }}
    >
      <header
        className="py-3 px-4"
        style={{ backgroundColor: '#0D1424', borderBottom: '1px solid #1E293B' }}
      >
        <div className="container d-flex align-items-center justify-content-between">
          <Link href="/" className="d-flex align-items-center gap-2 text-decoration-none">
            <div
              className="d-flex align-items-center justify-content-center rounded-3 text-white fw-bold shadow-sm"
              style={{ width: '38px', height: '38px', fontSize: '20px', background: 'linear-gradient(135deg, #E63946 0%, #C92F3B 100%)' }}
            >
              Z
            </div>
            <span className="fw-bold fs-4 text-white">
              ZEST<span style={{ color: '#E63946' }}>ORA</span>
            </span>
          </Link>
          <Link href="/login" className="btn btn-sm btn-outline-secondary px-3 rounded-3">
            Sign In
          </Link>
        </div>
      </header>

      <main className="container my-auto py-5">
        <div className="row justify-content-center">
          <div className="col-12 col-md-7 col-lg-5">
            <div className="app-card p-4 p-md-5 shadow-lg rounded-4 text-center">
              <div className="mx-auto bg-warning bg-opacity-10 text-warning p-3 rounded-circle mb-3 d-inline-flex">
                <BiLockAlt size={36} />
              </div>
              <h4 className="fw-bold text-navy mb-2">Public Signup Disabled</h4>
              <p className="text-muted-custom small mb-4">
                New restaurant tenants and owners are provisioned exclusively by the <strong>Platform Console Super Admin</strong>. Staff members join via an <strong>OTP Invite</strong>.
              </p>

              <div className="alert alert-info border-0 bg-info bg-opacity-10 small text-start d-flex gap-2 mb-4">
                <BiInfoCircle size={20} className="text-primary flex-shrink-0 mt-0.5" />
                <div>
                  If you received a staff invite SMS/WhatsApp OTP, use the{' '}
                  <Link href="/verify-otp" className="fw-bold text-brand">
                    Staff Invite OTP Activation
                  </Link>{' '}
                  page.
                </div>
              </div>

              {apiNotice && (
                <div className="alert alert-danger py-2 small text-start d-flex gap-2 align-items-center mb-3">
                  <BiShieldX size={18} className="flex-shrink-0" />
                  <span>{apiNotice}</span>
                </div>
              )}

              <form onSubmit={handleCheckRegister} className="text-start mb-3">
                <div className="mb-2">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Restaurant / Owner Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="mb-3">
                  <input
                    type="email"
                    className="form-control form-control-sm"
                    placeholder="Business Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={loading} className="btn btn-outline-secondary btn-sm w-100">
                  {loading ? 'Checking Registration Policy...' : 'Test Registration Endpoint'}
                </button>
              </form>

              <div className="d-grid gap-2">
                <Link href="/login" className="btn btn-brand text-white fw-semibold d-flex align-items-center justify-content-center gap-2">
                  <span>Go to Restaurant Login</span>
                  <BiRightArrowAlt size={18} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-3 text-center" style={{ backgroundColor: '#0D1424', borderTop: '1px solid #1E293B' }}>
        <span className="text-muted-custom small">
          Zestora Enterprise Hospitality Platform &copy; 2026.
        </span>
      </footer>
    </div>
  );
}

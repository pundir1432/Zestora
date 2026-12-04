'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { backendService } from '@/lib/backendService';
import { getApiErrorMessage } from '@/lib/api';
import { BiEnvelope, BiCheckCircle, BiRightArrowAlt, BiLockAlt, BiArrowBack } from 'react-icons/bi';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverMessage, setServerMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const trimmed = identifier.trim();
      const payload = trimmed.includes('@') ? { email: trimmed } : { phone: trimmed };
      const res = await backendService.forgotPassword(payload);
      setServerMessage(res?.message || 'Password reset instructions dispatched if the account exists.');
      setSubmitted(true);
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Failed to send reset instructions.'));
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
            Back to Sign In
          </Link>
        </div>
      </header>

      <main className="container my-auto py-5">
        <div className="row justify-content-center">
          <div className="col-12 col-md-6 col-lg-5">
            <div className="app-card p-4 p-md-5 shadow-lg rounded-4">
              <div className="text-center mb-4">
                <div className="mx-auto bg-brand bg-opacity-10 text-brand p-3 rounded-circle mb-3 d-inline-flex">
                  <BiLockAlt size={36} />
                </div>
                <h4 className="fw-bold text-navy mb-1">Recover Your Password</h4>
                <p className="text-muted-custom small">
                  Enter your registered business email or phone number to receive a password reset token.
                </p>
              </div>

              {error && <div className="alert alert-danger py-2 small mb-3">{error}</div>}

              {submitted ? (
                <div className="text-center">
                  <div className="alert alert-success py-3 rounded-3 mb-4 text-start">
                    <div className="d-flex align-items-start gap-2">
                      <BiCheckCircle size={22} className="text-success flex-shrink-0 mt-1" />
                      <div>
                        <strong>Reset Request Dispatched</strong>
                        <p className="small mb-0 mt-1">{serverMessage}</p>
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/reset-password?email=${encodeURIComponent(identifier)}`}
                    className="btn btn-brand w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2 shadow-sm text-white mb-3"
                  >
                    <span>Proceed to Reset Password</span>
                    <BiRightArrowAlt size={20} />
                  </Link>

                  <button
                    type="button"
                    className="btn btn-sm btn-link text-muted"
                    onClick={() => setSubmitted(false)}
                  >
                    Try a different account
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="mb-4">
                    <label className="form-label small fw-semibold text-navy">Registered Email or Phone</label>
                    <div className="input-group">
                      <span className="input-group-text bg-surface border-subtle text-muted">
                        <BiEnvelope size={18} />
                      </span>
                      <input
                        type="text"
                        className="form-control border-subtle"
                        placeholder="owner@restaurant.com or 9876543210"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-brand w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2 shadow-sm text-white mb-3"
                  >
                    <span>{loading ? 'Sending...' : 'Send Reset Token'}</span>
                    <BiRightArrowAlt size={20} />
                  </button>

                  <div className="text-center">
                    <Link href="/login" className="small text-muted-custom text-decoration-none d-inline-flex align-items-center gap-1">
                      <BiArrowBack /> Back to Login
                    </Link>
                  </div>
                </form>
              )}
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

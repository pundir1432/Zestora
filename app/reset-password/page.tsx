'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { backendService } from '@/lib/backendService';
import { getApiErrorMessage } from '@/lib/api';
import { BiLockAlt, BiCheckCircle, BiRightArrowAlt, BiKey } from 'react-icons/bi';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get('email') || '';
  const tokenParam = searchParams.get('token') || '';

  const [email, setEmail] = useState(emailParam);
  const [token, setToken] = useState(tokenParam);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token.trim()) {
      setError('Please enter your password reset token.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await backendService.resetPassword({
        token: token.trim(),
        newPassword: password,
        email: email.trim() || undefined,
      });
      setSuccess(true);
      setTimeout(() => {
        router.push('/login');
      }, 1800);
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Failed to reset password. Check token and try again.'));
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
          <div className="col-12 col-md-6 col-lg-5">
            <div className="app-card p-4 p-md-5 shadow-lg rounded-4">
              <div className="text-center mb-4">
                <div className="mx-auto bg-brand bg-opacity-10 text-brand p-3 rounded-circle mb-3 d-inline-flex">
                  <BiLockAlt size={36} />
                </div>
                <h4 className="fw-bold text-navy mb-1">Set New Password</h4>
                <p className="text-muted-custom small">
                  Enter your reset token and choose a new password
                </p>
              </div>

              {error && (
                <div className="alert alert-danger py-2 small mb-3 rounded-2">
                  {error}
                </div>
              )}

              {success ? (
                <div className="alert alert-success py-3 rounded-3 text-center">
                  <BiCheckCircle size={32} className="text-success mb-2 d-block mx-auto" />
                  <strong className="d-block">Password Reset Successful!</strong>
                  <span className="small text-muted">Redirecting to login...</span>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-navy">Reset Token</label>
                    <div className="input-group">
                      <span className="input-group-text bg-surface border-subtle text-muted">
                        <BiKey size={18} />
                      </span>
                      <input
                        type="text"
                        className="form-control border-subtle"
                        placeholder="Paste reset token"
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-navy">Account Email (Optional)</label>
                    <input
                      type="email"
                      className="form-control border-subtle"
                      placeholder="owner@restaurant.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-navy">New Password</label>
                    <input
                      type="password"
                      className="form-control border-subtle"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label small fw-semibold text-navy">Confirm New Password</label>
                    <input
                      type="password"
                      className="form-control border-subtle"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-brand w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2 shadow-sm text-white"
                  >
                    <span>{loading ? 'Updating Password...' : 'Update Password'}</span>
                    <BiRightArrowAlt size={20} />
                  </button>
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-vh-100 p-5 text-center text-white" style={{ backgroundColor: '#070D18' }}>Loading reset password form...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}

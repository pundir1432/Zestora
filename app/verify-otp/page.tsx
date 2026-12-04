'use client';

import React, { useState, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { backendService } from '@/lib/backendService';
import { getApiErrorMessage } from '@/lib/api';
import {
  BiPhone,
  BiCheckCircle,
  BiRightArrowAlt,
  BiCheckShield,
  BiLockAlt,
} from 'react-icons/bi';

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPhone = searchParams.get('phone') || '';
  const initialInviteId = searchParams.get('inviteId') || '';

  const [phone, setPhone] = useState(initialPhone);
  const [inviteId, setInviteId] = useState(initialInviteId);
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleOtpChange = (index: number, value: string) => {
    const cleanVal = value.replace(/[^0-9]/g, '');
    if (!cleanVal && value !== '') return;

    const newOtp = [...otp];
    if (cleanVal.length > 1) {
      const pasted = cleanVal.slice(0, 6).split('');
      for (let i = 0; i < 6; i++) {
        if (pasted[i]) newOtp[i] = pasted[i];
      }
      setOtp(newOtp);
      const nextIndex = Math.min(pasted.length, 5);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    newOtp[index] = cleanVal;
    setOtp(newOtp);

    if (cleanVal && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const otpCode = otp.join('');
    if (otpCode.length < 4) {
      setError('Please enter the verification OTP.');
      return;
    }
    if (!inviteId.trim() && !phone.trim()) {
      setError('Please enter either Invite ID or invited Phone number.');
      return;
    }
    if (password.length < 6) {
      setError('Please set a staff login password (at least 6 characters).');
      return;
    }

    setLoading(true);
    try {
      await backendService.verifyStaffInviteOtp({
        inviteId: inviteId.trim() || undefined,
        phone: phone.trim() || undefined,
        otp: otpCode,
        password,
      });
      setSuccess(true);
      setTimeout(() => {
        router.push('/login');
      }, 1500);
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'OTP verification failed. Check invite details and OTP.'));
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
              <div className="mx-auto bg-brand bg-opacity-10 text-brand p-3 rounded-circle mb-3 d-inline-flex">
                <BiPhone size={36} />
              </div>

              <h4 className="fw-bold text-navy mb-1">Accept Staff Invite via OTP</h4>
              <p className="text-muted-custom small mb-4">
                Enter your invited phone number (or Invite ID), 6-digit OTP, and set your account password.
              </p>

              {error && <div className="alert alert-danger py-2 small text-start mb-3">{error}</div>}

              {success ? (
                <div className="alert alert-success py-4 rounded-3 text-center">
                  <div className="text-success mb-2">
                    <BiCheckCircle size={44} />
                  </div>
                  <h6 className="fw-bold mb-1">Account Activated!</h6>
                  <p className="small text-muted mb-0">
                    Redirecting you to login...
                  </p>
                </div>
              ) : (
                <form onSubmit={handleVerify} className="text-start">
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-navy">Invited Phone Number</label>
                    <input
                      type="text"
                      className="form-control border-subtle"
                      placeholder="+91 9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-navy">Invite ID (Optional if Phone given)</label>
                    <input
                      type="text"
                      className="form-control border-subtle"
                      placeholder="Invite ID"
                      value={inviteId}
                      onChange={(e) => setInviteId(e.target.value)}
                    />
                  </div>

                  <label className="form-label small fw-semibold text-navy d-block text-center">6-Digit OTP</label>
                  <div className="d-flex justify-content-center gap-1 gap-sm-2 mb-3">
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => { inputRefs.current[idx] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        className="form-control text-center fs-5 fw-bold border-2 text-navy"
                        style={{ width: 'clamp(36px, 11vw, 48px)', height: 'clamp(44px, 13vw, 52px)', borderRadius: '8px', padding: '0' }}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(idx, e)}
                      />
                    ))}
                  </div>

                  <div className="mb-4">
                    <label className="form-label small fw-semibold text-navy">Set Login Password</label>
                    <div className="input-group">
                      <span className="input-group-text bg-surface border-subtle text-muted">
                        <BiLockAlt size={18} />
                      </span>
                      <input
                        type="password"
                        className="form-control border-subtle"
                        placeholder="Minimum 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-brand w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2 shadow-sm text-white mb-3"
                  >
                    <span>{loading ? 'Verifying OTP...' : 'Verify OTP & Activate Staff Account'}</span>
                    <BiRightArrowAlt size={20} />
                  </button>
                </form>
              )}

              <div className="mt-4 pt-3 border-top text-center">
                <div className="d-flex align-items-center justify-content-center gap-1 text-muted-custom small">
                  <BiCheckShield className="text-success" size={18} />
                  <span>256-Bit SSL Encrypted Invite Verification</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-3 text-center" style={{ backgroundColor: '#0D1424', borderTop: '1px solid #1E293B' }}>
        <span className="text-muted-custom small">
          Zestora Multi-Tenant SaaS Platform &copy; 2026. All rights reserved.
        </span>
      </footer>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="min-vh-100 p-5 text-center text-white" style={{ backgroundColor: '#070D18' }}>Loading OTP verification...</div>}>
      <VerifyOtpContent />
    </Suspense>
  );
}

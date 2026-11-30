'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BiCheckCircle,
  BiTimeFive,
  BiStore,
  BiQrScan,
  BiVolumeFull,
  BiVolumeMute,
  BiMessageRoundedCheck,
  BiChevronRight,
  BiCheck,
  BiDish,
  BiArrowBack,
  BiShareAlt,
} from 'react-icons/bi';
import { MdOutlineDeliveryDining, MdOutlineTakeoutDining } from 'react-icons/md';

export default function OrderTrackerPage() {
  const [activeTab, setActiveTab] = useState<'tracking' | 'ready'>('tracking');
  const [audioChimeEnabled, setAudioChimeEnabled] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const playChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.setValueAtTime(880.0, now + 0.15); // A5
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.6);
      }
    } catch (e) {
      // Audio autoplay policy
    }
  };

  const triggerReadySimulation = () => {
    setActiveTab('ready');
    if (audioChimeEnabled) {
      playChime();
    }
    showNotification('Order #K-042 is now Ready at Counter #1!');
  };

  return (
    <div
      className="min-vh-100 py-3 px-2 px-md-4"
      style={{
        backgroundColor: '#070D18',
        color: '#E2E8F0',
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Toast */}
      {toastMessage && (
        <div
          className="position-fixed top-0 start-50 translate-middle-x mt-4 px-4 py-2 rounded-pill shadow-lg border border-emerald-500 text-white d-flex align-items-center gap-2"
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.95)',
            zIndex: 9999,
            backdropFilter: 'blur(8px)',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          <BiCheckCircle size={18} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Mobile Container (centered for phone simulation) */}
      <div className="mx-auto" style={{ maxWidth: '480px' }}>
        {/* Navigation Bar */}
        <div className="d-flex align-items-center justify-content-between mb-3 px-2">
          <div className="d-flex align-items-center gap-2">
            <Link
              href="/owner/dashboard"
              className="btn btn-sm rounded-circle p-2 text-white"
              style={{ backgroundColor: '#131B2E', border: '1px solid #1E293B' }}
            >
              <BiArrowBack size={18} />
            </Link>
            <div>
              <div className="fw-bold text-white lh-1" style={{ fontSize: '15px' }}>
                The Amber Oak Bistro
              </div>
              <div className="d-flex align-items-center gap-1 mt-1" style={{ fontSize: '11px', color: '#10B981' }}>
                <span className="d-inline-block rounded-circle bg-emerald-400" style={{ width: '6px', height: '6px', backgroundColor: '#10B981' }} />
                <span>Live KDS Sync Active &bull; WhatsApp Ping</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setAudioChimeEnabled(!audioChimeEnabled);
              showNotification(audioChimeEnabled ? 'Audio Chime Muted' : 'Audio Chime Enabled');
            }}
            className="btn btn-sm rounded-pill px-2.5 py-1 text-white d-flex align-items-center gap-1"
            style={{ backgroundColor: '#131B2E', border: '1px solid #1E293B', fontSize: '11px' }}
          >
            {audioChimeEnabled ? <BiVolumeFull size={15} style={{ color: '#10B981' }} /> : <BiVolumeMute size={15} style={{ color: '#94A3B8' }} />}
            <span>{audioChimeEnabled ? 'Chime On' : 'Muted'}</span>
          </button>
        </div>

        {/* Status Switcher Tabs for Demo / Testing */}
        <div className="d-flex rounded-pill p-1 mb-3" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
          <button
            type="button"
            onClick={() => setActiveTab('tracking')}
            className="btn btn-sm flex-fill rounded-pill fw-semibold transition-all"
            style={{
              fontSize: '12px',
              backgroundColor: activeTab === 'tracking' ? '#4F46E5' : 'transparent',
              color: activeTab === 'tracking' ? '#FFFFFF' : '#94A3B8',
              border: 'none',
            }}
          >
            1. Kitchen In-Prep (Timeline)
          </button>
          <button
            type="button"
            onClick={triggerReadySimulation}
            className="btn btn-sm flex-fill rounded-pill fw-semibold transition-all"
            style={{
              fontSize: '12px',
              backgroundColor: activeTab === 'ready' ? '#10B981' : 'transparent',
              color: activeTab === 'ready' ? '#FFFFFF' : '#94A3B8',
              border: 'none',
            }}
          >
            2. Order Ready (Fast-Scan QR)
          </button>
        </div>

        {/* TAB 1: LIVE ORDER TRACKING (KITCHEN IN-PREP) */}
        {activeTab === 'tracking' && (
          <div className="fade-in">
            {/* Big Token Hero Card */}
            <div
              className="p-4 rounded-4 mb-3 position-relative overflow-hidden"
              style={{
                backgroundColor: '#0D1424',
                border: '1px solid #1E293B',
              }}
            >
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="font-monospace" style={{ fontSize: '11px', color: '#64748B' }}>
                  ORDER ID: #AOB-2026-042
                </span>
                <span
                  className="badge rounded-pill px-2.5 py-1 fw-bold d-flex align-items-center gap-1"
                  style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B', fontSize: '11.5px' }}
                >
                  <span className="spinner-grow spinner-grow-sm" style={{ width: '8px', height: '8px' }} />
                  In Kitchen
                </span>
              </div>

              <div className="d-flex align-items-baseline gap-2 mb-2">
                <h1 className="fw-bold text-white mb-0" style={{ fontSize: '38px', letterSpacing: '-1px' }}>
                  TOKEN #K-042
                </h1>
              </div>

              {/* Progress estimate */}
              <div className="d-flex justify-content-between align-items-center mb-1.5" style={{ fontSize: '12.5px' }}>
                <span className="fw-semibold text-emerald-400" style={{ color: '#10B981' }}>
                  Est. Ready in ~4 mins
                </span>
                <span style={{ color: '#64748B', fontSize: '11.5px' }}>Target: 12:46 PM</span>
              </div>

              {/* Visual Progress Bar */}
              <div className="w-100 rounded-pill overflow-hidden position-relative mb-2" style={{ height: '8px', backgroundColor: '#1E293B' }}>
                <div
                  className="h-100 rounded-pill transition-all"
                  style={{
                    width: '68%',
                    background: 'linear-gradient(90deg, #4F46E5 0%, #10B981 100%)',
                    boxShadow: '0 0 10px rgba(16, 185, 129, 0.5)',
                  }}
                />
              </div>
              <div className="d-flex justify-content-between" style={{ fontSize: '10.5px', color: '#64748B' }}>
                <span>Order Received (12:38 PM)</span>
                <span>Pickup Ready</span>
              </div>
            </div>

            {/* Kitchen Order Timeline */}
            <div className="p-4 rounded-4 mb-3" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h2 className="fw-bold text-white mb-0" style={{ fontSize: '15px' }}>
                  Kitchen Order Timeline
                </h2>
                <span className="badge rounded-pill px-2 py-0.5 font-monospace" style={{ backgroundColor: '#131B2E', color: '#94A3B8', fontSize: '10.5px' }}>
                  Station: Tandoor 2
                </span>
              </div>

              {/* Timeline Steps */}
              <div className="position-relative ps-4" style={{ borderLeft: '2px solid #1E293B' }}>
                {/* Step 1: Confirmed */}
                <div className="position-relative mb-3.5">
                  <span
                    className="position-absolute rounded-circle d-flex align-items-center justify-content-center"
                    style={{ left: '-27px', top: '0', width: '20px', height: '20px', backgroundColor: '#10B981', color: '#070D18' }}
                  >
                    <BiCheck size={14} />
                  </span>
                  <div className="d-flex justify-content-between align-items-baseline">
                    <span className="fw-bold text-white" style={{ fontSize: '13px' }}>
                      Order Placed &amp; Confirmed
                    </span>
                    <span style={{ fontSize: '11px', color: '#64748B' }}>12:38 PM</span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                    Instant WhatsApp Bot handshake verified
                  </div>
                </div>

                {/* Step 2: Sent to Kitchen */}
                <div className="position-relative mb-3.5">
                  <span
                    className="position-absolute rounded-circle d-flex align-items-center justify-content-center"
                    style={{ left: '-27px', top: '0', width: '20px', height: '20px', backgroundColor: '#10B981', color: '#070D18' }}
                  >
                    <BiCheck size={14} />
                  </span>
                  <div className="d-flex justify-content-between align-items-baseline">
                    <span className="fw-bold text-white" style={{ fontSize: '13px' }}>
                      Sent to Kitchen (KOT #109)
                    </span>
                    <span style={{ fontSize: '11px', color: '#64748B' }}>12:40 PM</span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                    Chef Rajesh punched slip to live heat rack
                  </div>
                </div>

                {/* Step 3: Sizzling (Active) */}
                <div className="position-relative mb-3.5">
                  <span
                    className="position-absolute rounded-circle d-flex align-items-center justify-content-center"
                    style={{
                      left: '-27px',
                      top: '0',
                      width: '20px',
                      height: '20px',
                      backgroundColor: '#F59E0B',
                      color: '#070D18',
                      boxShadow: '0 0 10px rgba(245, 158, 11, 0.6)',
                    }}
                  >
                    <span className="spinner-grow spinner-grow-sm" style={{ width: '8px', height: '8px', color: '#070D18' }} />
                  </span>
                  <div className="d-flex justify-content-between align-items-baseline">
                    <span className="fw-bold text-warning" style={{ fontSize: '13px', color: '#F59E0B' }}>
                      Sizzling: Tandoor &amp; Mains
                    </span>
                    <span className="badge rounded-pill px-1.5 py-0.5 fw-bold" style={{ backgroundColor: 'rgba(245, 158, 11, 0.2)', color: '#F59E0B', fontSize: '10px' }}>
                      ACTIVE
                    </span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#E2E8F0' }}>
                    Smokey Murgh Tikka on charcoal &bull; Gravy reduction in progress
                  </div>
                </div>

                {/* Step 4: Ready at Counter */}
                <div className="position-relative">
                  <span
                    className="position-absolute rounded-circle d-flex align-items-center justify-content-center"
                    style={{ left: '-27px', top: '0', width: '20px', height: '20px', backgroundColor: '#1E293B', color: '#64748B' }}
                  >
                    <BiTimeFive size={12} />
                  </span>
                  <div className="d-flex justify-content-between align-items-baseline">
                    <span className="fw-semibold" style={{ fontSize: '13px', color: '#64748B' }}>
                      Ready at Counter #1
                    </span>
                    <span style={{ fontSize: '11px', color: '#64748B' }}>Est. ~12:46 PM</span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#475569' }}>
                    Express Takeaway bay expediter handoff
                  </div>
                </div>
              </div>
            </div>

            {/* Pickup Spot Box */}
            <div className="p-3.5 rounded-3 mb-3 d-flex align-items-center gap-3" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div
                className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                style={{ width: '44px', height: '44px', backgroundColor: '#4F46E5', color: '#FFFFFF' }}
              >
                <MdOutlineTakeoutDining size={24} />
              </div>
              <div className="flex-grow-1">
                <div className="fw-bold text-white" style={{ fontSize: '13.5px' }}>
                  Counter #1 (Express Takeaway)
                </div>
                <div style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                  Show this live screen or WhatsApp ping to the expediter when your badge turns green.
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="row g-2 mb-3">
              <div className="col-6">
                <button
                  type="button"
                  onClick={triggerReadySimulation}
                  className="btn btn-sm w-100 py-2.5 rounded-3 fw-semibold text-white d-flex align-items-center justify-content-center gap-1.5"
                  style={{ backgroundColor: '#131B2E', border: '1px solid #23314E', fontSize: '12px' }}
                >
                  <BiQrScan size={16} style={{ color: '#10B981' }} />
                  <span>Show Pickup QR</span>
                </button>
              </div>
              <div className="col-6">
                <button
                  type="button"
                  onClick={() => showNotification('Opening WhatsApp support with Order #AOB-2026-042...')}
                  className="btn btn-sm w-100 py-2.5 rounded-3 fw-semibold text-white d-flex align-items-center justify-content-center gap-1.5"
                  style={{ backgroundColor: '#25D366', border: 'none', fontSize: '12px', color: '#FFFFFF' }}
                >
                  <BiMessageRoundedCheck size={16} />
                  <span>Help on WhatsApp</span>
                </button>
              </div>
            </div>

            {/* Order Breakdown */}
            <div className="p-4 rounded-4 mb-4" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h3 className="fw-bold text-white mb-0" style={{ fontSize: '14px' }}>
                  Order Breakdown
                </h3>
                <span className="badge rounded-pill px-2 py-0.5 font-monospace" style={{ backgroundColor: '#131B2E', color: '#94A3B8', fontSize: '11px' }}>
                  3 Items
                </span>
              </div>

              {/* Item 1 */}
              <div className="d-flex justify-content-between align-items-start py-2 border-bottom border-secondary border-opacity-20">
                <div>
                  <div className="fw-semibold text-white" style={{ fontSize: '13px' }}>
                    2x Butter Chicken Combo Box
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Includes 2 Rumali Roti + Jeera Pulao</div>
                </div>
                <div className="fw-bold font-monospace text-white" style={{ fontSize: '13px' }}>
                  ₹680
                </div>
              </div>

              {/* Item 2 */}
              <div className="d-flex justify-content-between align-items-start py-2 border-bottom border-secondary border-opacity-20">
                <div>
                  <div className="fw-semibold text-white" style={{ fontSize: '13px' }}>
                    1x Murgh Tikka Smokey [Full]
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Spicy &bull; Chef's Angaar Style Char</div>
                </div>
                <div className="fw-bold font-monospace text-white" style={{ fontSize: '13px' }}>
                  ₹420
                </div>
              </div>

              {/* Item 3 */}
              <div className="d-flex justify-content-between align-items-start py-2 border-bottom border-secondary border-opacity-20">
                <div>
                  <div className="fw-semibold text-white" style={{ fontSize: '13px' }}>
                    1x Gulab Jamun (2 pcs)
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Warm melt-in-mouth syrup confection</div>
                </div>
                <div className="fw-bold font-monospace text-white" style={{ fontSize: '13px' }}>
                  ₹120
                </div>
              </div>

              {/* Special notes */}
              <div className="p-2.5 rounded-2 my-2" style={{ backgroundColor: '#090F1E', border: '1px solid #182236', fontSize: '11px', color: '#94A3B8' }}>
                <strong className="text-white">Kitchen Notes:</strong> &ldquo;No Plastic Cutlery &bull; Extra Mint Chutney &amp; Spiced Onions please&rdquo;
              </div>

              {/* Totals */}
              <div className="pt-2">
                <div className="d-flex justify-content-between mb-1" style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                  <span>Items Subtotal</span>
                  <span className="font-monospace">₹1,220.00</span>
                </div>
                <div className="d-flex justify-content-between mb-1" style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                  <span>Taxes &amp; GST (Included)</span>
                  <span className="font-monospace">₹0.00</span>
                </div>
                <div className="d-flex justify-content-between align-items-center pt-2 border-top border-secondary border-opacity-20">
                  <span className="fw-bold text-white" style={{ fontSize: '14px' }}>Total Paid</span>
                  <span className="fw-bold font-monospace text-emerald-400" style={{ fontSize: '18px', color: '#10B981' }}>₹1,220</span>
                </div>
                <div className="mt-1" style={{ fontSize: '10.5px', color: '#64748B' }}>
                  &bull; Paid via UPI (Google Pay) &bull; Txn #UPI-849204
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORDER READY FOR PICKUP WITH FAST-SCAN QR */}
        {activeTab === 'ready' && (
          <div className="fade-in">
            {/* Calling Banner */}
            <div
              className="p-3.5 rounded-4 mb-3 text-center position-relative overflow-hidden"
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                border: '1.5px solid #10B981',
                boxShadow: '0 0 24px rgba(16, 185, 129, 0.25)',
              }}
            >
              <div className="badge rounded-pill px-3 py-1 fw-bold text-uppercase mb-2" style={{ backgroundColor: '#10B981', color: '#070D18', fontSize: '11px' }}>
                &bull; ORDER READY FOR PICKUP &bull; टोकन तैयार है &bull;
              </div>
              <h2 className="fw-bold text-white mb-1" style={{ fontSize: '26px' }}>
                Calling #K-042 at Counter #1
              </h2>
              <p className="mb-0" style={{ fontSize: '12px', color: '#34D399' }}>
                Ready at 12:44 PM &bull; 2 mins ahead of schedule
              </p>
            </div>

            {/* Fast-Scan QR Container */}
            <div className="p-4 rounded-4 mb-3 text-center" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="badge rounded-pill px-2.5 py-0.5 fw-bold" style={{ backgroundColor: '#131B2E', color: '#10B981', fontSize: '11px' }}>
                  LIVE PICKUP TOKEN
                </span>
                <span className="badge rounded-pill px-2.5 py-0.5 fw-semibold" style={{ backgroundColor: '#131B2E', color: '#94A3B8', fontSize: '11px' }}>
                  Tray #08 &bull; Thermal Sealed
                </span>
              </div>

              <div className="fw-bold text-white mb-1" style={{ fontSize: '34px', letterSpacing: '-0.5px' }}>
                TOKEN #K-042
              </div>
              <div className="mb-3" style={{ fontSize: '11.5px', color: '#64748B' }}>
                Order ref: #AOB-2026-042
              </div>

              {/* Fast-Scan QR Code Graphic */}
              <div
                className="mx-auto p-3 rounded-4 mb-3 d-inline-block position-relative"
                style={{
                  backgroundColor: '#070D18',
                  border: '2px solid #10B981',
                  boxShadow: '0 0 30px rgba(16, 185, 129, 0.35)',
                }}
              >
                {/* SVG High-Vis QR Code */}
                <svg width="180" height="180" viewBox="0 0 180 180" fill="none">
                  {/* Background grid */}
                  <rect width="180" height="180" rx="12" fill="#070D18" />

                  {/* Corner Target 1 (Top Left) */}
                  <rect x="15" y="15" width="45" height="45" rx="8" stroke="#10B981" strokeWidth="4" />
                  <rect x="25" y="25" width="25" height="25" rx="4" fill="#10B981" />

                  {/* Corner Target 2 (Top Right) */}
                  <rect x="120" y="15" width="45" height="45" rx="8" stroke="#10B981" strokeWidth="4" />
                  <rect x="130" y="25" width="25" height="25" rx="4" fill="#10B981" />

                  {/* Corner Target 3 (Bottom Left) */}
                  <rect x="15" y="120" width="45" height="45" rx="8" stroke="#10B981" strokeWidth="4" />
                  <rect x="25" y="130" width="25" height="25" rx="4" fill="#10B981" />

                  {/* QR Data Matrix Dots */}
                  <rect x="70" y="20" width="10" height="10" rx="2" fill="#34D399" />
                  <rect x="85" y="20" width="20" height="10" rx="2" fill="#10B981" />
                  <rect x="70" y="35" width="15" height="10" rx="2" fill="#10B981" />
                  <rect x="90" y="35" width="10" height="10" rx="2" fill="#34D399" />
                  <rect x="75" y="50" width="25" height="10" rx="2" fill="#10B981" />

                  <rect x="20" y="70" width="15" height="10" rx="2" fill="#10B981" />
                  <rect x="40" y="70" width="20" height="10" rx="2" fill="#34D399" />
                  <rect x="70" y="70" width="40" height="40" rx="6" fill="#10B981" />
                  <rect x="120" y="70" width="15" height="10" rx="2" fill="#34D399" />
                  <rect x="140" y="70" width="20" height="10" rx="2" fill="#10B981" />

                  <rect x="20" y="85" width="30" height="10" rx="2" fill="#34D399" />
                  <rect x="120" y="85" width="20" height="10" rx="2" fill="#10B981" />
                  <rect x="145" y="85" width="15" height="10" rx="2" fill="#34D399" />

                  <rect x="70" y="120" width="15" height="15" rx="2" fill="#10B981" />
                  <rect x="90" y="120" width="20" height="10" rx="2" fill="#34D399" />
                  <rect x="120" y="120" width="40" height="10" rx="2" fill="#10B981" />
                  <rect x="75" y="140" width="25" height="15" rx="2" fill="#34D399" />
                  <rect x="110" y="135" width="20" height="20" rx="2" fill="#10B981" />
                  <rect x="135" y="145" width="25" height="15" rx="2" fill="#34D399" />
                </svg>
              </div>

              <div className="fw-semibold text-white mb-1" style={{ fontSize: '13px' }}>
                Show this QR code to the expediter at Counter #1
              </div>
              <div style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                Instant barcode scan triggers receipt handoff &amp; bag seal verification
              </div>
            </div>

            {/* Expediter & Counter Info */}
            <div className="p-3.5 rounded-4 mb-4" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="fw-bold text-white" style={{ fontSize: '13.5px' }}>
                  Pickup Instructions
                </span>
                <span className="badge rounded-pill px-2 py-0.5 fw-bold" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981', fontSize: '10.5px' }}>
                  100% DISPATCHED
                </span>
              </div>

              <div className="d-flex align-items-center gap-3 mb-3 p-2.5 rounded-3" style={{ backgroundColor: '#090F1E', border: '1px solid #182236' }}>
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center fw-bold"
                  style={{ width: '40px', height: '40px', backgroundColor: '#10B981', color: '#070D18' }}
                >
                  RK
                </div>
                <div>
                  <div className="fw-bold text-white" style={{ fontSize: '13px' }}>
                    Rajesh K. &bull; Station Lead
                  </div>
                  <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                    Expediter on Duty &bull; Counter #1 (Express Takeaway Bay)
                  </div>
                </div>
              </div>

              <div className="d-flex justify-content-between align-items-center gap-2">
                <Link
                  href="/thermal-seal"
                  className="btn btn-sm flex-fill py-2 rounded-3 fw-semibold text-white d-flex align-items-center justify-content-center gap-1.5"
                  style={{ backgroundColor: '#131B2E', border: '1px solid #23314E', fontSize: '12px' }}
                >
                  <span>View Thermal Bag Seal</span>
                  <BiChevronRight size={16} />
                </Link>
                <Link
                  href="/queue-board"
                  className="btn btn-sm flex-fill py-2 rounded-3 fw-semibold text-white d-flex align-items-center justify-content-center gap-1.5"
                  style={{ backgroundColor: '#4F46E5', border: 'none', fontSize: '12px' }}
                >
                  <span>TV Queue Board</span>
                  <BiChevronRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

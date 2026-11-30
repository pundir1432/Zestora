'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  BiReceipt,
  BiTrendingUp,
  BiTimeFive,
  BiCheckCircle,
  BiPrinter,
  BiDownload,
  BiFile,
  BiStore,
  BiQrScan,
  BiCreditCard,
  BiMoney,
  BiGift,
  BiDish,
  BiCycling,
  BiShoppingBag,
  BiRefresh,
  BiCheckShield,
  BiCheck,
} from 'react-icons/bi';
import { MdOutlinePointOfSale, MdTableRestaurant } from 'react-icons/md';

// Hourly revenue data matching Image 3 (11:00 AM - 11:00 PM)
const HOURLY_DATA = [
  { time: '11 AM', actual: 14200, orders: 12, isNow: false, isProjected: false },
  { time: '12 PM', actual: 28400, orders: 21, isNow: false, isProjected: false },
  { time: '1 PM ★', actual: 38400, orders: 28, isNow: false, isProjected: false, isPeak: true },
  { time: '2 PM', actual: 22100, orders: 16, isNow: false, isProjected: false },
  { time: '3 PM', actual: 11400, orders: 9, isNow: false, isProjected: false },
  { time: '4 PM', actual: 9800, orders: 8, isNow: false, isProjected: false },
  { time: '5 PM (Now)', actual: 15350, orders: 14, isNow: true, isProjected: false },
  { time: '6 PM', projected: 24000, orders: 18, isNow: false, isProjected: true },
  { time: '7 PM', projected: 36000, orders: 26, isNow: false, isProjected: true },
  { time: '8 PM', projected: 41000, orders: 31, isNow: false, isProjected: true },
  { time: '9 PM', projected: 32000, orders: 24, isNow: false, isProjected: true },
  { time: '10 PM', projected: 18000, orders: 15, isNow: false, isProjected: true },
];

export default function SalesIntelligenceDashboard() {
  const [activeFilter, setActiveFilter] = useState<'shift' | 'yesterday' | 'mtd'>('shift');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <DashboardLayout allowedRoles={['restaurant_owner', 'super_admin', 'branch_manager']}>
      <div
        className="min-vh-100 p-2 p-md-4 rounded-4"
        style={{
          backgroundColor: '#070D18',
          color: '#E2E8F0',
          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        {/* Toast Alert */}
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

        {/* Top Header & Telemetry Subtitle */}
        <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3 mb-4">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span
                className="d-inline-block rounded-circle bg-emerald-400"
                style={{
                  width: '8px',
                  height: '8px',
                  backgroundColor: '#10B981',
                  boxShadow: '0 0 10px #10B981',
                }}
              />
              <span
                className="fw-bold tracking-wider"
                style={{ fontSize: '11px', color: '#10B981', letterSpacing: '1px' }}
              >
                TELEMETRY LIVE FEED &bull; NODE_ID: BLR-IND-014SVR
              </span>
            </div>
            <h1 className="fw-bold text-white mb-1" style={{ fontSize: '28px', letterSpacing: '-0.5px' }}>
              Sales &amp; Revenue Intelligence
            </h1>
            <p className="mb-0" style={{ fontSize: '13px', color: '#94A3B8' }}>
              Real-time consolidated register throughput, gross margins, and settle-up audit trail.
            </p>
          </div>

          {/* Action Tools & Filter Bar */}
          <div className="d-flex align-items-center gap-2 flex-wrap">
            {/* Time Filter Pills */}
            <div
              className="d-flex align-items-center p-1 rounded-pill"
              style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}
            >
              <button
                type="button"
                onClick={() => setActiveFilter('shift')}
                className="btn btn-sm rounded-pill px-3 py-1 fw-semibold transition-all"
                style={{
                  fontSize: '12px',
                  backgroundColor: activeFilter === 'shift' ? '#4F46E5' : 'transparent',
                  color: activeFilter === 'shift' ? '#FFFFFF' : '#94A3B8',
                  border: 'none',
                }}
              >
                Shift Today
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('yesterday')}
                className="btn btn-sm rounded-pill px-3 py-1 fw-semibold transition-all"
                style={{
                  fontSize: '12px',
                  backgroundColor: activeFilter === 'yesterday' ? '#4F46E5' : 'transparent',
                  color: activeFilter === 'yesterday' ? '#FFFFFF' : '#94A3B8',
                  border: 'none',
                }}
              >
                Yesterday
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('mtd')}
                className="btn btn-sm rounded-pill px-3 py-1 fw-semibold transition-all"
                style={{
                  fontSize: '12px',
                  backgroundColor: activeFilter === 'mtd' ? '#4F46E5' : 'transparent',
                  color: activeFilter === 'mtd' ? '#FFFFFF' : '#94A3B8',
                  border: 'none',
                }}
              >
                MTD Nov
              </button>
            </div>

            {/* Print Z-Report */}
            <button
              type="button"
              onClick={() => showNotification('Z-Report dispatched to thermal printer #PRN-01')}
              className="btn btn-sm d-flex align-items-center gap-1.5 px-3 py-1.5 rounded-3 fw-semibold text-white"
              style={{
                backgroundColor: '#131B2E',
                border: '1px solid #23314E',
                fontSize: '12px',
              }}
            >
              <BiPrinter size={15} style={{ color: '#94A3B8' }} />
              <span>Print Z-Report</span>
            </button>

            {/* Tally / Zoho CSV */}
            <button
              type="button"
              onClick={() => showNotification('Exporting Tally ERP & Zoho Books XML / CSV payload...')}
              className="btn btn-sm d-flex align-items-center gap-1.5 px-3 py-1.5 rounded-3 fw-semibold text-white"
              style={{
                backgroundColor: '#131B2E',
                border: '1px solid #23314E',
                fontSize: '12px',
              }}
            >
              <BiFile size={15} style={{ color: '#10B981' }} />
              <span>Tally / Zoho CSV</span>
            </button>

            {/* Sales PDF */}
            <button
              type="button"
              onClick={() => showNotification('Generating encrypted Financial Audit PDF...')}
              className="btn btn-sm d-flex align-items-center gap-1.5 px-3 py-1.5 rounded-3 fw-semibold text-white"
              style={{
                backgroundColor: '#4F46E5',
                border: 'none',
                fontSize: '12px',
                boxShadow: '0 4px 12px rgba(79, 70, 229, 0.35)',
              }}
            >
              <BiDownload size={15} />
              <span>Sales PDF</span>
            </button>
          </div>
        </div>

        {/* 4 Top KPI Cards */}
        <div className="row g-3 mb-4">
          {/* Card 1: Gross Revenue */}
          <div className="col-12 col-sm-6 col-xl-3">
            <div
              className="p-3.5 rounded-4 h-100 position-relative overflow-hidden"
              style={{
                backgroundColor: '#0D1424',
                border: '1px solid #1E293B',
              }}
            >
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8', letterSpacing: '0.5px' }}>
                  Gross Revenue (Today)
                </span>
                <span
                  className="badge rounded-pill px-2 py-0.5 fw-bold"
                  style={{
                    backgroundColor: 'rgba(16, 185, 129, 0.15)',
                    color: '#10B981',
                    fontSize: '11px',
                  }}
                >
                  ↗ +14.8%
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '30px', letterSpacing: '-0.5px' }}>
                  ₹1,84,650
                </span>
                <span style={{ fontSize: '12px', color: '#64748B' }}>142 tix</span>
              </div>
              <div className="mb-2" style={{ fontSize: '12px', color: '#94A3B8' }}>
                Net: ₹1,61,970 &bull; GST: ₹22,680
              </div>
              {/* Mini Sparkline Curve */}
              <div style={{ height: '36px', width: '100%' }}>
                <svg viewBox="0 0 200 40" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
                  <defs>
                    <linearGradient id="revenueGlow" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,32 Q30,35 60,25 T120,28 T160,12 T200,6 L200,40 L0,40 Z"
                    fill="url(#revenueGlow)"
                  />
                  <path
                    d="M0,32 Q30,35 60,25 T120,28 T160,12 T200,6"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Card 2: Average Order Value */}
          <div className="col-12 col-sm-6 col-xl-3">
            <div
              className="p-3.5 rounded-4 h-100 position-relative overflow-hidden"
              style={{
                backgroundColor: '#0D1424',
                border: '1px solid #1E293B',
              }}
            >
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8', letterSpacing: '0.5px' }}>
                  Average Order Value (AOV)
                </span>
                <span
                  className="badge rounded-pill px-2 py-0.5 fw-bold"
                  style={{
                    backgroundColor: 'rgba(16, 185, 129, 0.15)',
                    color: '#10B981',
                    fontSize: '11px',
                  }}
                >
                  ↑ +6.2%
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '30px', letterSpacing: '-0.5px' }}>
                  ₹1,300
                </span>
                <span style={{ fontSize: '11px', color: '#64748B' }}>Bistro Benchmark</span>
              </div>
              <div className="mb-2" style={{ fontSize: '12px', color: '#94A3B8' }}>
                Dine-In: ₹1,850 &bull; Kiosk/Take: ₹840
              </div>
              {/* Target Achievement Gauge */}
              <div className="mt-2">
                <div className="d-flex justify-content-between align-items-center mb-1" style={{ fontSize: '11px' }}>
                  <span style={{ color: '#64748B' }}>Target: ₹1,200</span>
                  <span style={{ color: '#10B981', fontWeight: 600 }}>108.3% achievement</span>
                </div>
                <div className="w-100 rounded-pill overflow-hidden" style={{ height: '6px', backgroundColor: '#1E293B' }}>
                  <div
                    className="h-100 rounded-pill"
                    style={{
                      width: '100%',
                      background: 'linear-gradient(90deg, #10B981 0%, #34D399 100%)',
                      boxShadow: '0 0 8px rgba(16, 185, 129, 0.5)',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: KOT Velocity & Turns */}
          <div className="col-12 col-sm-6 col-xl-3">
            <div
              className="p-3.5 rounded-4 h-100 position-relative overflow-hidden"
              style={{
                backgroundColor: '#0D1424',
                border: '1px solid #1E293B',
              }}
            >
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8', letterSpacing: '0.5px' }}>
                  KOT Velocity &amp; Turns
                </span>
                <span
                  className="badge rounded-pill px-2 py-0.5 fw-bold"
                  style={{
                    backgroundColor: 'rgba(6, 182, 212, 0.15)',
                    color: '#06B6D4',
                    fontSize: '11px',
                  }}
                >
                  ⏱ -2.1m prep
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '30px', letterSpacing: '-0.5px' }}>
                  18.4 <span style={{ fontSize: '16px', fontWeight: 500, color: '#94A3B8' }}>min</span>
                </span>
                <span style={{ fontSize: '12px', color: '#06B6D4', fontWeight: 600 }}>Table Turn: 4.2x</span>
              </div>
              <div className="mb-2" style={{ fontSize: '12px', color: '#94A3B8' }}>
                Peak Rush Dispatch: 21.8m (1:15 PM)
              </div>
              {/* Velocity Bar */}
              <div className="w-100 rounded-pill overflow-hidden d-flex mt-3" style={{ height: '6px', backgroundColor: '#1E293B' }}>
                <div style={{ width: '75%', backgroundColor: '#06B6D4' }} />
                <div style={{ width: '25%', backgroundColor: '#F59E0B' }} />
              </div>
            </div>
          </div>

          {/* Card 4: Voids, Comps & Re-cooks */}
          <div className="col-12 col-sm-6 col-xl-3">
            <div
              className="p-3.5 rounded-4 h-100 position-relative overflow-hidden"
              style={{
                backgroundColor: '#0D1424',
                border: '1px solid #1E293B',
              }}
            >
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8', letterSpacing: '0.5px' }}>
                  Voids, Comps &amp; Re-Cooks
                </span>
                <span
                  className="badge rounded-pill px-2 py-0.5 fw-bold"
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                    color: '#EF4444',
                    fontSize: '11px',
                  }}
                >
                  2.23% Gross
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '30px', letterSpacing: '-0.5px' }}>
                  ₹4,120
                </span>
                <span style={{ fontSize: '12px', color: '#64748B' }}>Total Comp</span>
              </div>
              <div className="mb-2" style={{ fontSize: '12px', color: '#94A3B8' }}>
                3 Manager Overrides &bull; 0 Unauth
              </div>
              <div className="mt-2 d-flex align-items-center justify-content-between" style={{ fontSize: '11px', color: '#64748B' }}>
                <span>Threshold allowance: &lt;3.5%</span>
                <span style={{ color: '#10B981', fontWeight: 600 }}>Low Leakage</span>
              </div>
            </div>
          </div>
        </div>

        {/* Hourly Revenue Curve & Rush Forecasting (Main Chart Card) */}
        <div
          className="p-4 rounded-4 mb-4 position-relative overflow-hidden"
          style={{
            backgroundColor: '#0D1424',
            border: '1px solid #1E293B',
          }}
        >
          {/* Header of Chart Card */}
          <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3 mb-4">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <span
                  className="d-inline-block rounded-circle"
                  style={{ width: '8px', height: '8px', backgroundColor: '#6366F1' }}
                />
                <h2 className="fw-bold text-white mb-0" style={{ fontSize: '18px' }}>
                  Hourly Revenue Curve &amp; Rush Forecasting
                </h2>
              </div>
              <p className="mb-0" style={{ fontSize: '12px', color: '#64748B' }}>
                Operating Windows: 11:00 AM — 11:00 PM (IST). Pacing against historic Wednesday run-rates.
              </p>
            </div>

            {/* Legends & Indicator */}
            <div className="d-flex align-items-center gap-3 flex-wrap">
              <div className="d-flex align-items-center gap-1.5" style={{ fontSize: '11px', color: '#94A3B8' }}>
                <span className="d-inline-block rounded-1" style={{ width: '10px', height: '10px', backgroundColor: '#4F46E5' }} />
                <span>Today Actuals (₹1.84L)</span>
              </div>
              <div className="d-flex align-items-center gap-1.5" style={{ fontSize: '11px', color: '#94A3B8' }}>
                <span className="d-inline-block" style={{ width: '12px', height: '2px', backgroundColor: '#60A5FA', borderStyle: 'dashed' }} />
                <span>7-Day Rolling Avg</span>
              </div>
              <div className="d-flex align-items-center gap-1.5" style={{ fontSize: '11px', color: '#94A3B8' }}>
                <span className="d-inline-block rounded-circle" style={{ width: '8px', height: '8px', backgroundColor: '#F59E0B' }} />
                <span>Dinner Projection</span>
              </div>
              <div
                className="badge rounded-pill px-2.5 py-1 fw-semibold d-flex align-items-center gap-1"
                style={{ backgroundColor: '#131B2E', border: '1px solid #23314E', color: '#E2E8F0', fontSize: '11px' }}
              >
                <span>⚡ Peak: 1:00 PM (₹38,400)</span>
              </div>
              <span style={{ fontSize: '11px', color: '#64748B' }}>
                Register Capacity: 32 tix/hr
              </span>
            </div>
          </div>

          {/* Bar Chart Grid Display matching Image 3 */}
          <div className="position-relative pt-4 pb-2" style={{ minHeight: '260px' }}>
            {/* Horizontal Grid lines */}
            <div className="position-absolute w-100" style={{ top: '30px', borderTop: '1px dashed #1E293B' }}>
              <span className="position-absolute" style={{ right: 0, top: '-18px', fontSize: '10px', color: '#64748B' }}>
                ₹40,000 / hr (Threshold Capacity)
              </span>
            </div>
            <div className="position-absolute w-100" style={{ top: '130px', borderTop: '1px dashed #1E293B' }}>
              <span className="position-absolute" style={{ right: 0, top: '-18px', fontSize: '10px', color: '#64748B' }}>
                ₹20,000 / hr
              </span>
            </div>
            <div className="position-absolute w-100" style={{ bottom: '38px', borderTop: '1px solid #243048' }}>
              <span className="position-absolute" style={{ right: 0, bottom: '4px', fontSize: '10px', color: '#64748B' }}>
                0
              </span>
            </div>

            {/* SVG Connecting Rolling Avg Line across hours */}
            <svg
              className="position-absolute w-100 h-100 pointer-events-none"
              style={{ top: 0, left: 0, zIndex: 3, pointerEvents: 'none' }}
              viewBox="0 0 1000 240"
              preserveAspectRatio="none"
            >
              <path
                d="M40,180 Q120,130 200,60 T360,140 T520,185 T680,120 T840,50 T960,150"
                fill="none"
                stroke="#60A5FA"
                strokeWidth="2"
                strokeDasharray="4 4"
                opacity="0.8"
              />
            </svg>

            {/* Columns Container */}
            <div className="d-flex align-items-end justify-content-between h-100 px-2" style={{ height: '200px', zIndex: 4, position: 'relative' }}>
              {HOURLY_DATA.map((col, idx) => {
                const heightVal = col.actual ? (col.actual / 44000) * 160 : ((col.projected || 0) / 44000) * 160;

                return (
                  <div key={idx} className="d-flex flex-column align-items-center flex-grow-1 position-relative" style={{ minWidth: '40px' }}>
                    {/* Tooltip on peak bar */}
                    {col.isPeak && (
                      <div
                        className="position-absolute text-nowrap rounded-2 px-2 py-0.5 fw-bold text-dark shadow-sm"
                        style={{
                          top: `${160 - heightVal - 28}px`,
                          backgroundColor: '#F59E0B',
                          fontSize: '10.5px',
                          zIndex: 10,
                        }}
                      >
                        ₹38,400 (28 tix)
                      </div>
                    )}

                    {/* Bar element */}
                    <div
                      className="w-100 rounded-top transition-all"
                      style={{
                        maxWidth: '42px',
                        height: `${Math.max(heightVal, 12)}px`,
                        backgroundColor: col.isNow
                          ? '#10B981'
                          : col.isProjected
                          ? '#1E293B'
                          : '#4F46E5',
                        border: col.isProjected ? '1px dashed #334155' : 'none',
                        boxShadow: col.isNow ? '0 0 16px rgba(16, 185, 129, 0.45)' : 'none',
                        opacity: col.isProjected ? 0.65 : 1,
                      }}
                    />

                    {/* Label underneath */}
                    <div className="text-center mt-2" style={{ fontSize: '11px', whiteSpace: 'nowrap' }}>
                      <span
                        className="d-block"
                        style={{
                          fontWeight: col.isNow || col.isPeak ? 700 : 500,
                          color: col.isNow ? '#10B981' : col.isPeak ? '#F59E0B' : '#94A3B8',
                        }}
                      >
                        {col.time}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Forecast Footer Banner matching Image 3 */}
          <div
            className="p-3 rounded-3 mt-3 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2"
            style={{
              backgroundColor: '#080E1C',
              border: '1px solid #1E293B',
            }}
          >
            <div className="d-flex align-items-center gap-2">
              <span className="p-1 rounded-circle bg-emerald-500 bg-opacity-20 text-emerald-400">
                <BiCheck size={18} style={{ color: '#10B981' }} />
              </span>
              <span style={{ fontSize: '12.5px', color: '#E2E8F0' }}>
                <strong>Evening rush forecast:</strong> Expected <strong>₹1,45,000</strong> between 7:30 PM &amp; 10:30 PM across 28 floor tables.
              </span>
            </div>
            <div className="badge px-2.5 py-1 rounded font-monospace" style={{ backgroundColor: '#131B2E', color: '#94A3B8', fontSize: '11px' }}>
              HIST_RUN_RATIO: 1.14x WED
            </div>
          </div>
        </div>

        {/* Bottom 2 Columns: Order Channel Yield & Tender Settlement Matrix */}
        <div className="row g-4">
          {/* Left Column: Order Channel Yield */}
          <div className="col-12 col-lg-6">
            <div
              className="p-4 rounded-4 h-100"
              style={{
                backgroundColor: '#0D1424',
                border: '1px solid #1E293B',
              }}
            >
              <div className="d-flex align-items-center justify-content-between mb-1">
                <div className="d-flex align-items-center gap-2">
                  <span className="p-1 rounded bg-indigo-500 bg-opacity-20 text-indigo-400">
                    <BiDish size={18} style={{ color: '#6366F1' }} />
                  </span>
                  <h3 className="fw-bold text-white mb-0" style={{ fontSize: '16px' }}>
                    Order Channel Yield
                  </h3>
                </div>
                <span className="badge rounded-pill px-2.5 py-1 fw-semibold" style={{ backgroundColor: '#1E293B', color: '#94A3B8', fontSize: '11px' }}>
                  3 Core Streams
                </span>
              </div>
              <p className="mb-4" style={{ fontSize: '12px', color: '#64748B' }}>
                Direct table covers vs fast-casual takeaway counters and 3rd-party aggregator webhooks.
              </p>

              {/* Stream 1: Dine-In Main Floor */}
              <div className="p-3 rounded-3 mb-3" style={{ backgroundColor: '#090F1E', border: '1px solid #182236' }}>
                <div className="d-flex align-items-center justify-content-between mb-1.5">
                  <div className="d-flex align-items-center gap-2">
                    <MdTableRestaurant size={18} style={{ color: '#10B981' }} />
                    <span className="fw-semibold text-white" style={{ fontSize: '13.5px' }}>
                      Dine-In Main Floor
                    </span>
                  </div>
                  <span className="fw-bold text-white" style={{ fontSize: '16px' }}>
                    ₹98,400
                  </span>
                </div>
                {/* Progress bar */}
                <div className="w-100 rounded-pill overflow-hidden mb-2" style={{ height: '6px', backgroundColor: '#1E293B' }}>
                  <div className="h-100 rounded-pill" style={{ width: '53.3%', backgroundColor: '#10B981' }} />
                </div>
                <div className="d-flex justify-content-between align-items-center" style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                  <span style={{ color: '#10B981', fontWeight: 600 }}>53.3% Total Revenue</span>
                  <span>58 Orders &bull; ₹1,850 Avg</span>
                </div>
              </div>

              {/* Stream 2: Takeaway & Self-Kiosks */}
              <div className="p-3 rounded-3 mb-3" style={{ backgroundColor: '#090F1E', border: '1px solid #182236' }}>
                <div className="d-flex align-items-center justify-content-between mb-1.5">
                  <div className="d-flex align-items-center gap-2">
                    <BiShoppingBag size={18} style={{ color: '#6366F1' }} />
                    <span className="fw-semibold text-white" style={{ fontSize: '13.5px' }}>
                      Takeaway &amp; Self-Kiosks
                    </span>
                  </div>
                  <span className="fw-bold text-white" style={{ fontSize: '16px' }}>
                    ₹52,150
                  </span>
                </div>
                {/* Progress bar */}
                <div className="w-100 rounded-pill overflow-hidden mb-2" style={{ height: '6px', backgroundColor: '#1E293B' }}>
                  <div className="h-100 rounded-pill" style={{ width: '28.2%', backgroundColor: '#6366F1' }} />
                </div>
                <div className="d-flex justify-content-between align-items-center" style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                  <span style={{ color: '#818CF8', fontWeight: 600 }}>28.2% Total Revenue</span>
                  <span>54 Orders &bull; ₹840 Avg</span>
                </div>
              </div>

              {/* Stream 3: Cloud Delivery Fleet */}
              <div className="p-3 rounded-3" style={{ backgroundColor: '#090F1E', border: '1px solid #182236' }}>
                <div className="d-flex align-items-center justify-content-between mb-1.5">
                  <div className="d-flex align-items-center gap-2">
                    <BiCycling size={18} style={{ color: '#F59E0B' }} />
                    <span className="fw-semibold text-white" style={{ fontSize: '13.5px' }}>
                      Cloud Delivery Fleet (Swiggy / Zomato)
                    </span>
                  </div>
                  <span className="fw-bold text-white" style={{ fontSize: '16px' }}>
                    ₹34,100
                  </span>
                </div>
                {/* Progress bar */}
                <div className="w-100 rounded-pill overflow-hidden mb-2" style={{ height: '6px', backgroundColor: '#1E293B' }}>
                  <div className="h-100 rounded-pill" style={{ width: '18.5%', backgroundColor: '#F59E0B' }} />
                </div>
                <div className="d-flex justify-content-between align-items-center" style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                  <span style={{ color: '#FBBF24', fontWeight: 600 }}>18.5% Total Revenue</span>
                  <span>30 Orders &bull; ₹1,136 Avg</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Tender Settlement & Float Matrix */}
          <div className="col-12 col-lg-6">
            <div
              className="p-4 rounded-4 h-100"
              style={{
                backgroundColor: '#0D1424',
                border: '1px solid #1E293B',
              }}
            >
              <div className="d-flex align-items-center justify-content-between mb-1">
                <div className="d-flex align-items-center gap-2">
                  <span className="p-1 rounded bg-emerald-500 bg-opacity-20 text-emerald-400">
                    <BiCreditCard size={18} style={{ color: '#10B981' }} />
                  </span>
                  <h3 className="fw-bold text-white mb-0" style={{ fontSize: '16px' }}>
                    Tender Settlement &amp; Float Matrix
                  </h3>
                </div>
                <span
                  className="badge rounded-pill px-2.5 py-1 fw-bold"
                  style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981', fontSize: '11px' }}
                >
                  100% BALANCED
                </span>
              </div>
              <p className="mb-4" style={{ fontSize: '12px', color: '#64748B' }}>
                Multi-terminal settlement audit against physical cash in drawer and gateway webhooks.
              </p>

              {/* Tender 1: UPI / Dynamic QR */}
              <div className="p-3 rounded-3 mb-3 d-flex align-items-center justify-content-between" style={{ backgroundColor: '#090F1E', border: '1px solid #182236' }}>
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="d-flex align-items-center justify-content-center rounded-3"
                    style={{ width: '40px', height: '40px', backgroundColor: '#131B2E', color: '#10B981' }}
                  >
                    <BiQrScan size={22} />
                  </div>
                  <div>
                    <div className="fw-bold text-white" style={{ fontSize: '14px' }}>
                      UPI / Dynamic QR
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                      GPay &bull; PhonePe &bull; Paytm Soundbox
                    </div>
                  </div>
                </div>
                <div className="text-end">
                  <div className="fw-bold text-white" style={{ fontSize: '16px' }}>
                    ₹1,08,200
                  </div>
                  <div className="badge rounded-pill px-2 py-0.5 fw-semibold" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981', fontSize: '10.5px' }}>
                    Auto-Settled (58.6%)
                  </div>
                </div>
              </div>

              {/* Tender 2: Credit / Debit EDC */}
              <div className="p-3 rounded-3 mb-3 d-flex align-items-center justify-content-between" style={{ backgroundColor: '#090F1E', border: '1px solid #182236' }}>
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="d-flex align-items-center justify-content-center rounded-3"
                    style={{ width: '40px', height: '40px', backgroundColor: '#131B2E', color: '#06B6D4' }}
                  >
                    <BiCreditCard size={22} />
                  </div>
                  <div>
                    <div className="fw-bold text-white" style={{ fontSize: '14px' }}>
                      Credit / Debit EDC
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                      Pine Labs Terminal #1 &amp; #2
                    </div>
                  </div>
                </div>
                <div className="text-end">
                  <div className="fw-bold text-white" style={{ fontSize: '16px' }}>
                    ₹54,300
                  </div>
                  <div className="badge rounded-pill px-2 py-0.5 fw-semibold" style={{ backgroundColor: 'rgba(6, 182, 212, 0.15)', color: '#06B6D4', fontSize: '10.5px' }}>
                    Batch Settled (29.4%)
                  </div>
                </div>
              </div>

              {/* Tender 3: Physical Cash in Drawer */}
              <div className="p-3 rounded-3 mb-3 d-flex align-items-center justify-content-between" style={{ backgroundColor: '#090F1E', border: '1px solid #182236' }}>
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="d-flex align-items-center justify-content-center rounded-3"
                    style={{ width: '40px', height: '40px', backgroundColor: '#131B2E', color: '#F59E0B' }}
                  >
                    <BiMoney size={22} />
                  </div>
                  <div>
                    <div className="fw-bold text-white" style={{ fontSize: '14px' }}>
                      Physical Cash in Drawer
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                      Opening float ₹5,000 + ₹13,400
                    </div>
                  </div>
                </div>
                <div className="text-end">
                  <div className="fw-bold text-white" style={{ fontSize: '16px' }}>
                    ₹18,400
                  </div>
                  <div className="badge rounded-pill px-2 py-0.5 fw-semibold" style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B', fontSize: '10.5px' }}>
                    Float Verified (10.0%)
                  </div>
                </div>
              </div>

              {/* Tender 4: Amber Club & Gift Cards */}
              <div className="p-3 rounded-3 d-flex align-items-center justify-content-between" style={{ backgroundColor: '#090F1E', border: '1px solid #182236' }}>
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="d-flex align-items-center justify-content-center rounded-3"
                    style={{ width: '40px', height: '40px', backgroundColor: '#131B2E', color: '#A855F7' }}
                  >
                    <BiGift size={22} />
                  </div>
                  <div>
                    <div className="fw-bold text-white" style={{ fontSize: '14px' }}>
                      Amber Club &amp; Gift Cards
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                      Redeemed store credits
                    </div>
                  </div>
                </div>
                <div className="text-end">
                  <div className="fw-bold text-white" style={{ fontSize: '16px' }}>
                    ₹3,750
                  </div>
                  <div className="badge rounded-pill px-2 py-0.5 fw-semibold" style={{ backgroundColor: 'rgba(168, 85, 247, 0.15)', color: '#C084FC', fontSize: '10.5px' }}>
                    Validated (2.0%)
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info note */}
        <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top border-secondary border-opacity-25" style={{ fontSize: '11px', color: '#64748B' }}>
          <div>
            &bull; Encrypted audit stream &bull; ISO-27001 Certified &bull; Automatic Zomato/Swiggy webhook sync
          </div>
          <div>
            &copy; The Amber Oak Bistro &bull; FoodPilot Next-Gen Enterprise POS
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

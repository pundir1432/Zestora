'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSocket } from '@/context/SocketContext';
import { backendService } from '@/lib/backendService';
import {
  BiVolumeFull,
  BiDish,
  BiCheckCircle,
  BiTimeFive,
  BiCycling,
  BiCoffee,
  BiShoppingBag,
  BiQrScan,
  BiFullscreen,
  BiExitFullscreen,
  BiArrowBack,
  BiBell,
} from 'react-icons/bi';

// Mock Queue Orders matching Image 1
interface ReadyOrder {
  token: string;
  type: string;
  counter: string;
  badge: string;
  badgeType: 'active' | 'ready' | 'online' | 'cafe';
  iconType: 'speaker' | 'check' | 'bike' | 'cup' | 'bag';
}

interface PreparingKOT {
  kotId: string;
  token: string;
  estMinutes: number;
  isExpress?: boolean;
}

const INITIAL_READY_ORDERS: ReadyOrder[] = [
  { token: '#K-042', type: 'Takeaway', counter: 'Counter 1', badge: 'ACTIVE CALL', badgeType: 'active', iconType: 'speaker' },
  { token: '#K-039', type: 'Takeaway', counter: 'Counter 1', badge: 'READY 1M AGO', badgeType: 'ready', iconType: 'check' },
  { token: '#T-108', type: 'Rider Bag #44 (Zomato)', counter: 'Rider Dock', badge: 'ONLINE PARTNER', badgeType: 'online', iconType: 'bike' },
  { token: '#K-038', type: 'Beverages / Cafe', counter: 'Counter 2', badge: 'READY 3M AGO', badgeType: 'cafe', iconType: 'cup' },
  { token: '#K-035', type: 'Takeaway', counter: 'Counter 1', badge: 'READY 4M AGO', badgeType: 'ready', iconType: 'bag' },
  { token: '#K-031', type: 'Takeaway', counter: 'Counter 1', badge: 'READY 5M AGO', badgeType: 'ready', iconType: 'check' },
];

const INITIAL_PREP_ORDERS: PreparingKOT[] = [
  { kotId: 'KOT-88', token: '#K-043', estMinutes: 3 },
  { kotId: 'KOT-89', token: '#K-044', estMinutes: 5 },
  { kotId: 'KOT-90', token: '#K-045', estMinutes: 7 },
  { kotId: 'Express', token: '#T-112', estMinutes: 8, isExpress: true },
  { kotId: 'KOT-92', token: '#K-046', estMinutes: 10 },
  { kotId: 'KOT-93', token: '#K-047', estMinutes: 12 },
  { kotId: 'KOT-94', token: '#K-048', estMinutes: 14 },
  { kotId: 'KOT-95', token: '#K-049', estMinutes: 15 },
];

export default function QueueBoardTVPage() {
  const { ringingAlarms, eventTick, isConnected } = useSocket();
  const [readyOrdersList, setReadyOrdersList] = useState<ReadyOrder[]>(INITIAL_READY_ORDERS);
  const [prepOrdersList, setPrepOrdersList] = useState<PreparingKOT[]>(INITIAL_PREP_ORDERS);
  const [currentTime, setCurrentTime] = useState<string>('18:42:05');
  const [activeTab, setActiveTab] = useState<'queue' | 'pickup' | 'health'>('queue');
  const [activeCallingToken, setActiveCallingToken] = useState<string>('#K-042');
  const [callingCounter, setCallingCounter] = useState<string>('Counter #1 (Takeaway & Express Pickup)');
  const [isChiming, setIsChiming] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showOrderTrackerModal, setShowOrderTrackerModal] = useState<boolean>(false);

  const loadQueue = useCallback(async () => {
    try {
      const data = await backendService.getKitchenQueue();
      const list: any[] = Array.isArray(data) ? data : data?.orders || [];
      if (list.length > 0) {
        const readyMapped: ReadyOrder[] = list
          .filter((o) => (o.status || '').toLowerCase() === 'ready')
          .map((o, idx) => ({
            token: `#${o.kotNumber || o.orderNumber || 'RDY'}`,
            type: o.tableNumber ? `Table ${o.tableNumber}` : o.orderType || 'Takeaway',
            counter: o.tableNumber ? `Table ${o.tableNumber}` : 'Counter 1',
            badge: idx === 0 ? 'ACTIVE CALL' : 'READY',
            badgeType: idx === 0 ? 'active' : 'ready',
            iconType: idx === 0 ? 'speaker' : 'check',
          }));
        const prepMapped: PreparingKOT[] = list
          .filter((o) => ['new', 'accepted', 'preparing', 'cooking'].includes((o.status || '').toLowerCase()))
          .map((o) => ({
            kotId: o.kotNumber || 'KOT',
            token: `#${o.orderNumber || o.kotNumber || 'KOT'}`,
            estMinutes: o.timer?.remainingSeconds ? Math.max(1, Math.ceil(o.timer.remainingSeconds / 60)) : o.prepTimeMinutes || 10,
          }));
        if (readyMapped.length > 0) {
          setReadyOrdersList(readyMapped);
          setActiveCallingToken(readyMapped[0].token);
        }
        if (prepMapped.length > 0) {
          setPrepOrdersList(prepMapped);
        }
      }
    } catch {
      // keep sample orders when offline
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue, eventTick]);

  useEffect(() => {
    if (ringingAlarms.length > 0) {
      const top = ringingAlarms[0];
      setActiveCallingToken(`#${top.kotNumber || top.orderNumber || 'READY'}`);
      setCallingCounter(top.tableNumber ? `Table ${top.tableNumber} • Ready for Serve` : 'Counter #1 (Express Pickup)');
      setIsChiming(true);
    }
  }, [ringingAlarms]);

  // Live ticking clock
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toTimeString().split(' ')[0]);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const triggerDingDongChime = (token: string, counterName: string) => {
    setActiveCallingToken(token);
    setCallingCounter(counterName);
    setIsChiming(true);

    // Audio chime simulation via Web Audio API
    try {
      if (typeof window !== 'undefined' && (window.AudioContext || (window as any).webkitAudioContext)) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(660, ctx.currentTime); // High Ding
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);

        osc1.connect(gain);
        gain.connect(ctx.destination);
        osc1.start();
        osc1.stop(ctx.currentTime + 0.8);

        // Dong
        setTimeout(() => {
          const oscDong = ctx.createOscillator();
          const gainDong = ctx.createGain();
          oscDong.type = 'sine';
          oscDong.frequency.setValueAtTime(440, ctx.currentTime); // Low Dong
          gainDong.gain.setValueAtTime(0.3, ctx.currentTime);
          gainDong.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.2);
          oscDong.connect(gainDong);
          gainDong.connect(ctx.destination);
          oscDong.start();
          oscDong.stop(ctx.currentTime + 1.2);
        }, 400);
      }
    } catch (e) {
      // Audio fallback
    }

    setTimeout(() => {
      setIsChiming(false);
    }, 4000);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  return (
    <div
      className="min-vh-100 d-flex flex-column text-white position-relative overflow-hidden font-sans select-none"
      style={{
        backgroundColor: '#070D18',
        color: '#E2E8F0',
        fontFamily: 'var(--font-family-sans)',
      }}
    >
      {/* 1. TOP BROADCAST HEADER (Figma Exact Match) */}
      <header
        className="px-4 py-3 d-flex align-items-center justify-content-between border-bottom"
        style={{
          backgroundColor: '#0D1424',
          borderColor: 'rgba(255, 255, 255, 0.08)',
        }}
      >
        {/* Left: Brand & Navigation Tabs */}
        <div className="d-flex align-items-center gap-4">
          <div className="d-flex align-items-center gap-2">
            <span style={{ color: '#F59E0B' }}>
              <BiDish size={26} />
            </span>
            <span className="fw-bolder fs-5 text-white tracking-wider" style={{ letterSpacing: '0.04em' }}>
              THE AMBER OAK BISTRO
            </span>
          </div>

          <div className="d-none d-md-flex align-items-center gap-2 bg-black bg-opacity-30 p-1 rounded-pill border border-secondary border-opacity-25">
            <button
              type="button"
              onClick={() => setActiveTab('queue')}
              className="btn btn-sm px-3 py-1 rounded-pill fw-semibold transition-all"
              style={{
                backgroundColor: activeTab === 'queue' ? '#4F46E5' : 'transparent',
                color: '#ffffff',
                fontSize: '12.5px',
              }}
            >
              Queue Board
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pickup')}
              className="btn btn-sm px-3 py-1 rounded-pill fw-semibold transition-all"
              style={{
                backgroundColor: activeTab === 'pickup' ? '#4F46E5' : 'transparent',
                color: '#ffffff',
                fontSize: '12.5px',
              }}
            >
              Order Pickup
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('health')}
              className="btn btn-sm px-3 py-1 rounded-pill fw-semibold transition-all"
              style={{
                backgroundColor: activeTab === 'health' ? '#4F46E5' : 'transparent',
                color: '#ffffff',
                fontSize: '12.5px',
              }}
            >
              Station Health
            </button>
          </div>
        </div>

        {/* Right: Chime Active, Live Clock, Fullscreen & Back */}
        <div className="d-flex align-items-center gap-3">
          <button
            type="button"
            onClick={() => triggerDingDongChime(activeCallingToken, callingCounter)}
            className="btn btn-sm px-3 py-1 rounded-pill d-flex align-items-center gap-2 fw-semibold"
            style={{
              backgroundColor: isChiming ? '#065F46' : 'rgba(16, 185, 129, 0.12)',
              border: '1px solid #10B981',
              color: '#34D399',
              fontSize: '12px',
            }}
            title="Click to play chime sound"
          >
            <BiVolumeFull size={16} />
            <span>{isChiming ? 'CHIMING NOW...' : 'CHIME ACTIVE'}</span>
          </button>

          <div className="d-flex align-items-center gap-1 text-white-50 px-2 py-1 rounded bg-black bg-opacity-30 border border-secondary border-opacity-25" style={{ fontSize: '13px' }}>
            <BiTimeFive size={15} />
            <span className="font-monospace fw-bold text-white">{currentTime}</span>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="btn btn-sm btn-outline-secondary text-white p-1 rounded border-secondary border-opacity-25"
            title="Toggle Fullscreen TV Mode"
          >
            {isFullscreen ? <BiExitFullscreen size={18} /> : <BiFullscreen size={18} />}
          </button>

          <Link
            href="/owner/dashboard"
            className="btn btn-sm btn-outline-secondary text-white-50 p-1 rounded border-0"
            title="Back to Back-Office"
          >
            <BiArrowBack size={18} />
          </Link>
        </div>
      </header>

      {/* 2. SUBHEADER TELEMETRY BAR */}
      <div
        className="px-4 py-2 d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom"
        style={{
          backgroundColor: '#090E1A',
          borderColor: 'rgba(255, 255, 255, 0.05)',
          fontSize: '12px',
        }}
      >
        <div className="d-flex align-items-center gap-4 flex-wrap text-white-50">
          <span className="d-flex align-items-center gap-2 text-success fw-semibold">
            <span className="d-inline-block rounded-circle bg-success" style={{ width: '8px', height: '8px', boxShadow: '0 0 8px #10B981' }} />
            LIVE QUEUE SYNC ACTIVE
          </span>
          <span>
            <BiVolumeFull className="me-1 text-white-50" /> Audio Chime: Enabled
          </span>
          <span>
            👥 Dual Counter Expeditor: C-01 &amp; C-02
          </span>
        </div>

        <div className="d-flex align-items-center gap-3 text-white-50">
          <span>📅 18 Nov 2026 12:42 PM</span>
          <span className="px-2 py-0 rounded border border-secondary border-opacity-25 font-monospace text-white" style={{ fontSize: '11px' }}>
            STATION #TV-01
          </span>
        </div>
      </div>

      {/* 3. MAIN CALLOUT HERO BANNER (Figma Exact Match) */}
      <div className="p-3 px-4">
        <div
          className="p-4 rounded-4 position-relative overflow-hidden shadow-2xl transition-all"
          style={{
            backgroundColor: '#0B1728',
            border: isChiming ? '2px solid #10B981' : '1px solid rgba(16, 185, 129, 0.35)',
            boxShadow: isChiming ? '0 0 30px rgba(16, 185, 129, 0.3)' : '0 10px 25px rgba(0,0,0,0.4)',
          }}
        >
          <div className="row align-items-center g-3">
            {/* Left: Calling Info */}
            <div className="col-12 col-md-8">
              <div className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill mb-2 bg-emerald-950 border border-success border-opacity-30" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)' }}>
                <span className="d-inline-block rounded-circle bg-success" style={{ width: '8px', height: '8px', boxShadow: '0 0 8px #10B981' }} />
                <span className="small fw-bold text-success" style={{ fontSize: '11.5px' }}>
                  NOW CALLING &bull; टोकन तैयार है &bull; 🔊 DING-DONG CHIME PLAYED 15S AGO
                </span>
              </div>

              <div
                className="fw-black mb-1 tracking-tight"
                style={{
                  fontSize: 'clamp(36px, 5vw, 54px)',
                  color: '#34D399',
                  fontWeight: 900,
                  letterSpacing: '-0.02em',
                  textShadow: '0 2px 10px rgba(16, 185, 129, 0.35)',
                }}
              >
                TOKEN {activeCallingToken}
              </div>

              <div className="text-white fw-semibold d-flex align-items-center gap-2 fs-6">
                <span>🚶 {callingCounter}</span>
              </div>
            </div>

            {/* Right: Baggage / Expedite Tray Box */}
            <div className="col-12 col-md-4 d-flex justify-content-md-end">
              <div
                className="p-3 px-4 rounded-4 d-flex align-items-center gap-3"
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                }}
              >
                <div
                  className="p-2 rounded-3 text-success d-flex align-items-center justify-content-center"
                  style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)' }}
                >
                  <BiBell size={26} />
                </div>
                <div>
                  <div className="text-white-50 text-uppercase fw-bold" style={{ fontSize: '10px', letterSpacing: '0.08em' }}>
                    BAGGAGE / EXPEDITE
                  </div>
                  <div className="fw-bolder text-white fs-5 lh-1 mt-1">
                    Tray #08 &bull; Packed
                  </div>
                  <div className="text-success small mt-1" style={{ fontSize: '11.5px' }}>
                    Ready for Bagging Handover
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. MAIN TWO-COLUMN SPLIT: READY FOR PICKUP & PREPARING IN KITCHEN */}
      <div className="px-4 flex-grow-1 mb-3">
        <div className="row g-4 h-100">
          {/* Column 1: READY FOR PICKUP */}
          <div className="col-12 col-lg-6">
            <div
              className="p-4 rounded-4 h-100 d-flex flex-column justify-content-between"
              style={{
                backgroundColor: '#0D1424',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div>
                {/* Column Header */}
                <div className="d-flex align-items-center justify-content-between pb-3 mb-3 border-bottom border-secondary border-opacity-25">
                  <div className="d-flex align-items-center gap-2">
                    <span className="d-inline-block rounded-circle bg-success" style={{ width: '10px', height: '10px', boxShadow: '0 0 10px #10B981' }} />
                    <h5 className="fw-bold mb-0 text-white">READY FOR PICKUP</h5>
                    <span className="text-white-50 small ms-2 d-none d-sm-inline" style={{ fontSize: '12px' }}>
                      ले जाने के लिए तैयार &bull; Collect Immediately
                    </span>
                  </div>
                  <span
                    className="badge rounded-pill px-3 py-1"
                    style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#34D399', fontSize: '12px' }}
                  >
                    ✓ {readyOrdersList.length} Orders Ready {isConnected ? '• Live' : ''}
                  </span>
                </div>

                {/* 2x3 Grid of Ready Cards */}
                <div className="row g-3">
                  {readyOrdersList.map((ord, idx) => {
                    const isActive = ord.badgeType === 'active';
                    const isOnline = ord.badgeType === 'online';

                    return (
                      <div key={ord.token + idx} className="col-12 col-sm-6">
                        <div
                          onClick={() => triggerDingDongChime(ord.token, ord.type)}
                          className="p-3 rounded-3 cursor-pointer transition-all position-relative"
                          style={{
                            backgroundColor: isActive
                              ? '#064E3B'
                              : isOnline
                              ? 'rgba(79, 70, 229, 0.15)'
                              : '#131B2E',
                            border: isActive
                              ? '1.5px solid #10B981'
                              : isOnline
                              ? '1px solid #6366F1'
                              : '1px solid rgba(255, 255, 255, 0.08)',
                            boxShadow: isActive ? '0 4px 15px rgba(16, 185, 129, 0.3)' : 'none',
                            cursor: 'pointer',
                          }}
                        >
                          <div className="d-flex align-items-center justify-content-between mb-1">
                            <span
                              className="badge rounded-1 text-uppercase fw-bold"
                              style={{
                                fontSize: '10px',
                                backgroundColor: isActive
                                  ? '#10B981'
                                  : isOnline
                                  ? '#4F46E5'
                                  : 'rgba(255, 255, 255, 0.1)',
                                color: '#ffffff',
                              }}
                            >
                              {ord.badge}
                            </span>

                            <span className="text-white-50">
                              {ord.iconType === 'bike' ? (
                                <BiCycling size={18} className="text-primary-subtle" />
                              ) : ord.iconType === 'cup' ? (
                                <BiCoffee size={18} className="text-info" />
                              ) : ord.iconType === 'speaker' ? (
                                <BiVolumeFull size={18} className="text-success" />
                              ) : ord.iconType === 'bag' ? (
                                <BiShoppingBag size={18} className="text-warning" />
                              ) : (
                                <BiCheckCircle size={18} className="text-success" />
                              )}
                            </span>
                          </div>

                          <div
                            className="fw-black mb-1"
                            style={{
                              fontSize: '28px',
                              letterSpacing: '-0.02em',
                              color: isOnline ? '#818CF8' : isActive ? '#34D399' : '#ffffff',
                            }}
                          >
                            {ord.token}
                          </div>

                          <div className="d-flex align-items-center justify-content-between text-white-50 small" style={{ fontSize: '11.5px' }}>
                            <span className="text-truncate" style={{ maxWidth: '140px' }}>
                              {ord.type}
                            </span>
                            <span className="fw-semibold text-white">{ord.counter}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Reminder */}
              <div className="pt-3 mt-3 border-top border-secondary border-opacity-25 d-flex align-items-center justify-content-between text-white-50 small" style={{ fontSize: '11.5px' }}>
                <span>⚡ Tokens remain listed for 7 minutes after ready confirmation.</span>
                <span className="text-emerald fw-semibold" style={{ color: '#34D399' }}>Counter 1 Dispatch Live</span>
              </div>
            </div>
          </div>

          {/* Column 2: PREPARING IN KITCHEN */}
          <div className="col-12 col-lg-6">
            <div
              className="p-4 rounded-4 h-100 d-flex flex-column justify-content-between"
              style={{
                backgroundColor: '#0D1424',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div>
                {/* Column Header */}
                <div className="d-flex align-items-center justify-content-between pb-3 mb-3 border-bottom border-secondary border-opacity-25">
                  <div className="d-flex align-items-center gap-2">
                    <span className="d-inline-block rounded-circle bg-warning" style={{ width: '10px', height: '10px', boxShadow: '0 0 10px #F59E0B' }} />
                    <h5 className="fw-bold mb-0 text-white">PREPARING IN KITCHEN</h5>
                    <span className="text-white-50 small ms-2 d-none d-sm-inline" style={{ fontSize: '12px' }}>
                      तैयारी जारी है &bull; In Culinary Prep
                    </span>
                  </div>
                  <span
                    className="badge rounded-pill px-3 py-1"
                    style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', fontSize: '12px' }}
                  >
                    👨‍🍳 {prepOrdersList.length} Orders in Prep
                  </span>
                </div>

                {/* 4x2 Grid of Preparing KOT Cards (Figma Match) */}
                <div className="row g-3">
                  {prepOrdersList.map((kot) => (
                    <div key={kot.token} className="col-6 col-sm-3">
                      <div
                        className="p-3 rounded-3 text-center transition-all"
                        style={{
                          backgroundColor: '#131B2E',
                          border: kot.isExpress ? '1.5px solid #38BDF8' : '1px solid rgba(255, 255, 255, 0.08)',
                        }}
                      >
                        <div className="d-flex align-items-center justify-content-between text-white-50 small mb-1" style={{ fontSize: '10px' }}>
                          <span className={kot.isExpress ? 'text-info fw-bold' : ''}>{kot.kotId}</span>
                          <span
                            className="rounded-circle"
                            style={{
                              width: '5px',
                              height: '5px',
                              backgroundColor: kot.isExpress ? '#38BDF8' : '#F59E0B',
                            }}
                          />
                        </div>

                        <div className="fw-bold fs-4 text-white mb-1">
                          {kot.token}
                        </div>

                        <div className="text-white-50" style={{ fontSize: '11px' }}>
                          ⏱ Est. ~{kot.estMinutes} mins
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Peak Kitchen Throughput & Prep Pace Bar */}
              <div className="pt-3 mt-3 border-top border-secondary border-opacity-25">
                <div className="d-flex align-items-center justify-content-between text-white-50 small mb-2" style={{ fontSize: '11.5px' }}>
                  <span>🔥 Peak Kitchen Throughput: Active 4 Chef Stations</span>
                  <span className="text-white fw-semibold">Prep Pace: Normal (Avg 9.2m turnaround)</span>
                </div>

                {/* Color-segmented indicator bar */}
                <div className="d-flex gap-1" style={{ height: '8px' }}>
                  <div className="rounded" style={{ width: '40%', backgroundColor: '#B45309' }} />
                  <div className="rounded" style={{ width: '25%', backgroundColor: '#F59E0B' }} />
                  <div className="rounded" style={{ width: '20%', backgroundColor: '#10B981' }} />
                  <div className="rounded" style={{ width: '15%', backgroundColor: '#065F46' }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. BOTTOM CARDS: PROMOTIONS & KITCHEN HIGHLIGHTS */}
      <div className="px-4 mb-3">
        <div className="row g-3">
          <div className="col-12 col-md-4">
            <div className="p-3 rounded-3 d-flex align-items-center gap-3" style={{ backgroundColor: '#0D1424', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <img
                src="https://images.unsplash.com/photo-1604382355076-af4b0eb60143?auto=format&fit=crop&w=100&h=100&q=80"
                alt="Pizza"
                className="rounded-2 object-fit-cover flex-shrink-0"
                style={{ width: '48px', height: '48px' }}
              />
              <div className="overflow-hidden">
                <span className="text-uppercase fw-bold text-warning d-block" style={{ fontSize: '10px', letterSpacing: '0.06em' }}>
                  KITCHEN FRESH
                </span>
                <span className="fw-bold text-white d-block text-truncate" style={{ fontSize: '13px' }}>
                  Artisan Sourdough Pizzas
                </span>
                <span className="text-white-50 small d-block text-truncate" style={{ fontSize: '11px' }}>
                  Baked fresh per token order
                </span>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="p-3 rounded-3 d-flex align-items-center gap-3" style={{ backgroundColor: '#0D1424', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <img
                src="https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=100&h=100&q=80"
                alt="Cold Brew"
                className="rounded-2 object-fit-cover flex-shrink-0"
                style={{ width: '48px', height: '48px' }}
              />
              <div className="overflow-hidden">
                <span className="text-uppercase fw-bold text-info d-block" style={{ fontSize: '10px', letterSpacing: '0.06em' }}>
                  COUNTER #2 READY
                </span>
                <span className="fw-bold text-white d-block text-truncate" style={{ fontSize: '13px' }}>
                  Nitro Cold Brew &amp; Lattes
                </span>
                <span className="text-white-50 small d-block text-truncate" style={{ fontSize: '11px' }}>
                  Pick up drinks at beverage bar
                </span>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="p-3 rounded-3 d-flex align-items-center gap-3" style={{ backgroundColor: '#0D1424', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <img
                src="https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=100&h=100&q=80"
                alt="Express Takeaway"
                className="rounded-2 object-fit-cover flex-shrink-0"
                style={{ width: '48px', height: '48px' }}
              />
              <div className="overflow-hidden">
                <span className="text-uppercase fw-bold text-success d-block" style={{ fontSize: '10px', letterSpacing: '0.06em' }}>
                  EXPRESS TAKEAWAY
                </span>
                <span className="fw-bold text-white d-block text-truncate" style={{ fontSize: '13px' }}>
                  Eco Thermal Seal Bags
                </span>
                <span className="text-white-50 small d-block text-truncate" style={{ fontSize: '11px' }}>
                  Keeps meals hot for 45 mins
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 6. GUIDANCE MARQUEE & TERMINAL FOOTER */}
      <footer
        className="px-4 py-3 d-flex flex-wrap align-items-center justify-content-between gap-3 border-top"
        style={{
          backgroundColor: '#090E1A',
          borderColor: 'rgba(255, 255, 255, 0.06)',
          fontSize: '12px',
        }}
      >
        <div className="d-flex align-items-center gap-3 flex-wrap">
          <span className="badge bg-primary px-3 py-1 text-uppercase fw-bold" style={{ fontSize: '10.5px' }}>
            GUIDANCE
          </span>
          <span className="text-white fw-semibold">
            🧾 Please have your printed receipt or SMS token ready &bull; कृपया अपना बिल या टोकन नंबर काउंटर पर दिखाएं
          </span>
        </div>

        <div className="d-flex align-items-center gap-3 flex-wrap">
          <Link
            href="/order-tracker"
            className="btn btn-sm btn-outline-info py-1 px-3 rounded-pill d-flex align-items-center gap-1"
            style={{ fontSize: '11.5px' }}
          >
            <BiQrScan size={14} />
            <span>Live WhatsApp Bot &bull; Track on Phone</span>
          </Link>
          <span className="text-success small fw-semibold">
            &bull; KDS Sync: 0.8s latency
          </span>
          <span className="text-white-50 small">
            &copy; The Amber Oak Bistro, High-Visibility Public Terminal.
          </span>
        </div>
      </footer>
    </div>
  );
}

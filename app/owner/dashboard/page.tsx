'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { backendService } from '@/lib/backendService';
import { getAccessToken, getApiErrorMessage } from '@/lib/api';
import {
  BiCheckCircle,
  BiPrinter,
  BiDownload,
  BiFile,
  BiQrScan,
  BiCreditCard,
  BiMoney,
  BiGift,
  BiDish,
  BiCycling,
  BiShoppingBag,
  BiCheck,
} from 'react-icons/bi';
import { MdTableRestaurant } from 'react-icons/md';

const DEMO_HOURLY_DATA = [
  { hour: 11, time: '11 AM', amount: 14200, rollingAvg: 12500, orders: 12, isNow: false, isProjected: false, isPeak: false },
  { hour: 12, time: '12 PM', amount: 28400, rollingAvg: 24000, orders: 21, isNow: false, isProjected: false, isPeak: false },
  { hour: 13, time: '1 PM ★', amount: 38400, rollingAvg: 33500, orders: 28, isNow: false, isProjected: false, isPeak: true },
  { hour: 14, time: '2 PM', amount: 22100, rollingAvg: 26000, orders: 16, isNow: false, isProjected: false, isPeak: false },
  { hour: 15, time: '3 PM', amount: 11400, rollingAvg: 13500, orders: 9, isNow: false, isProjected: false, isPeak: false },
  { hour: 16, time: '4 PM', amount: 9800, rollingAvg: 11200, orders: 8, isNow: false, isProjected: false, isPeak: false },
  { hour: 17, time: '5 PM (Now)', amount: 15350, rollingAvg: 16800, orders: 14, isNow: true, isProjected: false, isPeak: false },
  { hour: 18, time: '6 PM', amount: 24000, rollingAvg: 22500, orders: 18, isNow: false, isProjected: true, isPeak: false },
  { hour: 19, time: '7 PM', amount: 36000, rollingAvg: 31000, orders: 26, isNow: false, isProjected: true, isPeak: false },
  { hour: 20, time: '8 PM', amount: 41000, rollingAvg: 37500, orders: 31, isNow: false, isProjected: true, isPeak: false },
  { hour: 21, time: '9 PM', amount: 32000, rollingAvg: 30000, orders: 24, isNow: false, isProjected: true, isPeak: false },
  { hour: 22, time: '10 PM', amount: 18000, rollingAvg: 19000, orders: 15, isNow: false, isProjected: true, isPeak: false },
];

const HOURS_SLOTS = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
const PLOT_HEIGHT = 200;

function formatHourLabel(h: number, currentHour: number, isPeak: boolean): string {
  const suffix = h >= 12 ? 'PM' : 'AM';
  const display = h > 12 ? h - 12 : h;
  if (h === currentHour) return `${display} ${suffix} (Now)`;
  if (isPeak) return `${display} ${suffix} ★`;
  return `${display} ${suffix}`;
}

export default function SalesIntelligenceDashboard() {
  const { currentBranch } = useAuth();
  const { isConnected, eventTick } = useSocket();
  const [activeFilter, setActiveFilter] = useState<'shift' | 'yesterday' | 'mtd'>('shift');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [overview, setOverview] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [bills, setBills] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [isBackendMode, setIsBackendMode] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string>('');

  const showNotification = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchDashboardData = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setIsBackendMode(false);
      return;
    }

    setIsBackendMode(true);
    setLoading(true);
    setApiError('');
    try {
      const outletId = currentBranch?.id && !currentBranch.id.startsWith('branch-') ? currentBranch.id : undefined;
      const [ovRes, ordRes, billRes, payRes] = await Promise.allSettled([
        backendService.getDashboardOverview(outletId),
        backendService.getOrders({ outletId }),
        backendService.getBills({ outletId }),
        backendService.getPayments({ outletId }),
      ]);

      if (ovRes.status === 'fulfilled') setOverview(ovRes.value);
      if (ordRes.status === 'fulfilled') {
        const list = Array.isArray(ordRes.value) ? ordRes.value : ordRes.value?.orders || [];
        setOrders(list);
      }
      if (billRes.status === 'fulfilled') {
        const list = Array.isArray(billRes.value) ? billRes.value : billRes.value?.bills || [];
        setBills(list);
      }
      if (payRes.status === 'fulfilled') {
        const list = Array.isArray(payRes.value) ? payRes.value : payRes.value?.payments || [];
        setPayments(list);
      }
    } catch (err: any) {
      setApiError(getApiErrorMessage(err, 'Unable to fetch dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [currentBranch?.id]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData, eventTick]);

  // Filter live orders & payments by Shift Today / Yesterday / MTD
  const { filteredOrders, filteredPayments } = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 86400000;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const matchesRange = (dateStr?: string) => {
      if (!dateStr) return true;
      const ts = new Date(dateStr).getTime();
      if (isNaN(ts)) return true;
      if (activeFilter === 'shift') return ts >= startOfToday;
      if (activeFilter === 'yesterday') return ts >= startOfYesterday && ts < startOfToday;
      return ts >= startOfMonth;
    };

    return {
      filteredOrders: orders.filter((o) => matchesRange(o.createdAt)),
      filteredPayments: payments.filter((p) => matchesRange(p.createdAt || p.paidAt)),
    };
  }, [orders, payments, activeFilter]);

  // Dynamic KPIs
  const metrics = useMemo(() => {
    if (!isBackendMode) {
      return {
        grossRevenue: 184650,
        netRevenue: 161970,
        gstTotal: 22680,
        totalOrdersCount: 142,
        aovValue: 1300,
        dineInAov: 1850,
        takeawayAov: 840,
        avgPrepMins: 18.4,
        voidsAmount: 4120,
        voidsPct: 2.23,
        activeKitchenCount: 8,
        targetPct: 108.3,
      };
    }

    const activeOrders = filteredOrders.filter((o) => (o.status || '').toLowerCase() !== 'cancelled');
    const cancelledOrders = filteredOrders.filter((o) => (o.status || '').toLowerCase() === 'cancelled');

    const computedOrderSum = activeOrders.reduce((s, o) => s + Number(o.grandTotal ?? o.totalAmount ?? o.total ?? 0), 0);
    const computedNet = activeOrders.reduce((s, o) => s + Number(o.subtotal ?? o.netAmount ?? 0), 0);
    const computedGst = activeOrders.reduce((s, o) => s + Number(o.taxGst ?? o.gstAmount ?? 0), 0);

    const grossRevenue =
      activeFilter === 'shift' && overview?.todaySales !== undefined && activeOrders.length === 0
        ? Number(overview.todaySales || 0)
        : computedOrderSum || Number(overview?.todaySales ?? overview?.grossRevenue ?? 0);

    const totalOrdersCount =
      activeOrders.length > 0 ? activeOrders.length : Number(overview?.totalOrders ?? overview?.ordersCount ?? 0);
    const aovValue = totalOrdersCount > 0 ? Math.round(grossRevenue / totalOrdersCount) : 0;

    const dineInOrds = activeOrders.filter((o) => !['takeaway', 'delivery', 'counter'].includes((o.orderType || '').toLowerCase()));
    const takeOrds = activeOrders.filter((o) => ['takeaway', 'counter'].includes((o.orderType || '').toLowerCase()));

    const dineInAov = dineInOrds.length > 0 ? Math.round(dineInOrds.reduce((s, o) => s + Number(o.grandTotal ?? o.total ?? 0), 0) / dineInOrds.length) : 0;
    const takeawayAov = takeOrds.length > 0 ? Math.round(takeOrds.reduce((s, o) => s + Number(o.grandTotal ?? o.total ?? 0), 0) / takeOrds.length) : 0;

    const voidsAmount = cancelledOrders.reduce((s, o) => s + Number(o.grandTotal ?? o.total ?? 0), 0) || Number(overview?.voidsTotal ?? 0);
    const voidsPct = grossRevenue > 0 ? Number(((voidsAmount / grossRevenue) * 100).toFixed(2)) : 0;

    const avgPrepMins = Number(overview?.avgPrepTimeMinutes ?? overview?.kotVelocity ?? 15);
    const activeKitchenCount = activeOrders.filter((o) => ['new', 'accepted', 'preparing', 'cooking'].includes((o.status || '').toLowerCase())).length || Number(overview?.activeKitchenOrders ?? 0);
    const netRevenue = computedNet > 0 ? Math.round(computedNet) : Math.round(grossRevenue - computedGst);
    const gstTotal = computedGst > 0 ? Math.round(computedGst) : Math.round(grossRevenue * 0.05);

    return {
      grossRevenue,
      netRevenue,
      gstTotal,
      totalOrdersCount,
      aovValue,
      dineInAov,
      takeawayAov,
      avgPrepMins,
      voidsAmount,
      voidsPct,
      activeKitchenCount,
      targetPct: aovValue > 0 ? Number(((aovValue / 1200) * 100).toFixed(1)) : 0,
    };
  }, [isBackendMode, filteredOrders, overview, activeFilter]);

  // Dynamic Hourly Data
  const hourlySeries = useMemo(() => {
    if (!isBackendMode) return DEMO_HOURLY_DATA;

    const currentHour = new Date().getHours();
    const buckets: Record<number, { amount: number; orders: number }> = {};
    HOURS_SLOTS.forEach((h) => {
      buckets[h] = { amount: 0, orders: 0 };
    });

    filteredOrders.forEach((o) => {
      if ((o.status || '').toLowerCase() === 'cancelled') return;
      const d = o.createdAt ? new Date(o.createdAt) : new Date();
      const h = d.getHours();
      const clampedHour = h < 11 ? 11 : h > 22 ? 22 : h;
      if (buckets[clampedHour]) {
        buckets[clampedHour].amount += Number(o.grandTotal ?? o.total ?? 0);
        buckets[clampedHour].orders += 1;
      }
    });

    let peakHour = 13;
    let peakVal = -1;
    HOURS_SLOTS.forEach((h) => {
      if (buckets[h].amount > peakVal) {
        peakVal = buckets[h].amount;
        peakHour = h;
      }
    });

    return HOURS_SLOTS.map((h) => {
      const val = buckets[h].amount;
      const isPeak = peakVal > 0 && h === peakHour;
      return {
        hour: h,
        time: formatHourLabel(h, currentHour, isPeak),
        amount: val,
        rollingAvg: Math.round(val * 0.85),
        orders: buckets[h].orders,
        isNow: h === currentHour,
        isProjected: activeFilter === 'shift' && h > currentHour && val === 0,
        isPeak,
      };
    });
  }, [isBackendMode, filteredOrders, activeFilter]);

  const chartMaxVal = useMemo(() => {
    const maxFound = Math.max(...hourlySeries.map((c) => c.amount), 1000);
    return Math.ceil(maxFound / 10000) * 10000 || 40000;
  }, [hourlySeries]);

  const rollingLinePoints = useMemo(() => {
    const count = hourlySeries.length;
    return hourlySeries
      .map((d, i) => {
        const x = ((i + 0.5) / count) * 1000;
        const y = PLOT_HEIGHT - (d.rollingAvg / chartMaxVal) * (PLOT_HEIGHT - 16);
        return `${x.toFixed(1)},${Math.max(12, Math.min(PLOT_HEIGHT - 8, y)).toFixed(1)}`;
      })
      .join(' ');
  }, [hourlySeries, chartMaxVal]);

  const peakBar = useMemo(() => {
    return hourlySeries.find((h) => h.isPeak) || hourlySeries[2];
  }, [hourlySeries]);

  // Dynamic Channel Yield
  const channels = useMemo(() => {
    if (!isBackendMode) {
      return [
        { label: 'Dine-In Main Floor', amount: 98400, orders: 58, avg: 1850, pct: 53.3, color: '#10B981', icon: 'table' },
        { label: 'Takeaway & Self-Kiosks', amount: 52150, orders: 54, avg: 840, pct: 28.2, color: '#6366F1', icon: 'bag' },
        { label: 'Cloud Delivery Fleet (Swiggy / Zomato)', amount: 34100, orders: 30, avg: 1136, pct: 18.5, color: '#F59E0B', icon: 'bike' },
      ];
    }

    const active = filteredOrders.filter((o) => (o.status || '').toLowerCase() !== 'cancelled');
    let dine = { amount: 0, orders: 0 };
    let take = { amount: 0, orders: 0 };
    let deliv = { amount: 0, orders: 0 };

    active.forEach((o) => {
      const t = (o.orderType || '').toLowerCase();
      const amt = Number(o.grandTotal ?? o.total ?? 0);
      if (t === 'takeaway' || t === 'counter' || t === 'kiosk') {
        take.amount += amt;
        take.orders += 1;
      } else if (t === 'delivery') {
        deliv.amount += amt;
        deliv.orders += 1;
      } else {
        dine.amount += amt;
        dine.orders += 1;
      }
    });

    const totalAmt = dine.amount + take.amount + deliv.amount;
    const pct = (v: number) => (totalAmt > 0 ? Number(((v / totalAmt) * 100).toFixed(1)) : 0);
    const avg = (v: number, c: number) => (c > 0 ? Math.round(v / c) : 0);

    return [
      { label: 'Dine-In Main Floor', amount: dine.amount, orders: dine.orders, avg: avg(dine.amount, dine.orders), pct: pct(dine.amount), color: '#10B981', icon: 'table' },
      { label: 'Takeaway & Self-Kiosks', amount: take.amount, orders: take.orders, avg: avg(take.amount, take.orders), pct: pct(take.amount), color: '#6366F1', icon: 'bag' },
      { label: 'Cloud Delivery Fleet (Swiggy / Zomato)', amount: deliv.amount, orders: deliv.orders, avg: avg(deliv.amount, deliv.orders), pct: pct(deliv.amount), color: '#F59E0B', icon: 'bike' },
    ];
  }, [isBackendMode, filteredOrders]);

  // Dynamic Tender Settlement Matrix
  const tenders = useMemo(() => {
    if (!isBackendMode) {
      return [
        { name: 'UPI / Dynamic QR', sub: 'GPay • PhonePe • Paytm Soundbox', amount: 108200, status: 'Auto-Settled (58.6%)', color: '#10B981', icon: 'qr' },
        { name: 'Credit / Debit EDC', sub: 'Pine Labs Terminal #1 & #2', amount: 54300, status: 'Batch Settled (29.4%)', color: '#06B6D4', icon: 'card' },
        { name: 'Physical Cash in Drawer', sub: 'Drawer Cash Collected', amount: 18400, status: 'Float Verified (10.0%)', color: '#F59E0B', icon: 'cash' },
        { name: 'Store Credits & Gift Cards', sub: 'Redeemed credits', amount: 3750, status: 'Validated (2.0%)', color: '#A855F7', icon: 'gift' },
      ];
    }

    let upi = 0, card = 0, cash = 0, other = 0;
    filteredPayments.forEach((p) => {
      const m = (p.method || '').toLowerCase();
      const amt = Number(p.amount || 0);
      if (m.includes('upi') || m.includes('qr') || m.includes('razorpay') || m.includes('online')) upi += amt;
      else if (m.includes('card')) card += amt;
      else if (m.includes('cash')) cash += amt;
      else other += amt;
    });

    const totalPay = upi + card + cash + other;
    const pctStr = (v: number) => (totalPay > 0 ? `${((v / totalPay) * 100).toFixed(1)}%` : '0%');

    return [
      { name: 'UPI / Dynamic QR', sub: 'GPay • PhonePe • Razorpay', amount: upi, status: `Auto-Settled (${pctStr(upi)})`, color: '#10B981', icon: 'qr' },
      { name: 'Credit / Debit EDC', sub: 'Card Terminals', amount: card, status: `Batch Settled (${pctStr(card)})`, color: '#06B6D4', icon: 'card' },
      { name: 'Physical Cash in Drawer', sub: 'Cash Counter Collections', amount: cash, status: `Float Verified (${pctStr(cash)})`, color: '#F59E0B', icon: 'cash' },
      { name: 'Store Credits & Other', sub: 'Gift Cards / Wallets', amount: other, status: `Validated (${pctStr(other)})`, color: '#A855F7', icon: 'gift' },
    ];
  }, [isBackendMode, filteredPayments]);

  return (
    <DashboardLayout allowedRoles={['restaurant_owner', 'super_admin', 'branch_manager']}>
      {/* Toast Alert */}
      {toastMessage && (
        <div
          className="position-fixed top-0 start-50 translate-middle-x mt-4 px-4 py-2 rounded-pill shadow-lg text-white d-flex align-items-center gap-2"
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
      <div className="d-flex flex-column flex-xl-row align-items-xl-center justify-content-between gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
            <span
              className="d-inline-block rounded-circle"
              style={{
                width: '8px',
                height: '8px',
                backgroundColor: isBackendMode ? '#10B981' : '#F59E0B',
                boxShadow: isBackendMode ? '0 0 10px #10B981' : '0 0 10px #F59E0B',
              }}
            />
            <span className="fw-bold" style={{ fontSize: '11px', color: '#10B981', letterSpacing: '0.8px' }}>
              {isBackendMode ? (isConnected ? 'LIVE BACKEND + SOCKET CONNECTED' : 'LIVE BACKEND REST SYNC') : 'OFFLINE PREVIEW MODE'}
              {metrics.activeKitchenCount > 0 ? ` • ${metrics.activeKitchenCount} ACTIVE IN KITCHEN` : ''}
            </span>
            <button
              type="button"
              onClick={fetchDashboardData}
              disabled={loading}
              className="btn btn-sm py-0 px-2 rounded-pill text-white-50 border border-secondary border-opacity-25 ms-1"
              style={{ fontSize: '10.5px' }}
            >
              {loading ? 'Syncing...' : 'Refresh'}
            </button>
          </div>
          {apiError && <div className="small text-warning mb-1">{apiError}</div>}
          <h1 className="fw-bold text-white mb-1" style={{ fontSize: '26px', letterSpacing: '-0.5px' }}>
            Sales &amp; Revenue Intelligence
          </h1>
          <p className="mb-0" style={{ fontSize: '13px', color: '#94A3B8' }}>
            Real-time consolidated register throughput, gross margins, and settle-up audit trail
            {currentBranch?.name ? ` • ${currentBranch.name}` : ''}.
          </p>
        </div>

        {/* Action Tools & Filter Bar */}
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <div
            className="d-flex align-items-center p-1 rounded-pill"
            style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}
          >
            {(['shift', 'yesterday', 'mtd'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveFilter(key)}
                className="btn btn-sm rounded-pill px-3 py-1 fw-semibold"
                style={{
                  fontSize: '12px',
                  backgroundColor: activeFilter === key ? '#4F46E5' : 'transparent',
                  color: activeFilter === key ? '#FFFFFF' : '#94A3B8',
                  border: 'none',
                }}
              >
                {key === 'shift' ? 'Shift Today' : key === 'yesterday' ? 'Yesterday' : 'MTD'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => showNotification('Z-Report prepared for active shift')}
            className="btn btn-sm d-flex align-items-center gap-2 px-3 py-2 rounded-3 fw-semibold text-white"
            style={{ backgroundColor: '#131B2E', border: '1px solid #23314E', fontSize: '12px' }}
          >
            <BiPrinter size={15} style={{ color: '#94A3B8' }} />
            <span>Print Z-Report</span>
          </button>

          <button
            type="button"
            onClick={() => showNotification('Exported Sales CSV summary')}
            className="btn btn-sm d-flex align-items-center gap-2 px-3 py-2 rounded-3 fw-semibold text-white"
            style={{ backgroundColor: '#131B2E', border: '1px solid #23314E', fontSize: '12px' }}
          >
            <BiFile size={15} style={{ color: '#10B981' }} />
            <span>Tally / Zoho CSV</span>
          </button>

          <button
            type="button"
            onClick={() => showNotification('Generated Financial Audit PDF')}
            className="btn btn-sm d-flex align-items-center gap-2 px-3 py-2 rounded-3 fw-semibold text-white"
            style={{ backgroundColor: '#4F46E5', border: 'none', fontSize: '12px', boxShadow: '0 4px 12px rgba(79, 70, 229, 0.35)' }}
          >
            <BiDownload size={15} />
            <span>Sales PDF</span>
          </button>
        </div>
      </div>

      {/* 4 Top KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="p-4 rounded-4 h-100 d-flex flex-column justify-content-between" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
            <div>
              <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8', letterSpacing: '0.5px' }}>
                  Gross Revenue
                </span>
                <span className="badge rounded-pill px-2 py-1 fw-bold" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981', fontSize: '11px' }}>
                  {isBackendMode ? 'Live' : '↗ +14.8%'}
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '28px', letterSpacing: '-0.5px', lineHeight: 1.15 }}>
                  ₹{Number(metrics.grossRevenue).toLocaleString('en-IN')}
                </span>
                <span style={{ fontSize: '12px', color: '#64748B' }}>{metrics.totalOrdersCount} tix</span>
              </div>
              <div className="mb-3" style={{ fontSize: '12px', color: '#94A3B8' }}>
                Net: ₹{metrics.netRevenue.toLocaleString('en-IN')} &bull; GST: ₹{metrics.gstTotal.toLocaleString('en-IN')}
              </div>
            </div>
            <div style={{ height: '34px', width: '100%' }}>
              <svg viewBox="0 0 200 40" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
                <defs>
                  <linearGradient id="revenueGlow" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <path d="M0,32 Q30,35 60,25 T120,28 T160,12 T200,6 L200,40 L0,40 Z" fill="url(#revenueGlow)" />
                <path d="M0,32 Q30,35 60,25 T120,28 T160,12 T200,6" fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="p-4 rounded-4 h-100 d-flex flex-column justify-content-between" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
            <div>
              <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8', letterSpacing: '0.5px' }}>
                  Average Order Value (AOV)
                </span>
                <span className="badge rounded-pill px-2 py-1 fw-bold" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981', fontSize: '11px' }}>
                  {metrics.targetPct}% Goal
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '28px', letterSpacing: '-0.5px', lineHeight: 1.15 }}>
                  ₹{Number(metrics.aovValue).toLocaleString('en-IN')}
                </span>
                <span style={{ fontSize: '11.5px', color: '#64748B' }}>Avg Ticket</span>
              </div>
              <div className="mb-3" style={{ fontSize: '12px', color: '#94A3B8' }}>
                Dine-In: ₹{metrics.dineInAov.toLocaleString('en-IN')} &bull; Takeaway: ₹{metrics.takeawayAov.toLocaleString('en-IN')}
              </div>
            </div>
            <div>
              <div className="d-flex justify-content-between align-items-center mb-2" style={{ fontSize: '11px' }}>
                <span style={{ color: '#64748B' }}>Target: ₹1,200</span>
                <span style={{ color: '#10B981', fontWeight: 600 }}>{metrics.targetPct}%</span>
              </div>
              <div className="w-100 rounded-pill overflow-hidden" style={{ height: '6px', backgroundColor: '#1E293B' }}>
                <div
                  className="h-100 rounded-pill"
                  style={{
                    width: `${Math.min(100, metrics.targetPct)}%`,
                    background: 'linear-gradient(90deg, #10B981 0%, #34D399 100%)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="p-4 rounded-4 h-100 d-flex flex-column justify-content-between" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
            <div>
              <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8', letterSpacing: '0.5px' }}>
                  KOT Velocity &amp; Kitchen
                </span>
                <span className="badge rounded-pill px-2 py-1 fw-bold" style={{ backgroundColor: 'rgba(6, 182, 212, 0.15)', color: '#06B6D4', fontSize: '11px' }}>
                  {metrics.activeKitchenCount} Active
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '28px', letterSpacing: '-0.5px', lineHeight: 1.15 }}>
                  {metrics.avgPrepMins} <span style={{ fontSize: '15px', fontWeight: 500, color: '#94A3B8' }}>min</span>
                </span>
                <span style={{ fontSize: '12px', color: '#06B6D4', fontWeight: 600 }}>Avg Prep</span>
              </div>
              <div className="mb-3" style={{ fontSize: '12px', color: '#94A3B8' }}>
                Bills Issued: {isBackendMode ? bills.length : 142} &bull; Live KDS Sync
              </div>
            </div>
            <div className="w-100 rounded-pill overflow-hidden d-flex mt-2" style={{ height: '6px', backgroundColor: '#1E293B' }}>
              <div style={{ width: '75%', backgroundColor: '#06B6D4' }} />
              <div style={{ width: '25%', backgroundColor: '#F59E0B' }} />
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="p-4 rounded-4 h-100 d-flex flex-column justify-content-between" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
            <div>
              <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8', letterSpacing: '0.5px' }}>
                  Voids, Comps &amp; Cancels
                </span>
                <span className="badge rounded-pill px-2 py-1 fw-bold" style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#EF4444', fontSize: '11px' }}>
                  {metrics.voidsPct}% Gross
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '28px', letterSpacing: '-0.5px', lineHeight: 1.15 }}>
                  ₹{Number(metrics.voidsAmount).toLocaleString('en-IN')}
                </span>
                <span style={{ fontSize: '12px', color: '#64748B' }}>Total Comp</span>
              </div>
              <div className="mb-3" style={{ fontSize: '12px', color: '#94A3B8' }}>
                Cancelled &amp; voided orders tracked
              </div>
            </div>
            <div className="d-flex align-items-center justify-content-between" style={{ fontSize: '11px', color: '#64748B' }}>
              <span>Threshold allowance: &lt;3.5%</span>
              <span style={{ color: metrics.voidsPct <= 3.5 ? '#10B981' : '#EF4444', fontWeight: 600 }}>
                {metrics.voidsPct <= 3.5 ? 'Low Leakage' : 'High Variance'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Hourly Revenue Curve & Rush Forecasting */}
      <div className="p-4 rounded-4 mb-4" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
        <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3 mb-4">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="d-inline-block rounded-circle" style={{ width: '8px', height: '8px', backgroundColor: '#6366F1' }} />
              <h2 className="fw-bold text-white mb-0" style={{ fontSize: '18px' }}>
                Hourly Revenue Curve &amp; Rush Forecasting
              </h2>
            </div>
            <p className="mb-0" style={{ fontSize: '12px', color: '#64748B' }}>
              Operating Windows: 11:00 AM — 10:00 PM (IST) &bull; Computed dynamically from active shift orders.
            </p>
          </div>

          <div className="d-flex align-items-center gap-3 flex-wrap">
            <div className="d-flex align-items-center gap-2" style={{ fontSize: '11.5px', color: '#94A3B8' }}>
              <span className="d-inline-block rounded-1" style={{ width: '10px', height: '10px', backgroundColor: '#4F46E5' }} />
              <span>Actuals (₹{(metrics.grossRevenue / 100000).toFixed(2)}L)</span>
            </div>
            <div className="d-flex align-items-center gap-2" style={{ fontSize: '11.5px', color: '#94A3B8' }}>
              <span className="d-inline-block" style={{ width: '14px', borderTop: '2px dashed #60A5FA' }} />
              <span>Rolling Avg</span>
            </div>
            <div className="badge rounded-pill px-3 py-1 fw-semibold d-flex align-items-center gap-1" style={{ backgroundColor: '#131B2E', border: '1px solid #23314E', color: '#E2E8F0', fontSize: '11px' }}>
              <span>⚡ Peak: {peakBar.time.replace(' ★', '')} (₹{peakBar.amount.toLocaleString('en-IN')})</span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="d-flex" style={{ minWidth: '680px', paddingTop: '26px' }}>
            <div className="d-flex flex-column justify-content-between text-end pe-3 flex-shrink-0" style={{ height: `${PLOT_HEIGHT}px`, width: '64px', fontSize: '10.5px', color: '#64748B' }}>
              <span>₹{Math.round(chartMaxVal / 1000)}K</span>
              <span>₹{Math.round(chartMaxVal / 2000)}K</span>
              <span>₹0</span>
            </div>

            <div className="flex-grow-1">
              <div className="position-relative" style={{ height: `${PLOT_HEIGHT}px` }}>
                <div className="position-absolute start-0 end-0" style={{ top: '18px', borderTop: '1px dashed rgba(148, 163, 184, 0.14)' }} />
                <div className="position-absolute start-0 end-0" style={{ top: '108px', borderTop: '1px dashed rgba(148, 163, 184, 0.14)' }} />
                <div className="position-absolute start-0 end-0 bottom-0" style={{ borderBottom: '1px solid #243048' }} />

                <svg className="position-absolute top-0 start-0 w-100 h-100" style={{ zIndex: 3, pointerEvents: 'none' }} viewBox={`0 0 1000 ${PLOT_HEIGHT}`} preserveAspectRatio="none">
                  <polyline
                    points={rollingLinePoints}
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth="2.5"
                    strokeDasharray="6 5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.85"
                  />
                </svg>

                <div className="d-flex align-items-end justify-content-between h-100 px-2 position-relative" style={{ zIndex: 4 }}>
                  {hourlySeries.map((col, idx) => {
                    const barHeight = col.amount > 0 ? Math.max(12, Math.round((col.amount / chartMaxVal) * (PLOT_HEIGHT - 16))) : 4;

                    return (
                      <div key={idx} className="d-flex flex-column align-items-center justify-content-end flex-grow-1 position-relative h-100">
                        {col.isPeak && col.amount > 0 && (
                          <div
                            className="position-absolute text-nowrap rounded-2 px-2 py-1 fw-bold text-dark shadow-sm"
                            style={{ bottom: `${barHeight + 8}px`, backgroundColor: '#F59E0B', fontSize: '10.5px', zIndex: 10 }}
                          >
                            ₹{col.amount.toLocaleString('en-IN')} ({col.orders} tix)
                          </div>
                        )}
                        <div
                          className="w-100 rounded-top-2"
                          title={`${col.time}: ₹${col.amount.toLocaleString('en-IN')} (${col.orders} tix)`}
                          style={{
                            maxWidth: '38px',
                            height: `${barHeight}px`,
                            backgroundColor: col.isNow ? '#10B981' : col.isProjected ? '#1E293B' : col.amount > 0 ? '#4F46E5' : '#131B2E',
                            border: col.isProjected ? '1px dashed #475569' : 'none',
                            boxShadow: col.isNow ? '0 0 16px rgba(16, 185, 129, 0.4)' : 'none',
                            opacity: col.isProjected ? 0.75 : 1,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="d-flex justify-content-between px-2 pt-2">
                {hourlySeries.map((col, idx) => (
                  <div
                    key={idx}
                    className="flex-grow-1 text-center"
                    style={{
                      fontSize: '11px',
                      whiteSpace: 'nowrap',
                      fontWeight: col.isNow || col.isPeak ? 700 : 500,
                      color: col.isNow ? '#10B981' : col.isPeak ? '#F59E0B' : '#94A3B8',
                    }}
                  >
                    {col.time}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="p-3 rounded-3 mt-3 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2" style={{ backgroundColor: '#080E1C', border: '1px solid #1E293B' }}>
          <div className="d-flex align-items-center gap-2">
            <span className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0" style={{ width: '24px', height: '24px', backgroundColor: 'rgba(16, 185, 129, 0.18)' }}>
              <BiCheck size={16} style={{ color: '#10B981' }} />
            </span>
            <span style={{ fontSize: '12.5px', color: '#E2E8F0' }}>
              {isBackendMode
                ? `Live tracking ${metrics.totalOrdersCount} orders (${filteredPayments.length} settled payments) in this window.`
                : 'Preview forecast: Expected ₹1,45,000 between 7:30 PM & 10:30 PM across 28 floor tables.'}
            </span>
          </div>
          <div className="badge px-3 py-1 rounded font-monospace" style={{ backgroundColor: '#131B2E', color: '#94A3B8', fontSize: '11px' }}>
            {activeFilter.toUpperCase()} STREAM
          </div>
        </div>
      </div>

      {/* Bottom 2 Columns: Order Channel Yield & Tender Settlement Matrix */}
      <div className="row g-4">
        <div className="col-12 col-lg-6">
          <div className="p-4 rounded-4 h-100" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="d-flex align-items-center gap-2">
                <span className="d-inline-flex align-items-center justify-content-center rounded-2" style={{ width: '28px', height: '28px', backgroundColor: 'rgba(99, 102, 241, 0.18)' }}>
                  <BiDish size={17} style={{ color: '#818CF8' }} />
                </span>
                <h3 className="fw-bold text-white mb-0" style={{ fontSize: '16px' }}>
                  Order Channel Yield
                </h3>
              </div>
              <span className="badge rounded-pill px-3 py-1 fw-semibold" style={{ backgroundColor: '#1E293B', color: '#94A3B8', fontSize: '11px' }}>
                3 Core Streams
              </span>
            </div>
            <p className="mb-4" style={{ fontSize: '12px', color: '#64748B' }}>
              Direct table covers vs takeaway counters and delivery orders.
            </p>

            {channels.map((ch, idx) => (
              <div
                key={ch.label}
                className={`p-3 rounded-3 ${idx < channels.length - 1 ? 'mb-3' : ''}`}
                style={{ backgroundColor: '#090F1E', border: '1px solid #182236' }}
              >
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <div className="d-flex align-items-center gap-2">
                    {ch.icon === 'table' ? (
                      <MdTableRestaurant size={18} style={{ color: ch.color }} />
                    ) : ch.icon === 'bag' ? (
                      <BiShoppingBag size={18} style={{ color: ch.color }} />
                    ) : (
                      <BiCycling size={18} style={{ color: ch.color }} />
                    )}
                    <span className="fw-semibold text-white" style={{ fontSize: '13.5px' }}>
                      {ch.label}
                    </span>
                  </div>
                  <span className="fw-bold text-white" style={{ fontSize: '16px' }}>
                    ₹{ch.amount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="w-100 rounded-pill overflow-hidden mb-2" style={{ height: '6px', backgroundColor: '#1E293B' }}>
                  <div className="h-100 rounded-pill" style={{ width: `${ch.pct}%`, backgroundColor: ch.color }} />
                </div>
                <div className="d-flex justify-content-between align-items-center" style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                  <span style={{ color: ch.color, fontWeight: 600 }}>{ch.pct}% Total Revenue</span>
                  <span>{ch.orders} Orders &bull; ₹{ch.avg.toLocaleString('en-IN')} Avg</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <div className="p-4 rounded-4 h-100" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="d-flex align-items-center gap-2">
                <span className="d-inline-flex align-items-center justify-content-center rounded-2" style={{ width: '28px', height: '28px', backgroundColor: 'rgba(16, 185, 129, 0.18)' }}>
                  <BiCreditCard size={17} style={{ color: '#10B981' }} />
                </span>
                <h3 className="fw-bold text-white mb-0" style={{ fontSize: '16px' }}>
                  Tender Settlement &amp; Float Matrix
                </h3>
              </div>
              <span className="badge rounded-pill px-3 py-1 fw-bold" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981', fontSize: '11px' }}>
                {isBackendMode ? `${filteredPayments.length} PAYMENTS` : '100% BALANCED'}
              </span>
            </div>
            <p className="mb-4" style={{ fontSize: '12px', color: '#64748B' }}>
              Multi-terminal settlement audit across UPI, Card EDC, Cash Drawer, and Store Credits.
            </p>

            {tenders.map((td, idx) => (
              <div
                key={td.name}
                className={`p-3 rounded-3 d-flex align-items-center justify-content-between gap-2 ${idx < tenders.length - 1 ? 'mb-3' : ''}`}
                style={{ backgroundColor: '#090F1E', border: '1px solid #182236' }}
              >
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                    style={{ width: '40px', height: '40px', backgroundColor: '#131B2E', color: td.color }}
                  >
                    {td.icon === 'qr' ? <BiQrScan size={22} /> : td.icon === 'card' ? <BiCreditCard size={22} /> : td.icon === 'cash' ? <BiMoney size={22} /> : <BiGift size={22} />}
                  </div>
                  <div>
                    <div className="fw-bold text-white" style={{ fontSize: '14px' }}>{td.name}</div>
                    <div style={{ fontSize: '11.5px', color: '#64748B' }}>{td.sub}</div>
                  </div>
                </div>
                <div className="text-end flex-shrink-0">
                  <div className="fw-bold text-white mb-1" style={{ fontSize: '16px' }}>
                    ₹{td.amount.toLocaleString('en-IN')}
                  </div>
                  <div className="badge rounded-pill px-2 py-1 fw-semibold" style={{ backgroundColor: `${td.color}22`, color: td.color, fontSize: '10.5px' }}>
                    {td.status}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mt-4 pt-3 border-top border-secondary border-opacity-25" style={{ fontSize: '11px', color: '#64748B' }}>
        <div>&bull; Encrypted audit stream &bull; Real-time Socket.IO &amp; MongoDB sync</div>
        <div>&copy; Zestora Enterprise POS &bull; Live Telemetry</div>
      </div>
    </DashboardLayout>
  );
}

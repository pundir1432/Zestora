'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { useHospitality } from '@/context/HospitalityContext';
import { Order, OrderStatus } from '@/types/order';
import { KotCard, KitchenTimerInfo } from '@/components/kot/KotCard';
import { ReceiptModal } from '@/components/common/ReceiptModal';
import { backendService } from '@/lib/backendService';
import { getApiErrorMessage, getAccessToken } from '@/lib/api';
import { 
  BiVolumeFull, 
  BiVolumeMute, 
  BiRefresh, 
  BiCheckCircle, 
  BiTime, 
  BiSearch, 
  BiFilterAlt, 
  BiTrendingUp,
  BiTv
} from 'react-icons/bi';
import { TbToolsKitchen2 } from 'react-icons/tb';

const STATIONS = [
  'All Stations',
  'Main Kitchen',
  'Bakery & Oven',
  'Beverage Counter',
  'Pizza Station',
];

type LiveKotOrder = Order & { timer?: KitchenTimerInfo; kotNumber?: string };

export default function KotKdsPage() {
  const { orders: fallbackOrders, updateOrderStatus, currentRestaurant, currentBranch } = useAuth();
  const { readyBoardOrders, advanceOrderStage } = useHospitality();
  const {
    isConnected,
    liveStartedOrders,
    ringingAlarms,
    acknowledgeAlarm,
    soundEnabled,
    setSoundEnabled,
    eventTick,
  } = useSocket();

  const [orders, setOrders] = useState<LiveKotOrder[]>(fallbackOrders);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [selectedStation, setSelectedStation] = useState<string>('All Stations');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  const activeOutletId = currentBranch?.id && !currentBranch.id.startsWith('branch-') ? currentBranch.id : undefined;

  const mapBackendOrderStatus = (raw?: string): OrderStatus => {
    const s = (raw || '').toLowerCase();
    if (s === 'preparing' || s === 'cooking' || s === 'in_kitchen') return 'Preparing';
    if (s === 'ready') return 'Ready';
    if (s === 'completed' || s === 'served') return 'Completed';
    if (s === 'cancelled') return 'Cancelled';
    if (s === 'accepted' || s === 'confirmed') return 'Accepted';
    return 'New';
  };

  const fetchKitchenQueue = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const data = await backendService.getKitchenQueue(activeOutletId);
      const list: any[] = Array.isArray(data) ? data : data?.orders || [];
      if (list.length > 0 || getAccessToken()) {
        const mapped: LiveKotOrder[] = list.map((o: any) => {
          const startedEvt = liveStartedOrders[o._id || o.id];
          return {
            id: o._id || o.id,
            orderNumber: o.orderNumber || o.kotNumber || 'KOT',
            kotNumber: o.kotNumber || startedEvt?.kotNumber,
            restaurantId: currentRestaurant.id,
            branchId: o.outletId || activeOutletId || 'branch-1',
            branchName: currentBranch?.name || 'Main Branch',
            customerName: o.customerName || 'Guest',
            customerPhone: o.customerPhone || '',
            orderType: o.orderType === 'takeaway' ? 'Takeaway' : o.orderType === 'delivery' ? 'Delivery' : 'Dine In',
            tableNumber: o.tableNumber || o.tableId?.tableNumber || startedEvt?.tableNumber,
            items: (o.items || []).map((it: any, idx: number) => ({
              id: it._id || `oi-${idx}`,
              menuItemId: it.menuItemId?._id || it.menuItemId || '',
              name: it.name || it.menuItemId?.name || 'Item',
              price: Number(it.price || 0),
              quantity: Number(it.quantity || 1),
              isVeg: it.isVeg !== false,
              total: Number(it.price || 0) * Number(it.quantity || 1),
            })),
            subtotal: Number(o.subtotal || o.total || 0),
            discount: Number(o.discount || 0),
            taxGst: Number(o.taxGst || 0),
            serviceCharge: 0,
            packagingCharge: 0,
            grandTotal: Number(o.grandTotal || o.total || 0),
            paymentMethod: 'UPI',
            paymentStatus: o.paymentStatus === 'paid' ? 'Paid' : 'Unpaid',
            orderStatus: mapBackendOrderStatus(o.status || o.orderStatus),
            createdAt: o.createdAt || new Date().toISOString(),
            elapsedMinutes: o.timer?.elapsedSeconds ? Math.floor(o.timer.elapsedSeconds / 60) : 1,
            specialInstructions: o.notes || o.specialInstructions,
            timer: {
              ...o.timer,
              expectedReadyAt: o.expectedReadyAt || startedEvt?.expectedReadyAt || o.timer?.expectedReadyAt,
              prepTimeMinutes: o.prepTimeMinutes || startedEvt?.prepTimeMinutes,
            },
          };
        });
        setOrders(mapped);
      }
    } catch (err: any) {
      setApiError(getApiErrorMessage(err, ''));
    } finally {
      setLoading(false);
    }
  }, [activeOutletId, currentRestaurant.id, currentBranch?.name, liveStartedOrders]);

  useEffect(() => {
    fetchKitchenQueue();
  }, [fetchKitchenQueue, eventTick]);

  const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus) => {
    setApiError('');
    try {
      if (newStatus === 'Preparing') {
        await backendService.startKitchenOrder(orderId, 15);
      } else if (newStatus === 'Ready') {
        await backendService.markOrderReady(orderId);
      } else if (newStatus === 'Completed') {
        const matchingAlarm = ringingAlarms.find((a) => a.orderId === orderId);
        if (matchingAlarm) {
          await acknowledgeAlarm(matchingAlarm.id, true);
        }
      }
      await fetchKitchenQueue();
    } catch (err: any) {
      setApiError(getApiErrorMessage(err, 'Updated locally (backend unavailable).'));
    }
    updateOrderStatus(orderId, newStatus);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, orderStatus: newStatus } : o)));
  };

  const handlePrintKot = (order: Order) => {
    setReceiptOrder(order);
    setIsReceiptOpen(true);
  };

  // Filter orders by station and search
  const filteredOrders = orders.filter(o => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = o.orderNumber.toLowerCase().includes(q);
      const matchTbl = o.tableNumber?.toLowerCase().includes(q);
      const matchCust = o.customerName.toLowerCase().includes(q);
      if (!matchNum && !matchTbl && !matchCust) return false;
    }

    if (selectedStation !== 'All Stations') {
      const hasItemInStation = o.items.some(item => {
        if (selectedStation === 'Bakery & Oven') return item.kitchenStation === 'Bakery' || item.name.toLowerCase().includes('cake') || item.name.toLowerCase().includes('bread');
        if (selectedStation === 'Beverage Counter') return item.kitchenStation === 'Beverage' || item.name.toLowerCase().includes('coffee') || item.name.toLowerCase().includes('shake');
        if (selectedStation === 'Pizza Station') return item.kitchenStation === 'Pizza' || item.name.toLowerCase().includes('pizza');
        return item.kitchenStation === 'Main Kitchen' || !item.kitchenStation;
      });
      if (!hasItemInStation) return false;
    }

    return true;
  });

  // Kitchen stages:
  const newOrders = filteredOrders.filter(o => o.orderStatus === 'New' || o.orderStatus === 'Accepted');
  const prepOrders = filteredOrders.filter(o => o.orderStatus === 'Preparing');
  const readyOrders = filteredOrders.filter(o => o.orderStatus === 'Ready');
  const completedOrders = filteredOrders.filter(o => o.orderStatus === 'Completed').slice(0, 5);

  return (
    <DashboardLayout allowedRoles={['restaurant_owner', 'branch_manager', 'kitchen_staff']}>
      {/* KDS Header */}
      <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between mb-3 gap-2">
        <div className="d-flex align-items-center gap-3">
          <div className="p-3 rounded-3 bg-brand text-white d-flex align-items-center justify-content-center shadow-sm">
            <TbToolsKitchen2 size={26} />
          </div>
          <div>
            <div className="d-flex align-items-center gap-2">
              <h4 className="fw-bold text-navy mb-0">Kitchen Display System (KDS / KOT)</h4>
              <span className="badge badge-soft-brand rounded-pill small">
                {currentRestaurant.name}
              </span>
            </div>
            <span className="text-muted-custom small">
              Real-time order flow, multi-station prep dispatch &amp; live kitchen countdown timer ({isConnected ? 'Socket Connected' : 'REST Polling'})
            </span>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={fetchKitchenQueue}
            disabled={loading}
            className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1 rounded-pill px-3"
          >
            <BiRefresh size={16} />
            <span>{loading ? 'Syncing...' : 'Sync Queue'}</span>
          </button>
          {/* Audio alerts toggle */}
          <button
            type="button"
            className={`btn btn-sm d-flex align-items-center gap-1 rounded-pill px-3 ${
              soundEnabled ? 'btn-outline-brand fw-semibold shadow-sm' : 'btn-light text-muted'
            }`}
            onClick={() => setSoundEnabled(!soundEnabled)}
            title="Toggle kitchen order audio alerts"
          >
            {soundEnabled ? <BiVolumeFull size={18} /> : <BiVolumeMute size={18} />}
            <span>{soundEnabled ? 'Buzzer Active' : 'Muted'}</span>
          </button>

          <Link
            href="/ready-board"
            className="btn btn-sm btn-success text-white fw-semibold d-flex align-items-center gap-1 rounded-pill px-3"
          >
            <BiTv size={16} /> Order Ready Board
          </Link>

          <span className="badge badge-soft-warning py-2 px-3 rounded-pill fw-semibold d-flex align-items-center gap-1">
            <BiTrendingUp className="text-warning" size={16} />
            {prepOrders.length} Cooking Now
          </span>
        </div>
      </div>

      {apiError && <div className="alert alert-warning py-2 small mb-3">{apiError}</div>}

      {/* Live Incoming Kiosk / Guest QR / Captain / Room Service Strip */}
      <div className="app-card p-3 mb-3">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="fw-bold text-navy small">
            Live Kiosk, QR Web, Captain &amp; Room Service Feed ({readyBoardOrders.filter(o => o.stage !== 'SERVED').length} Active)
          </span>
          <span className="text-muted-custom" style={{ fontSize: '11px' }}>Touch buttons update Order Ready Board TV immediately</span>
        </div>
        <div className="row g-2">
          {readyBoardOrders.filter(o => o.stage !== 'SERVED').slice(0, 4).map(rb => (
            <div key={rb.id} className="col-12 col-sm-6 col-xl-3">
              <div className={`p-3 rounded-3 border h-100 d-flex flex-column justify-content-between ${rb.priority === 'Rush' ? 'border-danger bg-danger bg-opacity-10' : 'border-subtle bg-surface'}`}>
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="badge bg-navy text-white fw-bold">#{rb.tokenNumber}</span>
                    <span className="badge badge-soft-brand" style={{ fontSize: '10px' }}>{rb.orderType}</span>
                  </div>
                  <div className="fw-bold text-navy small">{rb.customerShortName} • {rb.sourceLabel}</div>
                  <div className="text-muted-custom mt-1" style={{ fontSize: '11px' }}>
                    {rb.items.map(i => `${i.qty}x ${i.name}`).join(', ')}
                  </div>
                </div>
                <div className="d-flex gap-1 mt-2 pt-2 border-top">
                  {rb.stage === 'NEW' && (
                    <button type="button" onClick={() => advanceOrderStage(rb.id, 'PREPARING')} className="btn btn-warning btn-sm fw-bold w-100">
                      Start Preparing
                    </button>
                  )}
                  {rb.stage === 'PREPARING' && (
                    <button type="button" onClick={() => advanceOrderStage(rb.id, 'READY')} className="btn btn-success btn-sm text-white fw-bold w-100">
                      Mark READY (TV)
                    </button>
                  )}
                  {rb.stage === 'READY' && (
                    <button type="button" onClick={() => advanceOrderStage(rb.id, 'SERVED')} className="btn btn-dark btn-sm text-white fw-bold w-100">
                      Picked Up / Served
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Station Filters & Search Bar */}
      <div className="card border-0 shadow-sm rounded-3 p-3 mb-4 bg-white">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          {/* Station Pills */}
          <div className="d-flex align-items-center gap-2 overflow-x-auto pb-1 pb-md-0">
            {STATIONS.map(st => (
              <button
                key={st}
                type="button"
                className={`btn btn-sm text-nowrap rounded-pill px-3 ${
                  selectedStation === st ? 'btn-brand text-white fw-semibold shadow-sm' : 'btn-light text-navy'
                }`}
                onClick={() => setSelectedStation(st)}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Search tickets */}
          <div className="input-group input-group-sm" style={{ maxWidth: '280px' }}>
            <span className="input-group-text bg-light border-subtle text-muted">
              <BiSearch size={16} />
            </span>
            <input
              type="text"
              className="form-control bg-light border-subtle"
              placeholder="Search by ticket # or table..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* KDS Pipeline Board Columns */}
      <div className="row g-3">
        {/* COLUMN 1: NEW & ACCEPTED ORDERS */}
        <div className="col-12 col-md-6 col-xl-3">
          <div className="app-card h-100 bg-surface border-subtle d-flex flex-column">
            <div className="p-3 border-bottom border-subtle bg-white d-flex align-items-center justify-content-between rounded-top-3">
              <div className="d-flex align-items-center gap-2">
                <span className="rounded-circle bg-warning" style={{ width: '10px', height: '10px' }} />
                <h6 className="fw-bold text-navy mb-0">New Tickets</h6>
              </div>
              <span className="badge bg-warning text-dark rounded-pill fw-bold">
                {newOrders.length}
              </span>
            </div>

            <div className="p-3 d-flex flex-column gap-3 flex-grow-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 240px)' }}>
              {newOrders.length === 0 ? (
                <div className="text-center py-5 text-muted-custom small">
                  No incoming orders waiting
                </div>
              ) : (
                newOrders.map((ord) => (
                  <KotCard
                    key={ord.id}
                    order={ord}
                    onUpdateStatus={handleUpdateStatus}
                    onPrintKot={handlePrintKot}
                  />
                ))
              )}
            </div>
          </div>
        </div>

        {/* COLUMN 2: PREPARING / ON THE RANGE */}
        <div className="col-12 col-md-6 col-xl-3">
          <div className="app-card h-100 bg-surface border-subtle d-flex flex-column">
            <div className="p-3 border-bottom border-subtle bg-white d-flex align-items-center justify-content-between rounded-top-3">
              <div className="d-flex align-items-center gap-2">
                <span className="rounded-circle bg-brand" style={{ width: '10px', height: '10px' }} />
                <h6 className="fw-bold text-navy mb-0">Cooking / Prep</h6>
              </div>
              <span className="badge bg-brand text-white rounded-pill fw-bold">
                {prepOrders.length}
              </span>
            </div>

            <div className="p-3 d-flex flex-column gap-3 flex-grow-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 240px)' }}>
              {prepOrders.length === 0 ? (
                <div className="text-center py-5 text-muted-custom small">
                  Kitchen is clear
                </div>
              ) : (
                prepOrders.map((ord) => (
                  <KotCard
                    key={ord.id}
                    order={ord}
                    onUpdateStatus={handleUpdateStatus}
                    onPrintKot={handlePrintKot}
                  />
                ))
              )}
            </div>
          </div>
        </div>

        {/* COLUMN 3: READY TO SERVE / DISPATCH */}
        <div className="col-12 col-md-6 col-xl-3">
          <div className="app-card h-100 bg-surface border-subtle d-flex flex-column">
            <div className="p-3 border-bottom border-subtle bg-white d-flex align-items-center justify-content-between rounded-top-3">
              <div className="d-flex align-items-center gap-2">
                <span className="rounded-circle bg-success" style={{ width: '10px', height: '10px' }} />
                <h6 className="fw-bold text-navy mb-0">Ready for Waiter / Rider</h6>
              </div>
              <span className="badge bg-success text-white rounded-pill fw-bold">
                {readyOrders.length}
              </span>
            </div>

            <div className="p-3 d-flex flex-column gap-3 flex-grow-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 240px)' }}>
              {readyOrders.length === 0 ? (
                <div className="text-center py-5 text-muted-custom small">
                  No plates on the pass
                </div>
              ) : (
                readyOrders.map((ord) => (
                  <KotCard
                    key={ord.id}
                    order={ord}
                    onUpdateStatus={handleUpdateStatus}
                    onPrintKot={handlePrintKot}
                  />
                ))
              )}
            </div>
          </div>
        </div>

        {/* COLUMN 4: RECENTLY COMPLETED */}
        <div className="col-12 col-md-6 col-xl-3">
          <div className="app-card h-100 bg-surface border-subtle d-flex flex-column">
            <div className="p-3 border-bottom border-subtle bg-white d-flex align-items-center justify-content-between rounded-top-3">
              <div className="d-flex align-items-center gap-2">
                <span className="rounded-circle bg-secondary" style={{ width: '10px', height: '10px' }} />
                <h6 className="fw-bold text-navy mb-0">Recently Served</h6>
              </div>
              <span className="badge bg-secondary text-white rounded-pill fw-bold">
                {completedOrders.length}
              </span>
            </div>

            <div className="p-3 d-flex flex-column gap-3 flex-grow-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 240px)' }}>
              {completedOrders.length === 0 ? (
                <div className="text-center py-5 text-muted-custom small">
                  No served orders in this session
                </div>
              ) : (
                completedOrders.map((ord) => (
                  <div key={ord.id} className="card p-3 border-subtle rounded-3 bg-white opacity-85 shadow-sm">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="fw-bold text-navy">#{ord.orderNumber}</span>
                      <span className="badge badge-soft-success">Served</span>
                    </div>
                    <div className="small text-muted-custom">
                      {ord.tableNumber ? `Table ${ord.tableNumber} • ` : `${ord.orderType} • `}
                      {ord.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Print Thermal Receipt Modal */}
      <ReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        order={receiptOrder}
      />
    </DashboardLayout>
  );
}

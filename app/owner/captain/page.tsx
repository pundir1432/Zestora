'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { useHospitality } from '@/context/HospitalityContext';
import { SAMPLE_MENU_ITEMS } from '@/data/menuData';
import { backendService } from '@/lib/backendService';
import { getApiErrorMessage, getAccessToken } from '@/lib/api';
import { BiUserCheck, BiCheckCircle, BiPlus, BiMinus, BiSend, BiHotel, BiBell, BiRefresh } from 'react-icons/bi';

interface CaptainTableItem {
  id: string;
  tableNumber: string;
  zone: string;
  status: string;
  guests: number;
}

const FALLBACK_TABLES: CaptainTableItem[] = [
  { id: 'T-01', tableNumber: 'T-01', zone: 'Ganga Terrace', status: 'available', guests: 0 },
  { id: 'T-02', tableNumber: 'T-02', zone: 'Ganga Terrace', status: 'occupied', guests: 4 },
  { id: 'T-03', tableNumber: 'T-03', zone: 'Ganga Terrace', status: 'occupied', guests: 2 },
  { id: 'T-04', tableNumber: 'T-04', zone: 'Indoor Cafe', status: 'available', guests: 0 },
  { id: 'T-05', tableNumber: 'T-05', zone: 'Indoor Cafe', status: 'ready', guests: 3 },
  { id: 'T-06', tableNumber: 'T-06', zone: 'Family Deck', status: 'occupied', guests: 5 },
];

export default function CaptainAppPage() {
  const { currentBranch } = useAuth();
  const { ringingAlarms, acknowledgeAlarm, eventTick, isConnected } = useSocket();
  const { addLiveOrder, readyBoardOrders, advanceOrderStage, folios, postChargeToFolio } = useHospitality();

  const [tables, setTables] = useState<CaptainTableItem[]>(FALLBACK_TABLES);
  const [menuList, setMenuList] = useState<any[]>(SAMPLE_MENU_ITEMS);
  const [selectedTableId, setSelectedTableId] = useState<string>(FALLBACK_TABLES[0].id);
  const [search, setSearch] = useState('');
  const [kotNote, setKotNote] = useState('');
  const [cart, setCart] = useState<{ id: string; name: string; price: number; qty: number }[]>([]);
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const activeOutletId = currentBranch?.id && !currentBranch.id.startsWith('branch-') ? currentBranch.id : undefined;

  const loadCaptainData = useCallback(async () => {
    setLoading(true);
    try {
      const [tblRes, menuRes] = await Promise.allSettled([
        backendService.getTables({ outletId: activeOutletId }),
        backendService.getMenu({ outletId: activeOutletId }),
      ]);
      if (tblRes.status === 'fulfilled') {
        const list = Array.isArray(tblRes.value) ? tblRes.value : tblRes.value?.tables || [];
        if (list.length > 0 || getAccessToken()) {
          const mapped: CaptainTableItem[] = list.map((t: any) => ({
            id: t._id || t.id,
            tableNumber: t.tableNumber || t.number || t.name || 'T-01',
            zone: t.area || t.floorName || 'Main Dining',
            status: (t.status || 'available').toLowerCase(),
            guests: t.activeGuests || 0,
          }));
          setTables(mapped);
          setSelectedTableId((prev) => (mapped.some((m) => m.id === prev) ? prev : mapped[0]?.id || ''));
        }
      }
      if (menuRes.status === 'fulfilled') {
        const mlist = Array.isArray(menuRes.value) ? menuRes.value : menuRes.value?.items || menuRes.value?.menuItems || [];
        if (mlist.length > 0 || getAccessToken()) {
          setMenuList(
            mlist.map((m: any) => ({
              id: m._id || m.id,
              name: m.name,
              category: m.category || 'Main Course',
              price: Number(m.price || 0),
              isAvailable: m.isAvailable !== false,
            }))
          );
        }
      }
    } catch {
      // fallback
    } finally {
      setLoading(false);
    }
  }, [activeOutletId]);

  useEffect(() => {
    loadCaptainData();
  }, [loadCaptainData, eventTick]);

  const selectedTableObj = tables.find((t) => t.id === selectedTableId) || tables[0];

  const quickMenu = menuList
    .filter(
      (m) =>
        m.isAvailable !== false &&
        (m.name.toLowerCase().includes(search.toLowerCase()) ||
          (m.category || '').toLowerCase().includes(search.toLowerCase()))
    )
    .slice(0, 16);

  const addItem = (id: string, name: string, price: number) => {
    setCart((prev) => {
      const ex = prev.find((i) => i.id === id);
      if (ex) return prev.map((i) => (i.id === id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { id, name, price, qty: 1 }];
    });
  };

  const total = cart.reduce((s, c) => s + c.price * c.qty, 0);

  const fireKot = async (postToFolio: boolean) => {
    if (cart.length === 0 || !selectedTableObj) return;
    setErrorMsg('');
    setLoading(true);
    try {
      const created = await backendService.createOrder({
        tableId: selectedTableObj.id,
        outletId: activeOutletId,
        orderType: 'dine_in',
        items: cart.map((c) => ({
          menuItemId: c.id,
          quantity: c.qty,
          notes: kotNote || undefined,
        })),
        sendToKitchen: true,
      });
      const ordNum = created?.order?.orderNumber || created?.orderNumber || `CAP-${Math.floor(100 + Math.random() * 899)}`;
      setToast(`KOT #${ordNum} sent to Kitchen KDS with live prep timer!`);
      await loadCaptainData();
    } catch (err: any) {
      setErrorMsg(getApiErrorMessage(err, 'Dispatched locally (backend unavailable).'));
      const token = String(Math.floor(110 + Math.random() * 88));
      addLiveOrder({
        tokenNumber: token,
        orderNumber: `CAP-${token}`,
        customerShortName: `Table ${selectedTableObj.tableNumber}`,
        orderType: 'Dine-In',
        sourceLabel: selectedTableObj.tableNumber,
        stage: 'NEW',
        priority: 'Normal',
        items: cart.map((c) => ({ name: c.name, qty: c.qty, notes: kotNote || undefined })),
        totalAmount: total,
      });

      if (postToFolio && folios.length > 0) {
        const targetFolio = folios[0];
        postChargeToFolio(targetFolio.id, {
          date: 'Just now',
          category: 'Restaurant',
          description: `Captain Order #CAP-${token} (${cart.map((c) => `${c.qty}x ${c.name}`).join(', ')})`,
          referenceNo: `CAP-${token}`,
          amount: total,
          gstRate: 5,
          gstAmount: Math.round(total * 0.05),
          postedBy: 'Captain App',
        });
      }
      setToast(`KOT #${token} fired to Kitchen KDS!`);
    } finally {
      setLoading(false);
    }

    setCart([]);
    setKotNote('');
    setTimeout(() => setToast(''), 3500);
  };

  const readyToServe = readyBoardOrders.filter((o) => o.stage === 'READY');

  return (
    <DashboardLayout allowedRoles={['restaurant_owner', 'branch_manager', 'waiter']}>
      <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-2 mb-4">
        <div>
          <h3 className="fw-bold text-navy mb-1 d-flex align-items-center gap-2">
            <BiUserCheck className="text-brand" /> Captain App (Table-Side KOT Ordering)
          </h3>
          <p className="text-muted-custom small mb-0">
            Steward tablet interface &bull; {isConnected ? 'Live Socket Connected' : 'REST Sync'} &bull; Tap table, fire KOT straight to Kitchen timer
          </p>
        </div>
        <div className="d-flex gap-2 align-items-center">
          {toast && <span className="badge bg-success text-white px-3 py-2">{toast}</span>}
          <button
            type="button"
            onClick={loadCaptainData}
            disabled={loading}
            className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
          >
            <BiRefresh /> Sync
          </button>
        </div>
      </div>

      {errorMsg && <div className="alert alert-warning py-2 small mb-3">{errorMsg}</div>}

      {/* Ringing Socket Ready Alarms */}
      {ringingAlarms.length > 0 && (
        <div className="alert alert-success border-2 border-success rounded-4 p-3 mb-4">
          <div className="fw-bold text-success small mb-2 d-flex align-items-center gap-1">
            <BiBell size={18} /> Ringing Ready Alarms ({ringingAlarms.length}) — Pick Up &amp; Serve
          </div>
          <div className="d-flex gap-2 flex-wrap">
            {ringingAlarms.map((alarm) => (
              <div key={alarm.id} className="d-flex gap-1 align-items-center bg-white px-3 py-2 rounded-3 border border-success">
                <span className="fw-bold text-navy small me-2">
                  #{alarm.kotNumber || alarm.orderNumber || alarm.orderId} {alarm.tableNumber ? `• Table ${alarm.tableNumber}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => acknowledgeAlarm(alarm.id, false)}
                  className="btn btn-sm btn-outline-success fw-semibold"
                >
                  Stop Alarm
                </button>
                <button
                  type="button"
                  onClick={() => acknowledgeAlarm(alarm.id, true)}
                  className="btn btn-sm btn-success text-white fw-semibold d-flex align-items-center gap-1"
                >
                  <BiCheckCircle /> Serve Table
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fallback Ready-to-Serve Alert Banner */}
      {ringingAlarms.length === 0 && readyToServe.length > 0 && (
        <div className="alert alert-success border-0 bg-success bg-opacity-10 rounded-4 p-3 mb-4">
          <div className="fw-bold text-success small mb-2">Ready in Kitchen — Pick Up &amp; Serve ({readyToServe.length})</div>
          <div className="d-flex gap-2 flex-wrap">
            {readyToServe.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => advanceOrderStage(o.id, 'SERVED')}
                className="btn btn-sm btn-success text-white fw-semibold d-flex align-items-center gap-1"
              >
                <BiCheckCircle /> #{o.tokenNumber} ({o.sourceLabel}) — Mark Served
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="row g-3">
        {/* Left: Tables & Menu */}
        <div className="col-12 col-lg-8">
          <div className="app-card p-3 mb-3">
            <div className="fw-bold text-navy small mb-2">1. Select Table</div>
            <div className="row g-2">
              {tables.map((tb) => {
                const isRinging = ringingAlarms.some(
                  (a) => a.tableNumber && a.tableNumber.toLowerCase() === tb.tableNumber.toLowerCase()
                );
                return (
                  <div key={tb.id} className="col-6 col-sm-3">
                    <button
                      type="button"
                      onClick={() => setSelectedTableId(tb.id)}
                      className={`btn w-100 text-start p-3 rounded-3 border position-relative ${
                        selectedTableId === tb.id
                          ? 'btn-brand text-white border-brand shadow-sm'
                          : isRinging
                          ? 'bg-success bg-opacity-10 text-success border-success fw-bold'
                          : 'bg-surface text-navy border-subtle'
                      }`}
                    >
                      <div className="fw-bold d-flex justify-content-between align-items-center">
                        <span>{tb.tableNumber}</span>
                        {isRinging && <BiBell className="text-success" />}
                      </div>
                      <div style={{ fontSize: '10px', opacity: 0.85 }}>
                        {tb.zone} &bull; {tb.status}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="app-card p-3">
            <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
              <span className="fw-bold text-navy small">2. Tap Menu Items</span>
              <input
                className="form-control form-control-sm"
                style={{ maxWidth: '220px' }}
                placeholder="Search dishes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="row g-2">
              {quickMenu.map((item) => (
                <div key={item.id} className="col-6 col-md-4">
                  <button
                    type="button"
                    onClick={() => addItem(item.id, item.name, item.price)}
                    className="btn w-100 h-100 text-start p-3 rounded-3 bg-surface border border-subtle"
                  >
                    <div className="fw-semibold text-navy small text-truncate">{item.name}</div>
                    <div className="d-flex justify-content-between align-items-center mt-1">
                      <span className="text-muted-custom" style={{ fontSize: '10px' }}>{item.category}</span>
                      <span className="fw-bold text-brand small">₹{item.price}</span>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Active KOT Tray */}
        <div className="col-12 col-lg-4">
          <div className="app-card p-3 sticky-top" style={{ top: '86px' }}>
            <div className="d-flex justify-content-between align-items-center pb-2 mb-3 border-bottom">
              <div>
                <h6 className="fw-bold text-navy mb-0">KOT Draft &bull; {selectedTableObj?.tableNumber || 'Table'}</h6>
                <span className="text-muted-custom" style={{ fontSize: '11px' }}>Direct to Kitchen KDS Timer</span>
              </div>
              <span className="badge badge-soft-brand">{cart.reduce((s, c) => s + c.qty, 0)} items</span>
            </div>

            {cart.length === 0 ? (
              <div className="text-center text-muted-custom small py-4">Tap menu items to build KOT</div>
            ) : (
              <div className="d-flex flex-column gap-2 mb-3">
                {cart.map((c) => (
                  <div key={c.id} className="d-flex align-items-center justify-content-between bg-surface p-2 rounded-2">
                    <div className="overflow-hidden me-2">
                      <div className="small fw-semibold text-navy text-truncate">{c.name}</div>
                      <div className="text-muted-custom" style={{ fontSize: '11px' }}>₹{c.price * c.qty}</div>
                    </div>
                    <div className="btn-group btn-group-sm">
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((x) => (x.id === c.id ? { ...x, qty: x.qty - 1 } : x)).filter((x) => x.qty > 0)
                          )
                        }
                        className="btn btn-outline-secondary"
                      >
                        <BiMinus />
                      </button>
                      <span className="btn btn-light fw-bold">{c.qty}</span>
                      <button
                        type="button"
                        onClick={() => setCart((prev) => prev.map((x) => (x.id === c.id ? { ...x, qty: x.qty + 1 } : x)))}
                        className="btn btn-outline-secondary"
                      >
                        <BiPlus />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <input
              className="form-control form-control-sm mb-3"
              placeholder="Kitchen note (less spicy / Jain / allergy)..."
              value={kotNote}
              onChange={(e) => setKotNote(e.target.value)}
            />

            <div className="d-flex justify-content-between fw-bold text-navy mb-3">
              <span>Estimated Total</span>
              <span className="text-brand">₹{total}</span>
            </div>

            <div className="d-flex flex-column gap-2">
              <button
                type="button"
                disabled={cart.length === 0 || loading}
                onClick={() => fireKot(false)}
                className="btn btn-brand text-white fw-semibold d-flex align-items-center justify-content-center gap-1"
              >
                <BiSend /> {loading ? 'Sending KOT...' : 'Fire KOT to Kitchen'}
              </button>
              <button
                type="button"
                disabled={cart.length === 0 || loading}
                onClick={() => fireKot(true)}
                className="btn btn-outline-primary btn-sm fw-semibold d-flex align-items-center justify-content-center gap-1"
              >
                <BiHotel /> Fire KOT &amp; Post to Room Folio
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

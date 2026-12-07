'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { QRCodeSVG } from 'qrcode.react';
import { SOCKET_URL, getApiErrorMessage } from '@/lib/api';
import { backendService } from '@/lib/backendService';
import {
  BiDish,
  BiSearch,
  BiPlus,
  BiMinus,
  BiTimeFive,
  BiCheckCircle,
  BiQrScan,
  BiCreditCard,
  BiReceipt,
  BiBell,
  BiRefresh,
} from 'react-icons/bi';

interface PublicMenuItem {
  _id?: string;
  id?: string;
  name: string;
  category: string;
  description?: string;
  price: number;
  gstRate?: number;
  prepTimeMinutes?: number;
  isVeg?: boolean;
  isAvailable?: boolean;
  image?: string;
}

interface CartEntry {
  menuItemId: string;
  name: string;
  price: number;
  isVeg: boolean;
  quantity: number;
  notes?: string;
}

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function PublicCustomerTableQrPage() {
  const params = useParams();
  const qrToken = String(params?.qrToken || '');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [tenant, setTenant] = useState<any>(null);
  const [outlet, setOutlet] = useState<any>(null);
  const [table, setTable] = useState<any>(null);
  const [menuItems, setMenuItems] = useState<PublicMenuItem[]>([]);
  const [currentOrder, setCurrentOrder] = useState<any>(null);
  const [currentBill, setCurrentBill] = useState<any>(null);
  const [billDetails, setBillDetails] = useState<any>(null);

  // UI Tabs
  const [activeTab, setActiveTab] = useState<'menu' | 'status' | 'bill'>('menu');
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);

  // Order form
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Payment state
  const [upiRef, setUpiRef] = useState('');
  const [paying, setPaying] = useState(false);
  const [paymentConfirmed, setPaymentConfirmed] = useState<any>(null);

  // Live Kitchen Socket & Timer
  const [socketConnected, setSocketConnected] = useState(false);
  const [isOrderReady, setIsOrderReady] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  const loadTableData = useCallback(async () => {
    if (!qrToken) return;
    setLoading(true);
    setError('');
    try {
      const data = await backendService.getPublicTable(qrToken);
      setTenant(data?.tenant || null);
      setOutlet(data?.outlet || null);
      setTable(data?.table || null);
      setMenuItems(Array.isArray(data?.menuItems) ? data.menuItems : []);
      setCurrentOrder(data?.currentOrder || null);
      setCurrentBill(data?.currentBill || null);

      if (data?.currentOrder) {
        const st = (data.currentOrder.status || '').toLowerCase();
        if (st === 'ready') {
          setIsOrderReady(true);
        }
        if (data.currentOrder.expectedReadyAt) {
          const diff = Math.floor((new Date(data.currentOrder.expectedReadyAt).getTime() - Date.now()) / 1000);
          setRemainingSeconds(diff > 0 ? diff : 0);
        } else if (data.currentOrder.timer?.remainingSeconds !== undefined) {
          setRemainingSeconds(data.currentOrder.timer.remainingSeconds);
        }
      }
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Invalid or expired Table QR code. Please scan again.'));
    } finally {
      setLoading(false);
    }
  }, [qrToken]);

  const loadBill = useCallback(async () => {
    if (!qrToken) return;
    try {
      const data = await backendService.getPublicTableBill(qrToken);
      setBillDetails(data);
      if (data?.bill) {
        setCurrentBill(data.bill);
      }
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'No open bill yet for this table.'));
    }
  }, [qrToken]);

  useEffect(() => {
    loadTableData();
  }, [loadTableData]);

  // Connect Public Table QR Socket.IO
  useEffect(() => {
    if (!qrToken) return;
    const qrSocket: Socket = io(SOCKET_URL, {
      auth: { qrToken },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    qrSocket.on('connect', () => setSocketConnected(true));
    qrSocket.on('disconnect', () => setSocketConnected(false));

    qrSocket.on('KITCHEN_ORDER_STARTED', (payload: any) => {
      const data = payload?.data || payload;
      setIsOrderReady(false);
      setCurrentOrder((prev: any) => ({
        ...(prev || {}),
        _id: data.orderId || prev?._id,
        orderNumber: data.orderNumber || prev?.orderNumber,
        kotNumber: data.kotNumber || prev?.kotNumber,
        status: 'preparing',
        prepTimeMinutes: data.prepTimeMinutes,
        expectedReadyAt: data.expectedReadyAt,
      }));
      if (data.expectedReadyAt) {
        const diff = Math.floor((new Date(data.expectedReadyAt).getTime() - Date.now()) / 1000);
        setRemainingSeconds(Math.max(0, diff));
      } else if (data.prepTimeMinutes) {
        setRemainingSeconds(Number(data.prepTimeMinutes) * 60);
      }
      setNotice(`Chef started preparing order #${data.kotNumber || data.orderNumber || ''}!`);
      setActiveTab('status');
    });

    qrSocket.on('ORDER_READY_ALARM', (payload: any) => {
      const data = payload?.data || payload;
      setIsOrderReady(true);
      setRemainingSeconds(0);
      setCurrentOrder((prev: any) => (prev ? { ...prev, status: 'ready' } : prev));
      setNotice(`Your order #${data.kotNumber || data.orderNumber || ''} is READY and being served to Table ${data.tableNumber || ''}!`);
      setActiveTab('status');
    });

    qrSocket.on('TABLE_PAYMENT_CAPTURED', (payload: any) => {
      const data = payload?.data || payload;
      setPaymentConfirmed(data);
      setNotice(`Payment of ₹${data.amount} confirmed via ${data.method || 'UPI'}!`);
      loadTableData();
    });

    return () => {
      qrSocket.disconnect();
    };
  }, [qrToken, loadTableData]);

  // Live 1-second cooking countdown timer
  useEffect(() => {
    if (remainingSeconds === null || remainingSeconds <= 0 || isOrderReady) return;
    const iv = setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(iv);
  }, [remainingSeconds, isOrderReady]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    menuItems.forEach((m) => set.add(m.category || 'Specials'));
    return ['All', ...Array.from(set)];
  }, [menuItems]);

  const filteredMenu = useMemo(() => {
    return menuItems.filter((m) => {
      if (m.isAvailable === false) return false;
      if (selectedCat !== 'All' && (m.category || 'Specials') !== selectedCat) return false;
      if (vegOnly && m.isVeg === false) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!m.name.toLowerCase().includes(q) && !(m.description || '').toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [menuItems, selectedCat, vegOnly, search]);

  const addToCart = (item: PublicMenuItem) => {
    const id = item._id || item.id || item.name;
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === id);
      if (existing) {
        return prev.map((c) => (c.menuItemId === id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [
        ...prev,
        {
          menuItemId: id,
          name: item.name,
          price: Number(item.price || 0),
          isVeg: item.isVeg !== false,
          quantity: 1,
        },
      ];
    });
  };

  const updateCartQty = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const updateCartNote = (menuItemId: string, notes: string) => {
    setCart((prev) => prev.map((c) => (c.menuItemId === menuItemId ? { ...c, notes } : c)));
  };

  const cartTotal = useMemo(() => cart.reduce((s, c) => s + c.price * c.quantity, 0), [cart]);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!customerName.trim()) {
      setError('Please enter your name to place the order.');
      return;
    }

    setSubmittingOrder(true);
    setError('');
    try {
      const res = await backendService.createPublicTableOrder(qrToken, {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || undefined,
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          quantity: c.quantity,
          notes: c.notes || undefined,
        })),
      });
      const ord = res?.order || res;
      setCurrentOrder(ord);
      setIsOrderReady(false);
      if (ord?.expectedReadyAt) {
        const diff = Math.floor((new Date(ord.expectedReadyAt).getTime() - Date.now()) / 1000);
        setRemainingSeconds(Math.max(0, diff));
      } else if (ord?.prepTimeMinutes) {
        setRemainingSeconds(Number(ord.prepTimeMinutes) * 60);
      }
      setCart([]);
      setNotice('Order sent directly to the kitchen! Cooking timer started.');
      setActiveTab('status');
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Could not place order. Please try again.'));
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handlePayUpi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!upiRef.trim()) {
      setError('Please enter the UPI Transaction ID / UTR reference.');
      return;
    }
    setPaying(true);
    setError('');
    try {
      const res = await backendService.payPublicTableBill(qrToken, {
        method: 'upi',
        transactionRef: upiRef.trim(),
      });
      setPaymentConfirmed(res);
      setNotice('UPI payment verified! Thank you for dining with us.');
      await loadTableData();
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Payment verification failed.'));
    } finally {
      setPaying(false);
    }
  };

  const handlePayRazorpay = async () => {
    const rzp = billDetails?.paymentOptions?.razorpay;
    if (!rzp?.orderId || !rzp?.keyId) {
      setError('Razorpay gateway is not configured for this outlet. Please use UPI payment.');
      return;
    }
    setPaying(true);
    setError('');

    const loadScript = () =>
      new Promise<boolean>((resolve) => {
        if ((window as any).Razorpay) return resolve(true);
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
      });

    const loaded = await loadScript();
    if (!loaded) {
      setPaying(false);
      setError('Unable to load Razorpay Checkout SDK.');
      return;
    }

    const options = {
      key: rzp.keyId,
      amount: rzp.amountPaise,
      currency: rzp.currency || 'INR',
      name: tenant?.name || 'Zestora Restaurant',
      description: `Table ${table?.tableNumber || ''} Bill Settlement`,
      order_id: rzp.orderId,
      handler: async (response: any) => {
        try {
          const res = await backendService.payPublicTableBill(qrToken, {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          setPaymentConfirmed(res);
          setNotice('Razorpay payment captured successfully!');
          await loadTableData();
        } catch (err: any) {
          setError(getApiErrorMessage(err, 'Razorpay signature verification failed.'));
        } finally {
          setPaying(false);
        }
      },
      modal: {
        ondismiss: () => setPaying(false),
      },
      theme: { color: '#10B981' },
    };

    const rzpObj = new (window as any).Razorpay(options);
    rzpObj.open();
  };

  if (loading) {
    return (
      <div className="min-vh-100 d-flex flex-column align-items-center justify-content-center p-4" style={{ backgroundColor: '#070D18', color: '#E2E8F0' }}>
        <div className="spinner-border text-success mb-3" role="status" />
        <div className="small fw-semibold">Loading Table Menu &amp; Live Kitchen Connection...</div>
      </div>
    );
  }

  return (
    <div
      className="min-vh-100 pb-5"
      style={{
        backgroundColor: '#070D18',
        color: '#E2E8F0',
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Top Restaurant & Table Header */}
      <header className="px-3 py-3 border-bottom border-secondary border-opacity-25 sticky-top" style={{ backgroundColor: '#0D1424', zIndex: 1020 }}>
        <div className="mx-auto d-flex align-items-center justify-content-between" style={{ maxWidth: '720px' }}>
          <div className="d-flex align-items-center gap-2">
            <div className="p-2 rounded-3 text-white" style={{ backgroundColor: '#4F46E5' }}>
              <BiDish size={22} />
            </div>
            <div>
              <div className="fw-bold text-white lh-1" style={{ fontSize: '15px' }}>
                {tenant?.name || outlet?.name || 'The Amber Oak Bistro'}
              </div>
              <div className="d-flex align-items-center gap-2 mt-1" style={{ fontSize: '11px', color: '#94A3B8' }}>
                <span className="badge rounded-pill px-2 py-0.5" style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#10B981' }}>
                  Table {table?.tableNumber || table?.name || qrToken.slice(0, 8)}
                </span>
                <span>&bull; {socketConnected ? 'Live Kitchen Connected' : 'Syncing'}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              loadTableData();
              if (activeTab === 'bill') loadBill();
            }}
            className="btn btn-sm rounded-pill text-white-50 border border-secondary border-opacity-25"
          >
            <BiRefresh size={16} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto mt-3 d-flex rounded-pill p-1" style={{ maxWidth: '720px', backgroundColor: '#070D18', border: '1px solid #1E293B' }}>
          <button
            type="button"
            onClick={() => setActiveTab('menu')}
            className="btn btn-sm flex-fill rounded-pill fw-semibold"
            style={{
              fontSize: '12px',
              backgroundColor: activeTab === 'menu' ? '#4F46E5' : 'transparent',
              color: activeTab === 'menu' ? '#fff' : '#94A3B8',
              border: 'none',
            }}
          >
            Menu ({cart.reduce((s, c) => s + c.quantity, 0)})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('status')}
            className="btn btn-sm flex-fill rounded-pill fw-semibold"
            style={{
              fontSize: '12px',
              backgroundColor: activeTab === 'status' ? '#10B981' : 'transparent',
              color: activeTab === 'status' ? '#fff' : '#94A3B8',
              border: 'none',
            }}
          >
            Live Order {isOrderReady ? '✓ Ready' : ''}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('bill');
              loadBill();
            }}
            className="btn btn-sm flex-fill rounded-pill fw-semibold"
            style={{
              fontSize: '12px',
              backgroundColor: activeTab === 'bill' ? '#F59E0B' : 'transparent',
              color: activeTab === 'bill' ? '#070D18' : '#94A3B8',
              border: 'none',
            }}
          >
            Bill &amp; Pay
          </button>
        </div>
      </header>

      <main className="mx-auto px-3 pt-3" style={{ maxWidth: '720px' }}>
        {notice && (
          <div className="alert alert-success border-0 py-2 small mb-3 d-flex align-items-center gap-2" style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#34D399' }}>
            <BiCheckCircle size={18} />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="alert alert-danger border-0 py-2 small mb-3" style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)', color: '#FCA5A5' }}>
            {error}
          </div>
        )}

        {/* TAB 1: MENU & CART */}
        {activeTab === 'menu' && (
          <>
            <div className="d-flex gap-2 mb-3 flex-wrap">
              <div className="input-group input-group-sm flex-grow-1">
                <span className="input-group-text border-secondary border-opacity-25 text-white-50" style={{ backgroundColor: '#0D1424' }}>
                  <BiSearch size={16} />
                </span>
                <input
                  type="text"
                  className="form-control text-white border-secondary border-opacity-25"
                  style={{ backgroundColor: '#0D1424' }}
                  placeholder="Search dishes..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <button
                type="button"
                onClick={() => setVegOnly(!vegOnly)}
                className={`btn btn-sm rounded-pill px-3 fw-semibold ${vegOnly ? 'btn-success text-white' : 'btn-outline-secondary text-white-50'}`}
              >
                Veg Only
              </button>
            </div>

            <div className="d-flex gap-2 overflow-x-auto pb-2 mb-3">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className="btn btn-sm rounded-pill text-nowrap px-3 fw-semibold"
                  style={{
                    fontSize: '12px',
                    backgroundColor: selectedCat === cat ? '#4F46E5' : '#0D1424',
                    color: selectedCat === cat ? '#fff' : '#94A3B8',
                    border: '1px solid #1E293B',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="d-flex flex-column gap-2.5 mb-4">
              {filteredMenu.length === 0 ? (
                <div className="p-4 rounded-4 text-center" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
                  No dishes found for this filter.
                </div>
              ) : (
                filteredMenu.map((item) => {
                  const id = item._id || item.id || item.name;
                  const inCart = cart.find((c) => c.menuItemId === id);
                  return (
                    <div
                      key={id}
                      className="p-3 rounded-4 d-flex justify-content-between align-items-center gap-3"
                      style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}
                    >
                      <div className="flex-grow-1">
                        <div className="d-flex align-items-center gap-2 mb-1">
                          <span
                            className="d-inline-block rounded-circle"
                            style={{
                              width: '9px',
                              height: '9px',
                              backgroundColor: item.isVeg !== false ? '#10B981' : '#EF4444',
                            }}
                          />
                          <span className="fw-bold text-white" style={{ fontSize: '14px' }}>{item.name}</span>
                        </div>
                        {item.description && (
                          <div style={{ fontSize: '11.5px', color: '#64748B' }}>{item.description}</div>
                        )}
                        <div className="mt-1 fw-bold" style={{ fontSize: '13.5px', color: '#34D399' }}>
                          ₹{item.price}
                          {item.prepTimeMinutes && (
                            <span className="ms-2 fw-normal" style={{ fontSize: '11px', color: '#94A3B8' }}>
                              &bull; ~{item.prepTimeMinutes}m prep
                            </span>
                          )}
                        </div>
                      </div>

                      {inCart ? (
                        <div className="d-flex align-items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateCartQty(id, -1)}
                            className="btn btn-sm rounded-circle text-white"
                            style={{ backgroundColor: '#1E293B', width: '30px', height: '30px', padding: 0 }}
                          >
                            <BiMinus />
                          </button>
                          <span className="fw-bold text-white">{inCart.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(id, 1)}
                            className="btn btn-sm rounded-circle text-white"
                            style={{ backgroundColor: '#4F46E5', width: '30px', height: '30px', padding: 0 }}
                          >
                            <BiPlus />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(item)}
                          className="btn btn-sm rounded-pill px-3 fw-semibold text-white"
                          style={{ backgroundColor: '#4F46E5', border: 'none' }}
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Cart Checkout Box */}
            {cart.length > 0 && (
              <form
                onSubmit={handleSubmitOrder}
                className="p-4 rounded-4 mb-4"
                style={{ backgroundColor: '#0D1424', border: '1.5px solid #4F46E5' }}
              >
                <h6 className="fw-bold text-white mb-3">Confirm Your Table Order ({cart.reduce((s, c) => s + c.quantity, 0)} Items)</h6>

                <div className="d-flex flex-column gap-2 mb-3">
                  {cart.map((c) => (
                    <div key={c.menuItemId} className="p-2 rounded-3" style={{ backgroundColor: '#070D18' }}>
                      <div className="d-flex justify-content-between small text-white fw-semibold mb-1">
                        <span>{c.quantity}x {c.name}</span>
                        <span>₹{c.price * c.quantity}</span>
                      </div>
                      <input
                        type="text"
                        className="form-control form-control-sm text-white border-0"
                        style={{ backgroundColor: '#131B2E', fontSize: '11px' }}
                        placeholder="Optional cooking note (e.g. less spicy)..."
                        value={c.notes || ''}
                        onChange={(e) => updateCartNote(c.menuItemId, e.target.value)}
                      />
                    </div>
                  ))}
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-12 col-sm-6">
                    <label className="small text-white-50 mb-1">Your Name *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm text-white border-secondary border-opacity-25"
                      style={{ backgroundColor: '#070D18' }}
                      placeholder="e.g. Aarav"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="small text-white-50 mb-1">Phone (Optional for WhatsApp updates)</label>
                    <input
                      type="tel"
                      className="form-control form-control-sm text-white border-secondary border-opacity-25"
                      style={{ backgroundColor: '#070D18' }}
                      placeholder="+91 9876543210"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                    />
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-center pt-2 border-top border-secondary border-opacity-25 mb-3">
                  <span className="fw-bold text-white">Order Subtotal</span>
                  <span className="fw-bold fs-5" style={{ color: '#10B981' }}>₹{cartTotal}</span>
                </div>

                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="btn w-100 py-2.5 rounded-3 fw-bold text-white"
                  style={{ backgroundColor: '#10B981', border: 'none' }}
                >
                  {submittingOrder ? 'Sending to Kitchen...' : 'Place Order & Start Kitchen Timer'}
                </button>
              </form>
            )}
          </>
        )}

        {/* TAB 2: LIVE KITCHEN TRACKER & READY STATUS */}
        {activeTab === 'status' && (
          <div className="p-4 rounded-4 mb-4" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
            {!currentOrder ? (
              <div className="text-center py-4">
                <BiDish size={42} className="text-white-50 mb-2" />
                <h6 className="fw-bold text-white">No Active Order Yet</h6>
                <p className="small text-white-50 mb-3">Browse the menu and place an order to see live kitchen timers.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('menu')}
                  className="btn btn-sm rounded-pill px-4 text-white fw-semibold"
                  style={{ backgroundColor: '#4F46E5' }}
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <div className="small text-white-50">
                      Order #{currentOrder.orderNumber || currentOrder.kotNumber || 'LIVE'}
                    </div>
                    <h4 className="fw-bold text-white mb-0">
                      {isOrderReady ? 'Your Order is Ready!' : 'Cooking in Kitchen'}
                    </h4>
                  </div>
                  <span
                    className="badge rounded-pill px-3 py-1.5 fw-bold"
                    style={{
                      backgroundColor: isOrderReady ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                      color: isOrderReady ? '#10B981' : '#F59E0B',
                    }}
                  >
                    {isOrderReady ? 'READY TO SERVE' : 'IN PREP'}
                  </span>
                </div>

                {/* Live Cooking Countdown Timer */}
                {!isOrderReady && remainingSeconds !== null && (
                  <div className="p-4 rounded-4 text-center mb-3" style={{ backgroundColor: '#070D18', border: '1px solid #1E293B' }}>
                    <div className="small text-white-50 mb-1 d-flex align-items-center justify-content-center gap-1">
                      <BiTimeFive /> ESTIMATED PREP REMAINING
                    </div>
                    <div className="fw-black font-monospace" style={{ fontSize: '44px', color: '#34D399' }}>
                      {formatCountdown(remainingSeconds)}
                    </div>
                  </div>
                )}

                {isOrderReady && (
                  <div className="p-4 rounded-4 text-center mb-3" style={{ backgroundColor: 'rgba(16, 185, 129, 0.12)', border: '1.5px solid #10B981' }}>
                    <BiBell size={36} style={{ color: '#10B981' }} className="mb-2" />
                    <div className="fw-bold text-white fs-5">Order Ready Alarm Triggered!</div>
                    <div className="small text-white-50">Your captain has been notified and is bringing your dishes to Table {table?.tableNumber}.</div>
                  </div>
                )}

                {Array.isArray(currentOrder.items) && currentOrder.items.length > 0 && (
                  <div className="mt-3 pt-3 border-top border-secondary border-opacity-25">
                    <div className="small fw-bold text-white-50 mb-2">ORDERED ITEMS</div>
                    {currentOrder.items.map((it: any, idx: number) => (
                      <div key={idx} className="d-flex justify-content-between small py-1 text-white">
                        <span>{it.quantity}x {it.name || it.menuItemId?.name || 'Dish'}</span>
                        <span className="font-monospace">₹{(it.price || 0) * (it.quantity || 1)}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="d-flex gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('menu')}
                    className="btn btn-sm flex-fill text-white fw-semibold"
                    style={{ backgroundColor: '#131B2E', border: '1px solid #23314E' }}
                  >
                    + Add More Items
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('bill');
                      loadBill();
                    }}
                    className="btn btn-sm flex-fill text-dark fw-bold"
                    style={{ backgroundColor: '#F59E0B', border: 'none' }}
                  >
                    View Bill &amp; Pay
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: BILL & UPI / RAZORPAY SETTLEMENT */}
        {activeTab === 'bill' && (
          <div className="p-4 rounded-4 mb-4" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
            {paymentConfirmed ? (
              <div className="text-center py-4">
                <BiCheckCircle size={54} style={{ color: '#10B981' }} className="mb-3" />
                <h4 className="fw-bold text-white mb-1">Bill Settled!</h4>
                <p className="small text-white-50 mb-3">
                  Table {table?.tableNumber} payment confirmed. Thank you for dining with us!
                </p>
                {paymentConfirmed.billNumber && (
                  <div className="badge bg-dark px-3 py-2 font-monospace mb-3">
                    Receipt: {paymentConfirmed.billNumber}
                  </div>
                )}
              </div>
            ) : !billDetails && !currentBill ? (
              <div className="text-center py-4">
                <BiReceipt size={42} className="text-white-50 mb-2" />
                <h6 className="fw-bold text-white">No Open Bill Found</h6>
                <p className="small text-white-50 mb-3">Place an order or ask your captain to generate the table bill.</p>
                <button
                  type="button"
                  onClick={loadBill}
                  className="btn btn-sm rounded-pill px-4 text-white"
                  style={{ backgroundColor: '#4F46E5' }}
                >
                  Refresh Bill
                </button>
              </div>
            ) : (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-secondary border-opacity-25">
                  <div>
                    <div className="small text-white-50">Table {billDetails?.tableNumber || table?.tableNumber}</div>
                    <h5 className="fw-bold text-white mb-0">
                      Bill #{billDetails?.bill?.billNumber || currentBill?.billNumber || 'OPEN'}
                    </h5>
                  </div>
                  <div className="text-end">
                    <div className="small text-white-50">Amount Due</div>
                    <div className="fw-black fs-4" style={{ color: '#10B981' }}>
                      ₹{Number(billDetails?.amountDue ?? currentBill?.grandTotal ?? 0).toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* UPI QR & Link */}
                {billDetails?.paymentOptions?.upiUri && (
                  <div className="p-3 rounded-4 text-center mb-3" style={{ backgroundColor: '#070D18', border: '1px solid #1E293B' }}>
                    <div className="small fw-bold text-white mb-2 d-flex align-items-center justify-content-center gap-1">
                      <BiQrScan style={{ color: '#10B981' }} /> Scan to Pay via Any UPI App
                    </div>
                    <div className="d-inline-block p-2 bg-white rounded-3 mb-2">
                      <QRCodeSVG value={billDetails.paymentOptions.upiUri} size={160} />
                    </div>
                    <div className="small text-white-50 mb-2">
                      Merchant UPI: <strong className="text-white">{billDetails.paymentOptions.merchantUpiId}</strong>
                    </div>
                    <a
                      href={billDetails.paymentOptions.upiUri}
                      className="btn btn-sm btn-outline-success rounded-pill px-3"
                    >
                      Open UPI App
                    </a>
                  </div>
                )}

                {/* Confirm UPI Ref */}
                <form onSubmit={handlePayUpi} className="mb-3">
                  <label className="small text-white-50 mb-1">UPI Transaction Reference / UTR</label>
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control text-white border-secondary border-opacity-25"
                      style={{ backgroundColor: '#070D18' }}
                      placeholder="Enter 12-digit UTR / Ref ID"
                      value={upiRef}
                      onChange={(e) => setUpiRef(e.target.value)}
                      required
                    />
                    <button type="submit" disabled={paying} className="btn btn-success fw-semibold">
                      {paying ? 'Verifying...' : 'Confirm UPI Payment'}
                    </button>
                  </div>
                </form>

                {/* Razorpay Checkout Option */}
                {billDetails?.paymentOptions?.razorpay?.orderId && (
                  <button
                    type="button"
                    disabled={paying}
                    onClick={handlePayRazorpay}
                    className="btn w-100 py-2.5 rounded-3 fw-bold text-white d-flex align-items-center justify-content-center gap-2"
                    style={{ backgroundColor: '#4F46E5', border: 'none' }}
                  >
                    <BiCreditCard size={18} />
                    <span>Pay Securely with Razorpay</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

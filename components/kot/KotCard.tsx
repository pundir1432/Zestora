'use client';

import React, { useState, useEffect } from 'react';
import { Order, OrderStatus } from '@/types/order';
import { BiTime, BiCheck, BiRightArrowAlt, BiPrinter } from 'react-icons/bi';
import { formatTime } from '@/utils/formatters';

export interface KitchenTimerInfo {
  running?: boolean;
  elapsedSeconds?: number;
  remainingSeconds?: number;
  isOverdue?: boolean;
  overdueSeconds?: number;
  prepTimeMinutes?: number;
  expectedReadyAt?: string;
}

interface KotCardProps {
  order: Order & { timer?: KitchenTimerInfo; kotNumber?: string };
  onUpdateStatus: (orderId: string, newStatus: OrderStatus) => void;
  onPrintKot: (order: Order) => void;
}

function formatSecondsMMSS(totalSec: number): string {
  const abs = Math.max(0, Math.floor(Math.abs(totalSec)));
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const KotCard: React.FC<KotCardProps> = ({
  order,
  onUpdateStatus,
  onPrintKot,
}) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!order.timer?.running && order.orderStatus !== 'Preparing') return;
    const iv = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(iv);
  }, [order.timer?.running, order.orderStatus]);

  const elapsed = order.elapsedMinutes || 5;
  const serverRemaining = order.timer?.remainingSeconds;
  const expectedReadyAtMs = order.timer?.expectedReadyAt ? new Date(order.timer.expectedReadyAt).getTime() : null;

  let liveRemainingSec: number | null = null;
  if (expectedReadyAtMs && !isNaN(expectedReadyAtMs)) {
    liveRemainingSec = Math.floor((expectedReadyAtMs - Date.now()) / 1000);
  } else if (typeof serverRemaining === 'number') {
    liveRemainingSec = serverRemaining - tick;
  }

  const isOverdue =
    order.timer?.isOverdue || (liveRemainingSec !== null && liveRemainingSec < 0);

  let timerColor = 'badge-soft-success';
  if (isOverdue || elapsed >= 20) {
    timerColor = 'badge-soft-danger text-danger fw-bold';
  } else if ((liveRemainingSec !== null && liveRemainingSec <= 180) || elapsed >= 10) {
    timerColor = 'badge-soft-warning text-warning fw-bold';
  }

  return (
    <div className="card border-subtle shadow-sm h-100 rounded-3 overflow-hidden d-flex flex-column bg-white">
      {/* KOT Card Header */}
      <div 
        className="p-3 border-bottom border-subtle d-flex align-items-center justify-content-between"
        style={{
          backgroundColor: order.orderStatus === 'Preparing' 
            ? 'rgba(244, 123, 53, 0.08)' 
            : order.orderStatus === 'Ready'
            ? 'rgba(22, 163, 106, 0.08)'
            : '#f8fafc',
        }}
      >
        <div>
          <span className="fw-bolder fs-6 text-navy">#{order.orderNumber}</span>
          <div className="d-flex align-items-center gap-2 mt-1">
            <span className="badge badge-soft-brand" style={{ fontSize: '10px' }}>
              {order.orderType}
            </span>
            {order.tableNumber && (
              <span className="badge bg-dark text-white" style={{ fontSize: '10px' }}>
                {order.tableNumber}
              </span>
            )}
          </div>
        </div>

        <div className="text-end">
          <span className={`badge rounded-pill ${timerColor} d-inline-flex align-items-center gap-1`} style={{ fontSize: '11px' }}>
            <BiTime size={13} />{' '}
            {liveRemainingSec !== null && order.orderStatus === 'Preparing'
              ? liveRemainingSec < 0
                ? `+${formatSecondsMMSS(liveRemainingSec)} OVERDUE`
                : `${formatSecondsMMSS(liveRemainingSec)} left`
              : `${elapsed}m ago`}
          </span>
          <div className="text-muted-custom small mt-1" style={{ fontSize: '11px' }} suppressHydrationWarning>
            {order.kotNumber ? `${order.kotNumber} • ` : ''}
            {formatTime(order.createdAt)}
          </div>
        </div>
      </div>

      {/* Ordered Items List */}
      <div className="p-3 flex-grow-1 overflow-y-auto" style={{ maxHeight: '240px' }}>
        <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
          {order.items.map((item, idx) => (
            <li key={idx} className="d-flex align-items-start justify-content-between pb-2 border-bottom border-subtle">
              <div className="d-flex align-items-start gap-2">
                <span className={`food-type-icon mt-1 ${item.isVeg ? 'veg' : 'non-veg'}`} />
                <div>
                  <span className="fw-semibold text-navy small">{item.name}</span>
                  {item.variantName && (
                    <div className="text-muted-custom" style={{ fontSize: '11px' }}>
                      ({item.variantName})
                    </div>
                  )}
                </div>
              </div>
              <span className="badge bg-secondary rounded-pill px-2 py-1 fw-bold fs-6">
                x{item.quantity}
              </span>
            </li>
          ))}
        </ul>

        {order.specialInstructions && (
          <div className="alert alert-warning p-2 mt-2 mb-0 rounded-2 small d-flex align-items-center gap-1">
            <strong className="flex-shrink-0">Note:</strong>
            <span className="text-truncate">{order.specialInstructions}</span>
          </div>
        )}
      </div>

      {/* KOT Card Footer Actions */}
      <div className="p-2 border-top border-subtle bg-surface d-flex align-items-center justify-content-between gap-2">
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary p-1"
          onClick={() => onPrintKot(order)}
          title="Print KOT Slip"
        >
          <BiPrinter size={18} />
        </button>

        <div className="d-flex gap-1 flex-grow-1 justify-content-end">
          {order.orderStatus === 'New' && (
            <button
              type="button"
              className="btn btn-sm btn-brand flex-grow-1 d-flex align-items-center justify-content-center gap-1"
              onClick={() => onUpdateStatus(order.id, 'Preparing')}
            >
              <span>Start Prep</span>
              <BiRightArrowAlt size={16} />
            </button>
          )}

          {order.orderStatus === 'Accepted' && (
            <button
              type="button"
              className="btn btn-sm btn-brand flex-grow-1 d-flex align-items-center justify-content-center gap-1"
              onClick={() => onUpdateStatus(order.id, 'Preparing')}
            >
              <span>Start Prep</span>
              <BiRightArrowAlt size={16} />
            </button>
          )}

          {order.orderStatus === 'Preparing' && (
            <button
              type="button"
              className="btn btn-sm btn-success flex-grow-1 d-flex align-items-center justify-content-center gap-1"
              onClick={() => onUpdateStatus(order.id, 'Ready')}
            >
              <BiCheck size={16} />
              <span>Mark Ready</span>
            </button>
          )}

          {order.orderStatus === 'Ready' && (
            <button
              type="button"
              className="btn btn-sm btn-outline-success flex-grow-1 d-flex align-items-center justify-content-center gap-1"
              onClick={() => onUpdateStatus(order.id, 'Completed')}
            >
              <BiCheck size={16} />
              <span>Served / Done</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};


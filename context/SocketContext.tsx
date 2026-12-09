'use client';

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { SOCKET_URL, getAccessToken, forceLogoutAndRedirect } from '@/lib/api';
import { backendService } from '@/lib/backendService';

export interface LiveKitchenOrderEvent {
  orderId: string;
  orderNumber?: string;
  kotNumber?: string;
  tableNumber?: string;
  prepTimeMinutes?: number;
  kitchenStartedAt?: string;
  expectedReadyAt?: string;
}

export interface RingingAlarmItem {
  id: string; // alarmId or orderId
  orderId: string;
  orderNumber?: string;
  kotNumber?: string;
  tableNumber?: string;
  playAlarm?: boolean;
  receivedAt: string;
}

export interface TablePaymentCapturedEvent {
  tableId: string;
  tableNumber?: string;
  billNumber?: string;
  amount?: number;
  method?: string;
  billStatus?: string;
  receivedAt: string;
}

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  socketRooms: string[];
  activeOutletId: string | null;
  joinOutlet: (outletId: string) => void;
  leaveOutlet: (outletId: string) => void;

  // Live Kitchen & Alarm state
  liveStartedOrders: Record<string, LiveKitchenOrderEvent>;
  ringingAlarms: RingingAlarmItem[];
  lastPaymentEvent: TablePaymentCapturedEvent | null;
  eventTick: number; // Increments on any socket update so pages can auto-refetch

  // Audio controls & actions
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  acknowledgeAlarm: (alarmId: string, markServed?: boolean) => Promise<void>;
  refreshAlarms: (outletId?: string) => Promise<void>;
  playAlarmBeep: () => void;
  reconnectSocket: () => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const socketRef = useRef<Socket | null>(null);
  const [socketState, setSocketState] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [socketRooms, setSocketRooms] = useState<string[]>([]);
  const [activeOutletId, setActiveOutletId] = useState<string | null>(null);
  const [liveStartedOrders, setLiveStartedOrders] = useState<Record<string, LiveKitchenOrderEvent>>({});
  const [ringingAlarms, setRingingAlarms] = useState<RingingAlarmItem[]>([]);
  const [lastPaymentEvent, setLastPaymentEvent] = useState<TablePaymentCapturedEvent | null>(null);
  const [eventTick, setEventTick] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [connectAttempt, setConnectAttempt] = useState(0);

  const playAlarmBeep = useCallback(() => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(784, now); // G5
      osc1.frequency.setValueAtTime(1046.5, now + 0.14); // C6
      gain1.gain.setValueAtTime(0.28, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.55);
    } catch {
      // Ignore browser autoplay restrictions until user interaction
    }
  }, [soundEnabled]);

  // Repeat alarm sound every 4 seconds while unacknowledged alarms are ringing
  useEffect(() => {
    if (ringingAlarms.length === 0 || !soundEnabled) return;
    playAlarmBeep();
    const interval = setInterval(() => {
      playAlarmBeep();
    }, 4500);
    return () => clearInterval(interval);
  }, [ringingAlarms.length, soundEnabled, playAlarmBeep]);

  const refreshAlarms = useCallback(async (outletId?: string) => {
    const token = getAccessToken();
    if (!token) return;
    try {
      const data = await backendService.getKitchenAlarms(outletId || activeOutletId || undefined);
      const list = Array.isArray(data) ? data : data?.alarms || [];
      const mapped: RingingAlarmItem[] = list.map((a: any) => ({
        id: a._id || a.id || a.orderId,
        orderId: a.orderId?._id || a.orderId || a._id || a.id,
        orderNumber: a.orderNumber || a.orderId?.orderNumber,
        kotNumber: a.kotNumber || a.orderId?.kotNumber,
        tableNumber: a.tableNumber || a.tableId?.tableNumber,
        playAlarm: true,
        receivedAt: a.createdAt || new Date().toISOString(),
      }));
      setRingingAlarms(mapped);
    } catch {
      // Backend might be offline or endpoint empty
    }
  }, [activeOutletId]);

  const setupSocket = useCallback(() => {
    const token = getAccessToken();
    if (!token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocketState(null);
        setIsConnected(false);
      }
      return;
    }

    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    const realm =
      typeof window !== 'undefined' && localStorage.getItem('zestora_auth_realm') === 'platform'
        ? 'platform'
        : 'tenant';

    const socket = io(SOCKET_URL, {
      auth: { token, realm },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;
    setSocketState(socket);

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('socket:ready', (payload: any) => {
      setIsConnected(true);
      const rooms = payload?.rooms || payload?.data?.rooms || [];
      if (Array.isArray(rooms)) {
        setSocketRooms(rooms);
      }
      refreshAlarms();
    });

    socket.on('KITCHEN_ORDER_STARTED', (payload: any) => {
      const data: LiveKitchenOrderEvent = payload?.data || payload;
      if (data?.orderId) {
        setLiveStartedOrders((prev) => ({
          ...prev,
          [data.orderId]: data,
        }));
      }
      setEventTick((t) => t + 1);
    });

    socket.on('ORDER_READY_ALARM', (payload: any) => {
      const data = payload?.data || payload;
      const alarmItem: RingingAlarmItem = {
        id: data?.alarmId || data?._id || data?.id || data?.orderId,
        orderId: data?.orderId,
        orderNumber: data?.orderNumber,
        kotNumber: data?.kotNumber,
        tableNumber: data?.tableNumber,
        playAlarm: data?.playAlarm !== false,
        receivedAt: new Date().toISOString(),
      };
      setRingingAlarms((prev) => {
        const exists = prev.some((a) => a.orderId === alarmItem.orderId || a.id === alarmItem.id);
        if (exists) return prev;
        return [alarmItem, ...prev];
      });
      if (alarmItem.playAlarm) {
        playAlarmBeep();
      }
      setEventTick((t) => t + 1);
    });

    socket.on('ALARM_ACKNOWLEDGED', (payload: any) => {
      const data = payload?.data || payload;
      setRingingAlarms((prev) =>
        prev.filter(
          (a) =>
            a.orderId !== data?.orderId &&
            a.id !== data?.alarmId &&
            a.id !== data?.orderId &&
            (!data?.tableNumber || a.tableNumber !== data.tableNumber)
        )
      );
      setEventTick((t) => t + 1);
    });

    socket.on('TABLE_PAYMENT_CAPTURED', (payload: any) => {
      const data = payload?.data || payload;
      setLastPaymentEvent({
        ...data,
        receivedAt: new Date().toISOString(),
      });
      setEventTick((t) => t + 1);
    });

    socket.on('FORCE_LOGOUT', () => {
      socket.disconnect();
      forceLogoutAndRedirect();
    });
  }, [playAlarmBeep, refreshAlarms]);

  useEffect(() => {
    setupSocket();

    const handleAuthChange = () => {
      setConnectAttempt((c) => c + 1);
    };
    const handleForceLogout = () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setIsConnected(false);
      setRingingAlarms([]);
    };

    window.addEventListener('zestora:auth-changed', handleAuthChange);
    window.addEventListener('zestora:force-logout', handleForceLogout);

    return () => {
      window.removeEventListener('zestora:auth-changed', handleAuthChange);
      window.removeEventListener('zestora:force-logout', handleForceLogout);
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [connectAttempt, setupSocket]);

  const joinOutlet = useCallback((outletId: string) => {
    if (!outletId) return;
    if (activeOutletId && activeOutletId !== outletId && socketRef.current?.connected) {
      socketRef.current.emit('leave:outlet', activeOutletId);
    }
    setActiveOutletId(outletId);
    if (socketRef.current?.connected) {
      socketRef.current.emit('join:outlet', outletId);
    }
  }, [activeOutletId]);

  const leaveOutlet = useCallback((outletId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('leave:outlet', outletId);
    }
    if (activeOutletId === outletId) {
      setActiveOutletId(null);
    }
  }, [activeOutletId]);

  const acknowledgeAlarm = useCallback(async (alarmId: string, markServed = false) => {
    try {
      await backendService.acknowledgeKitchenAlarm(alarmId, markServed);
    } catch {
      // Even if offline or already acked, clear local ringing state
    } finally {
      setRingingAlarms((prev) => prev.filter((a) => a.id !== alarmId && a.orderId !== alarmId));
      setEventTick((t) => t + 1);
    }
  }, []);

  const reconnectSocket = useCallback(() => {
    setConnectAttempt((c) => c + 1);
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket: socketState,
        isConnected,
        socketRooms,
        activeOutletId,
        joinOutlet,
        leaveOutlet,
        liveStartedOrders,
        ringingAlarms,
        lastPaymentEvent,
        eventTick,
        soundEnabled,
        setSoundEnabled,
        acknowledgeAlarm,
        refreshAlarms,
        playAlarmBeep,
        reconnectSocket,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return ctx;
};

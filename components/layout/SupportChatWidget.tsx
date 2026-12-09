'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { backendService } from '@/lib/backendService';
import { getAccessToken, isValidObjectId } from '@/lib/api';
import {
  BiMessageRoundedDots,
  BiX,
  BiSend,
  BiCheck,
  BiCheckDouble,
  BiSupport,
} from 'react-icons/bi';

export interface SupportChatMessage {
  id: string;
  _id?: string;
  tenantId?: string;
  conversationId?: string;
  senderRole: 'owner' | 'admin' | 'super_admin' | string;
  senderName?: string;
  senderEmail?: string;
  text: string;
  createdAt?: string;
  readByTenant?: boolean;
  readBySuperAdmin?: boolean;
}

function playSupportChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(659.25, now); // E5
    osc.frequency.setValueAtTime(880, now + 0.12); // A5
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.42);
  } catch {
    // Ignore Web Audio autoplay blocks prior to user gesture
  }
}

function formatMessageTime(iso?: string): string {
  if (!iso) return 'Just now';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const SupportChatWidget: React.FC = () => {
  const { user, isAuthenticated, authRealm, currentRestaurant } = useAuth();
  const { socket, isConnected } = useSocket();

  const [mounted, setMounted] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<SupportChatMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isAdminTyping, setIsAdminTyping] = useState(false);
  const [chatError, setChatError] = useState('');
  const [toastBanner, setToastBanner] = useState<{ text: string; senderName?: string } | null>(null);
  const [resolvedTenantId, setResolvedTenantId] = useState<string>('');
  const [conversationId, setConversationId] = useState<string>('');

  const isOpenRef = useRef(isOpen);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adminTypingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingEmittedRef = useRef(false);
  const seenMsgIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    setMounted(true);
    setHasToken(!!getAccessToken());
    const syncToken = () => setHasToken(!!getAccessToken());
    window.addEventListener('zestora:auth-changed', syncToken);
    window.addEventListener('zestora:force-logout', syncToken);
    return () => {
      window.removeEventListener('zestora:auth-changed', syncToken);
      window.removeEventListener('zestora:force-logout', syncToken);
    };
  }, [isAuthenticated]);

  const rawBackendRole = (
    user?.backendRole ||
    (user?.role === 'restaurant_owner' ? 'owner' : user?.roleTitle || '')
  ).toLowerCase();

  const isEligible =
    mounted &&
    hasToken &&
    isAuthenticated &&
    authRealm !== 'platform' &&
    (rawBackendRole === 'owner' || rawBackendRole === 'admin' || user?.role === 'restaurant_owner');

  const senderRole: 'owner' | 'admin' = rawBackendRole === 'admin' ? 'admin' : 'owner';

  const activeTenantId =
    resolvedTenantId ||
    user?.tenantId ||
    (isValidObjectId(user?.restaurantId) ? user!.restaurantId! : '') ||
    (isValidObjectId(currentRestaurant?.id) ? currentRestaurant.id : '');

  const activeConversationId = conversationId || (activeTenantId ? `tenant_${activeTenantId}` : '');

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 40);
  }, []);

  const emitReadReceipt = useCallback(
    (tId?: string, convId?: string) => {
      const targetTenantId = tId || activeTenantId;
      if (!socket || !socket.connected || !targetTenantId || !user?.id) return;
      socket.emit('chat:read', {
        tenantId: targetTenantId,
        conversationId: convId || conversationId || `tenant_${targetTenantId}`,
        readerRole: senderRole,
        readerId: user.id,
      });
    },
    [socket, activeTenantId, conversationId, senderRole, user?.id]
  );

  const appendDedupedMessage = useCallback((rawMsg: any) => {
    if (!rawMsg) return;
    const msgId = String(rawMsg.id || rawMsg._id || '');
    if (!msgId || seenMsgIdsRef.current.has(msgId)) return;
    seenMsgIdsRef.current.add(msgId);

    const normalized: SupportChatMessage = {
      id: msgId,
      _id: rawMsg._id || msgId,
      tenantId: rawMsg.tenantId,
      conversationId: rawMsg.conversationId,
      senderRole: rawMsg.senderRole || 'owner',
      senderName: rawMsg.senderName,
      senderEmail: rawMsg.senderEmail,
      text: rawMsg.text || '',
      createdAt: rawMsg.createdAt || new Date().toISOString(),
      readByTenant: !!rawMsg.readByTenant,
      readBySuperAdmin: !!rawMsg.readBySuperAdmin,
    };

    setMessages((prev) => {
      if (prev.some((m) => m.id === msgId || (m._id && m._id === msgId))) {
        return prev;
      }
      return [...prev, normalized];
    });
  }, []);

  // Hydrate initial chat history via GET /api/chat/messages
  const hydrateHistory = useCallback(async () => {
    if (!isEligible) return;
    setLoadingHistory(true);
    setChatError('');
    try {
      const raw = await backendService.getChatMessages();
      const payload = raw?.data && !raw?.messages ? raw.data : raw;
      const list: any[] = Array.isArray(payload?.messages) ? payload.messages : [];
      if (payload?.tenantId) setResolvedTenantId(String(payload.tenantId));
      if (payload?.conversationId) setConversationId(String(payload.conversationId));

      const mapped: SupportChatMessage[] = list.map((m: any) => ({
        id: String(m.id || m._id),
        _id: m._id || m.id,
        tenantId: m.tenantId,
        conversationId: m.conversationId,
        senderRole: m.senderRole || 'owner',
        senderName: m.senderName,
        senderEmail: m.senderEmail,
        text: m.text || '',
        createdAt: m.createdAt,
        readByTenant: !!m.readByTenant,
        readBySuperAdmin: !!m.readBySuperAdmin,
      }));
      seenMsgIdsRef.current = new Set(mapped.map((m) => m.id));
      setMessages(mapped);

      const initialUnread = mapped.filter(
        (m) => m.senderRole === 'super_admin' && !m.readByTenant
      ).length;
      setUnreadCount(initialUnread);
    } catch {
      // Keep UI functional even if chat endpoint has no messages yet
    } finally {
      setLoadingHistory(false);
    }
  }, [isEligible]);

  useEffect(() => {
    if (isEligible) {
      hydrateHistory();
    } else {
      seenMsgIdsRef.current.clear();
      setMessages([]);
      setUnreadCount(0);
    }
  }, [isEligible, hydrateHistory]);

  // Listen to real-time Socket.IO chat events
  useEffect(() => {
    if (!socket || !isEligible) return;

    const handleIncomingMessage = (rawMsg: any) => {
      const msg = rawMsg?.data && !rawMsg?.text ? rawMsg.data : rawMsg;
      const msgId = String(msg?.id || msg?._id || '');
      if (!msgId || seenMsgIdsRef.current.has(msgId)) return;
      seenMsgIdsRef.current.add(msgId);

      if (msg.tenantId && !resolvedTenantId) {
        setResolvedTenantId(String(msg.tenantId));
      }
      if (msg.conversationId && !conversationId) {
        setConversationId(String(msg.conversationId));
      }

      setMessages((prev) => {
        if (prev.some((m) => m.id === msgId || (m._id && m._id === msgId))) {
          return prev;
        }
        return [
          ...prev,
          {
            id: msgId,
            _id: msg._id || msgId,
            tenantId: msg.tenantId,
            conversationId: msg.conversationId,
            senderRole: msg.senderRole || 'owner',
            senderName: msg.senderName,
            senderEmail: msg.senderEmail,
            text: msg.text || '',
            createdAt: msg.createdAt || new Date().toISOString(),
            readByTenant: isOpenRef.current ? true : !!msg.readByTenant,
            readBySuperAdmin: !!msg.readBySuperAdmin,
          },
        ];
      });

      if (msg.senderRole === 'super_admin') {
        setIsAdminTyping(false);

        if (isOpenRef.current) {
          emitReadReceipt(msg.tenantId, msg.conversationId);
          scrollToBottom();
        } else {
          setUnreadCount((c) => c + 1);
          setToastBanner({
            senderName: msg.senderName || 'Super Admin',
            text: msg.text || 'Sent a new reply',
          });
          if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
          toastTimeoutRef.current = setTimeout(() => setToastBanner(null), 7000);

          playSupportChime();

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            try {
              const notif = new Notification('New Reply from Super Admin', {
                body: msg.text || 'You have a new support message.',
              });
              notif.onclick = () => {
                window.focus();
                setIsOpen(true);
              };
            } catch {
              // Ignore restricted notification contexts
            }
          }
        }
      } else if (isOpenRef.current) {
        scrollToBottom();
      }
    };

    const handleTyping = (payload: any) => {
      if (payload?.senderRole && payload.senderRole !== 'super_admin') return;
      if (payload?.isTyping === false) {
        setIsAdminTyping(false);
        return;
      }
      setIsAdminTyping(true);
      if (adminTypingTimeoutRef.current) clearTimeout(adminTypingTimeoutRef.current);
      adminTypingTimeoutRef.current = setTimeout(() => setIsAdminTyping(false), 5000);
    };

    const handleStopTyping = (payload: any) => {
      if (payload?.senderRole && payload.senderRole !== 'super_admin') return;
      setIsAdminTyping(false);
      if (adminTypingTimeoutRef.current) clearTimeout(adminTypingTimeoutRef.current);
    };

    const handleRead = (payload: any) => {
      if (payload?.readerRole === 'super_admin') {
        setMessages((prev) =>
          prev.map((m) =>
            m.senderRole !== 'super_admin' ? { ...m, readBySuperAdmin: true } : m
          )
        );
      }
    };

    socket.on('chat:message', handleIncomingMessage);
    socket.on('chat:typing', handleTyping);
    socket.on('chat:stop_typing', handleStopTyping);
    socket.on('chat:read', handleRead);

    return () => {
      socket.off('chat:message', handleIncomingMessage);
      socket.off('chat:typing', handleTyping);
      socket.off('chat:stop_typing', handleStopTyping);
      socket.off('chat:read', handleRead);
    };
  }, [socket, isEligible, resolvedTenantId, conversationId, emitReadReceipt, scrollToBottom]);

  const emitStopTyping = useCallback(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (isTypingEmittedRef.current && socket && socket.connected && activeTenantId) {
      socket.emit('chat:stop_typing', {
        tenantId: activeTenantId,
        isTyping: false,
      });
    }
    isTypingEmittedRef.current = false;
  }, [socket, activeTenantId]);

  const handleOpenDrawer = () => {
    setIsOpen(true);
    setToastBanner(null);
    setUnreadCount(0);
    setMessages((prev) =>
      prev.map((m) => (m.senderRole === 'super_admin' ? { ...m, readByTenant: true } : m))
    );
    emitReadReceipt();
    scrollToBottom();

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      Notification.requestPermission().catch(() => {});
    }
  };

  useEffect(() => {
    if (isOpen && isConnected && unreadCount > 0) {
      setUnreadCount(0);
      emitReadReceipt();
    }
  }, [isOpen, isConnected, unreadCount, emitReadReceipt]);

  const handleInputChange = (val: string) => {
    setInputText(val);
    if (!socket || !socket.connected || !activeTenantId) return;

    if (val.trim().length > 0) {
      if (!isTypingEmittedRef.current) {
        socket.emit('chat:typing', {
          tenantId: activeTenantId,
          isTyping: true,
        });
        isTypingEmittedRef.current = true;
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        emitStopTyping();
      }, 2200);
    } else {
      emitStopTyping();
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || !user || !activeTenantId) return;
    if (!socket || !socket.connected) {
      setChatError('Support socket is currently disconnected. Retrying...');
      return;
    }

    setChatError('');
    setSending(true);

    socket.emit(
      'chat:send',
      {
        tenantId: activeTenantId,
        senderRole,
        senderName: user.name,
        senderEmail: user.email,
        text: trimmed,
      },
      (ack?: { success?: boolean; error?: string; message?: any }) => {
        setSending(false);
        if (ack?.success) {
          setInputText('');
          emitStopTyping();
          if (ack.message) {
            appendDedupedMessage(ack.message);
          }
          scrollToBottom();
        } else {
          setChatError(ack?.error || 'Failed to send support message.');
        }
      }
    );
  };

  if (!isEligible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 1080,
      }}
    >
      {/* Clickable In-App Toast Banner when Drawer Closed */}
      {!isOpen && toastBanner && (
        <div
          role="button"
          tabIndex={0}
          onClick={handleOpenDrawer}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') handleOpenDrawer();
          }}
          className="mb-2 p-3 rounded-4 shadow-lg"
          style={{
            width: 'min(340px, calc(100vw - 32px))',
            backgroundColor: '#0D1424',
            border: '1px solid #4F46E5',
            color: '#F8FAFC',
            cursor: 'pointer',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.55)',
          }}
        >
          <div className="d-flex align-items-start justify-content-between gap-2">
            <div className="d-flex align-items-center gap-2">
              <span
                className="d-inline-block rounded-circle"
                style={{ width: '8px', height: '8px', backgroundColor: '#10B981' }}
              />
              <span className="fw-bold" style={{ fontSize: '12px', color: '#A5B4FC' }}>
                {toastBanner.senderName || 'Super Admin'} replied
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setToastBanner(null);
              }}
              className="btn btn-sm p-0 border-0 bg-transparent text-secondary"
              aria-label="Dismiss notification"
            >
              <BiX size={16} />
            </button>
          </div>
          <div
            className="mt-1 text-truncate"
            style={{ fontSize: '12.5px', color: '#E2E8F0' }}
          >
            {toastBanner.text}
          </div>
          <div style={{ fontSize: '10.5px', color: '#64748B' }} className="mt-1">
            Click to open support chat
          </div>
        </div>
      )}

      {/* Slide-Up Dark Chat Drawer (w-96 h-[500px]) */}
      {isOpen && (
        <div
          className="d-flex flex-column rounded-4 shadow-lg mb-2 overflow-hidden"
          style={{
            width: 'min(384px, calc(100vw - 24px))',
            height: 'min(500px, calc(100vh - 96px))',
            backgroundColor: '#0D1424',
            border: '1px solid #1E293B',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
          }}
        >
          {/* Drawer Header */}
          <div
            className="px-3.5 py-3 d-flex align-items-center justify-content-between"
            style={{
              backgroundColor: '#131B2E',
              borderBottom: '1px solid #1E293B',
            }}
          >
            <div className="d-flex align-items-center gap-2.5">
              <div
                className="d-flex align-items-center justify-content-center rounded-3 text-white flex-shrink-0"
                style={{
                  width: '36px',
                  height: '36px',
                  background: 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)',
                }}
              >
                <BiSupport size={19} />
              </div>
              <div>
                <div className="fw-bold text-white lh-sm" style={{ fontSize: '14px' }}>
                  Super Admin Support
                </div>
                <div className="d-flex align-items-center gap-1.5" style={{ fontSize: '11px' }}>
                  <span
                    className="d-inline-block rounded-circle"
                    style={{
                      width: '7px',
                      height: '7px',
                      backgroundColor: isAdminTyping
                        ? '#F59E0B'
                        : isConnected
                        ? '#10B981'
                        : '#64748B',
                    }}
                  />
                  <span style={{ color: isAdminTyping ? '#FBBF24' : '#94A3B8' }}>
                    {isAdminTyping
                      ? 'Super Admin is typing...'
                      : isConnected
                      ? 'Live connected'
                      : 'Connecting...'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                emitStopTyping();
                setIsOpen(false);
              }}
              className="btn btn-sm rounded-3 p-1 d-flex align-items-center justify-content-center"
              style={{
                backgroundColor: '#0D1424',
                border: '1px solid #1E293B',
                color: '#94A3B8',
              }}
              aria-label="Close support chat"
            >
              <BiX size={20} />
            </button>
          </div>

          {/* Messages List */}
          <div
            className="flex-grow-1 p-3 overflow-y-auto d-flex flex-column gap-2.5"
            style={{ backgroundColor: '#070D18' }}
          >
            {loadingHistory && messages.length === 0 ? (
              <div className="my-auto text-center small" style={{ color: '#64748B' }}>
                Loading conversation history...
              </div>
            ) : messages.length === 0 ? (
              <div className="my-auto text-center px-3">
                <BiMessageRoundedDots size={32} style={{ color: '#4F46E5' }} className="mb-2" />
                <div className="fw-semibold text-white small mb-1">
                  Direct Platform Support
                </div>
                <div style={{ fontSize: '12px', color: '#64748B' }}>
                  Message the Platform Super Admin anytime for plan, outlet, billing, or technical help.
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isFromAdmin = msg.senderRole === 'super_admin';
                return (
                  <div
                    key={msg.id}
                    className={`d-flex flex-column ${
                      isFromAdmin ? 'align-items-start' : 'align-items-end'
                    }`}
                  >
                    <div
                      className="px-3 py-2 rounded-4"
                      style={{
                        maxWidth: '82%',
                        fontSize: '13px',
                        lineHeight: 1.45,
                        backgroundColor: isFromAdmin ? '#131B2E' : '#4F46E5',
                        border: isFromAdmin ? '1px solid #1E293B' : 'none',
                        color: '#F8FAFC',
                        wordBreak: 'break-word',
                      }}
                    >
                      {isFromAdmin && (
                        <div
                          className="fw-bold mb-0.5"
                          style={{ fontSize: '10.5px', color: '#A5B4FC' }}
                        >
                          {msg.senderName || 'Super Admin'}
                        </div>
                      )}
                      <div>{msg.text}</div>
                    </div>
                    <div
                      className="d-flex align-items-center gap-1 mt-0.5 px-1"
                      style={{ fontSize: '10px', color: '#64748B' }}
                    >
                      <span>{formatMessageTime(msg.createdAt)}</span>
                      {!isFromAdmin &&
                        (msg.readBySuperAdmin ? (
                          <BiCheckDouble size={14} style={{ color: '#10B981' }} title="Read by Super Admin" />
                        ) : (
                          <BiCheck size={14} style={{ color: '#64748B' }} title="Sent" />
                        ))}
                    </div>
                  </div>
                );
              })
            )}

            {isAdminTyping && (
              <div className="d-flex align-items-center gap-1.5 px-2" style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                <span
                  className="d-inline-block rounded-circle"
                  style={{ width: '6px', height: '6px', backgroundColor: '#F59E0B' }}
                />
                <span>Super Admin is typing...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Error Banner */}
          {chatError && (
            <div
              className="px-3 py-1.5 small"
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.14)',
                color: '#FCA5A5',
                fontSize: '11.5px',
                borderTop: '1px solid rgba(239, 68, 68, 0.25)',
              }}
            >
              {chatError}
            </div>
          )}

          {/* Input Footer */}
          <form
            onSubmit={handleSend}
            className="p-2.5 d-flex align-items-center gap-2"
            style={{
              backgroundColor: '#0D1424',
              borderTop: '1px solid #1E293B',
            }}
          >
            <input
              type="text"
              className="form-control form-control-sm"
              style={{
                backgroundColor: '#131B2E',
                borderColor: '#23314E',
                color: '#F8FAFC',
                fontSize: '13px',
              }}
              placeholder={
                activeTenantId
                  ? 'Type your message to Super Admin...'
                  : 'Syncing tenant ID...'
              }
              value={inputText}
              onChange={(e) => handleInputChange(e.target.value)}
              onBlur={emitStopTyping}
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !inputText.trim() || !activeTenantId}
              className="btn btn-sm d-flex align-items-center justify-content-center rounded-3 text-white flex-shrink-0"
              style={{
                width: '36px',
                height: '34px',
                background: 'linear-gradient(135deg, #E63946 0%, #C92F3B 100%)',
                border: 'none',
              }}
              aria-label="Send message"
            >
              <BiSend size={16} />
            </button>
          </form>
        </div>
      )}

      {/* Floating Pill Button */}
      <div className="d-flex justify-content-end">
        <button
          type="button"
          onClick={() => (isOpen ? setIsOpen(false) : handleOpenDrawer())}
          className="btn d-flex align-items-center gap-2 px-3.5 py-2.5 rounded-pill fw-semibold text-white shadow-lg position-relative"
          style={{
            background: isOpen
              ? '#131B2E'
              : 'linear-gradient(135deg, #4F46E5 0%, #4338CA 100%)',
            border: '1px solid rgba(255,255,255,0.14)',
            boxShadow: '0 12px 30px rgba(79, 70, 229, 0.42)',
            fontSize: '13px',
          }}
        >
          <BiMessageRoundedDots size={18} />
          <span>Support Chat</span>
          {unreadCount > 0 && (
            <span
              className="badge rounded-pill px-2 py-0.5 fw-bold"
              style={{
                backgroundColor: '#E63946',
                color: '#fff',
                fontSize: '11px',
              }}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};

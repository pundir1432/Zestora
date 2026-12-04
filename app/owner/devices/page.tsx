'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { userService } from '@/services';
import { RegisteredDevice } from '@/mock/users';
import { backendService } from '@/lib/backendService';
import { getApiErrorMessage, getAccessToken } from '@/lib/api';
import { BiDevices, BiShieldX, BiRefresh, BiCheckCircle, BiWifiOff, BiPlus, BiKey } from 'react-icons/bi';

export default function DeviceManagementPage() {
  const [devices, setDevices] = useState<RegisteredDevice[]>(() => userService.getDevices());
  const [sessions, setSessions] = useState<any[]>([]);
  const [securityEvents, setSecurityEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceType, setNewDeviceType] = useState('POS Terminal');

  const loadData = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const [devRes, sessRes, secRes] = await Promise.allSettled([
        backendService.getDevices(),
        backendService.getIdentitySessions(),
        backendService.getSecurityEvents(),
      ]);
      if (devRes.status === 'fulfilled') {
        const list = Array.isArray(devRes.value) ? devRes.value : devRes.value?.devices || [];
        if (list.length > 0 || getAccessToken()) {
          setDevices(
            list.map((d: any) => ({
              id: d._id || d.id,
              name: d.name || d.deviceName || 'Terminal',
              deviceType: d.deviceType || d.type || 'POS Terminal',
              ipAddress: d.ipAddress || '192.168.1.x',
              appVersion: d.appVersion || 'v2.4.0',
              outletName: d.outletName || 'Main Outlet',
              propertyName: d.propertyName || 'Flagship Property',
              assignedUser: d.assignedUser || 'Staff',
              sessionId: d.sessionId || d._id || 'SESS',
              offlineSnapshotStatus: d.status === 'revoked' ? 'Revoked' : 'Current (Synced)',
              status: d.status === 'revoked' || d.status === 'Revoked' ? 'Revoked' : d.status === 'offline' ? 'Offline' : 'Active',
              lastActive: d.lastActive || 'Just now',
            }))
          );
        }
      }
      if (sessRes.status === 'fulfilled') {
        const slist = Array.isArray(sessRes.value) ? sessRes.value : sessRes.value?.sessions || [];
        setSessions(slist);
      }
      if (secRes.status === 'fulfilled') {
        const evlist = Array.isArray(secRes.value) ? secRes.value : secRes.value?.events || [];
        setSecurityEvents(evlist);
      }
    } catch (err: any) {
      setApiError(getApiErrorMessage(err, ''));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRegisterDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeviceName.trim()) return;
    try {
      await backendService.createDevice({ name: newDeviceName.trim(), deviceType: newDeviceType, status: 'active' });
      setNewDeviceName('');
      await loadData();
    } catch (err: any) {
      setApiError(getApiErrorMessage(err, 'Failed to register device.'));
    }
  };

  const toggleRevoke = async (id: string) => {
    const target = devices.find((d) => d.id === id);
    const nextRevoked = target?.status !== 'Revoked';
    try {
      await backendService.updateDevice(id, { status: nextRevoked ? 'revoked' : 'active' });
    } catch {
      // fallback
    }
    setDevices(prev =>
      prev.map(d =>
        d.id === id
          ? {
              ...d,
              status: d.status === 'Revoked' ? 'Active' : 'Revoked',
              offlineSnapshotStatus: d.status === 'Revoked' ? 'Current (Synced 2m ago)' : 'Revoked',
            }
          : d
      )
    );
  };

  return (
    <DashboardLayout allowedRoles={['restaurant_owner', 'branch_manager']}>
      <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-2 mb-4">
        <div>
          <h3 className="fw-bold text-navy mb-1 d-flex align-items-center gap-2">
            <BiDevices className="text-brand" /> Registered Devices &amp; Active Sessions
          </h3>
          <p className="text-muted-custom small mb-0">
            POS Terminals, KDS Screens, Self-Order Kiosks, Ready Board TVs, Front Desk PCs &amp; Rugged Camp Tablets — with Offline Permission Snapshot Tracking
          </p>
        </div>
        <span className="badge badge-soft-success px-3 py-2">
          {devices.filter(d => d.status === 'Active').length} Active / {devices.length} Registered
        </span>
      </div>

      {apiError && <div className="alert alert-warning py-2 small mb-3">{apiError}</div>}

      <form onSubmit={handleRegisterDevice} className="app-card p-3 mb-4 d-flex flex-wrap gap-2 align-items-center">
        <input
          type="text"
          className="form-control form-control-sm"
          style={{ maxWidth: '240px' }}
          placeholder="New Device Name (e.g. Kitchen KDS #2)"
          value={newDeviceName}
          onChange={(e) => setNewDeviceName(e.target.value)}
        />
        <select
          className="form-select form-select-sm"
          style={{ maxWidth: '180px' }}
          value={newDeviceType}
          onChange={(e) => setNewDeviceType(e.target.value)}
        >
          <option value="POS Terminal">POS Terminal</option>
          <option value="KDS Screen">KDS Screen</option>
          <option value="Ready Board TV">Ready Board TV</option>
          <option value="Captain Tablet">Captain Tablet</option>
        </select>
        <button type="submit" disabled={loading} className="btn btn-brand btn-sm text-white d-flex align-items-center gap-1">
          <BiPlus size={16} /> Register Device
        </button>
        <button type="button" onClick={loadData} className="btn btn-outline-secondary btn-sm ms-auto">
          {loading ? 'Refreshing...' : 'Refresh Telemetry'}
        </button>
      </form>

      <div className="app-card overflow-hidden mb-4">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light">
              <tr className="text-muted-custom">
                <th>Device &amp; Type</th>
                <th>Property &amp; Outlet</th>
                <th>Assigned User &amp; Session</th>
                <th>Offline Permission Snapshot</th>
                <th>Status &amp; Last Active</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {devices.map(dev => (
                <tr key={dev.id}>
                  <td>
                    <div className="fw-bold text-navy">{dev.name}</div>
                    <span className="badge bg-light text-navy border" style={{ fontSize: '10px' }}>{dev.deviceType}</span>
                    <span className="text-muted-custom ms-2" style={{ fontSize: '10px' }}>{dev.ipAddress} &bull; {dev.appVersion}</span>
                  </td>
                  <td>
                    <div className="text-navy fw-semibold">{dev.outletName}</div>
                    <div className="text-muted-custom" style={{ fontSize: '10px' }}>{dev.propertyName}</div>
                  </td>
                  <td>
                    <div className="text-navy">{dev.assignedUser}</div>
                    <div className="font-monospace text-muted-custom" style={{ fontSize: '10px' }}>{dev.sessionId}</div>
                  </td>
                  <td>
                    <span
                      className={`badge rounded-pill ${
                        dev.offlineSnapshotStatus.startsWith('Current')
                          ? 'badge-soft-success'
                          : dev.offlineSnapshotStatus === 'Revoked'
                          ? 'badge-soft-danger'
                          : 'badge-soft-warning'
                      }`}
                    >
                      {dev.offlineSnapshotStatus}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`badge rounded-pill d-inline-flex align-items-center gap-1 ${
                        dev.status === 'Active'
                          ? 'badge-soft-success'
                          : dev.status === 'Offline'
                          ? 'badge-soft-warning'
                          : 'badge-soft-danger'
                      }`}
                    >
                      {dev.status === 'Active' ? <BiCheckCircle /> : dev.status === 'Offline' ? <BiWifiOff /> : <BiShieldX />}
                      {dev.status}
                    </span>
                    <div className="text-muted-custom mt-1" style={{ fontSize: '10px' }}>{dev.lastActive}</div>
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      onClick={() => toggleRevoke(dev.id)}
                      className={`btn btn-sm fw-semibold ${dev.status === 'Revoked' ? 'btn-outline-success' : 'btn-outline-danger'}`}
                    >
                      {dev.status === 'Revoked' ? (
                        <><BiRefresh /> Restore</>
                      ) : (
                        <><BiShieldX /> Revoke</>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {(sessions.length > 0 || securityEvents.length > 0) && (
        <div className="row g-3">
          {sessions.length > 0 && (
            <div className="col-12 col-lg-6">
              <div className="app-card p-3">
                <h6 className="fw-bold text-navy mb-2 d-flex align-items-center gap-1">
                  <BiKey className="text-brand" /> Active Identity Sessions ({sessions.length})
                </h6>
                <div className="small d-flex flex-column gap-2">
                  {sessions.slice(0, 6).map((s: any, idx: number) => (
                    <div key={s._id || idx} className="p-2 rounded bg-surface border d-flex justify-content-between">
                      <span>{s.userEmail || s.userName || s.device || 'Session'}</span>
                      <span className="text-muted font-monospace">{s.ipAddress || s.createdAt?.slice(0, 10) || 'Active'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {securityEvents.length > 0 && (
            <div className="col-12 col-lg-6">
              <div className="app-card p-3">
                <h6 className="fw-bold text-navy mb-2 d-flex align-items-center gap-1">
                  <BiShieldX className="text-danger" /> Security Events ({securityEvents.length})
                </h6>
                <div className="small d-flex flex-column gap-2">
                  {securityEvents.slice(0, 6).map((ev: any, idx: number) => (
                    <div key={ev._id || idx} className="p-2 rounded bg-surface border d-flex justify-content-between">
                      <span>{ev.eventType || ev.action || ev.message || 'Security Event'}</span>
                      <span className="text-muted">{ev.createdAt?.slice(0, 16) || 'Recent'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}

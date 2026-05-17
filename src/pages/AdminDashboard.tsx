import { createSignal, onMount, For } from 'solid-js';
import type { Component } from 'solid-js';
import { io } from 'socket.io-client';
import { ShieldAlert, Server, Users, Activity, AlertCircle, Database, Lock, Navigation } from 'lucide-solid';
import L from 'leaflet';
import Sidebar from '../components/Sidebar';
import './Dashboard.css';
import './Admin.css';

const AdminDashboard: Component = () => {
  const [sosAlerts, setSosAlerts] = createSignal([
    { id: 1, type: 'critical', time: '10:42 AM', title: 'Fall Detected - Patient #8902', desc: 'Location: 123 Main St. Ambulance dispatched.', latitude: 40.7128, longitude: -74.0060, patientName: 'Robert Smith' },
  ]);

  const [selectedSos, setSelectedSos] = createSignal<any>(null);
  const [appointments, setAppointments] = createSignal<any[]>([]);
  let adminMap: L.Map | null = null;
  let socket: any;

  const handleUpdateStatus = (id: number, status: string) => {
    fetch(`http://localhost:3001/api/admin/appointments/${id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a));
        }
      })
      .catch(console.error);
  };

  onMount(() => {
    socket = io('http://localhost:3001');
    socket.emit('join_role', 'admin');

    fetch('http://localhost:3001/api/admin/appointments')
      .then(res => res.json())
      .then(data => setAppointments(data))
      .catch(console.error);

    socket.on('new_appointment_pending', (newAppt: any) => {
      setAppointments(prev => [newAppt, ...prev]);
      alert(`New ${newAppt.type || 'OFFLINE'} appointment request received from ${newAppt.patient_name || 'Patient'} for Dr. ${newAppt.doctor_name}!`);
    });

    socket.on('appointment_status_updated', (appt: any) => {
      setAppointments(prev => prev.map(a => a.id === appt.id ? appt : a));
    });

    socket.on('sos_alert', (data: any) => {
      const timeString = new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const newAlert = {
        id: Date.now(),
        type: 'critical',
        time: timeString,
        title: `SOS ACTIVATED - ${data.patientId}`,
        desc: data.message,
        latitude: data.latitude,
        longitude: data.longitude,
        patientName: data.patientName
      };
      setSosAlerts(prev => [newAlert, ...prev]);
    });
  });

  const showSosOnMap = (alert: any) => {
    setSelectedSos(alert);
    if (!alert.latitude || !alert.longitude) return;

    setTimeout(() => {
      const mapEl = document.getElementById('admin-sos-map');
      if (!mapEl) return;

      if (adminMap) adminMap.remove();
      adminMap = L.map('admin-sos-map').setView([alert.latitude, alert.longitude], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(adminMap);

      const patientIcon = L.divIcon({
        className: 'patient-marker-admin',
        html: `<div style="background: #ff4757; width: 14px; height: 14px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 15px rgba(255, 71, 87, 0.6);"></div>`
      });

      L.marker([alert.latitude, alert.longitude], { icon: patientIcon }).addTo(adminMap)
        .bindPopup(`<b>${alert.patientName}</b><br/>Emergency Location`).openPopup();
    }, 100);
  };

  const navItems = [
    { href: '/admin', icon: Activity, label: 'System Overview' },
    { href: '#', icon: ShieldAlert, label: 'SOS Tracking' },
    { href: '#', icon: Users, label: 'User Management' },
    { href: '#', icon: Server, label: 'Infrastructure' },
    { href: '#', icon: Lock, label: 'Security & Privacy' },
  ];

  return (
    <div class="dashboard-layout">
      <Sidebar role="admin" navItems={navItems} />

      <main class="dashboard-content">
        <header class="dashboard-header">
          <div>
            <h1>Admin Command Center</h1>
            <p class="text-secondary">Medicore System Status & Logs</p>
          </div>
          <div class="status-indicator admin-status">
            <span class="dot online"></span>
            All Systems Operational
          </div>
        </header>

        <div class="dashboard-grid admin-grid">
          {/* Top Metrics Row */}
          <div class="metrics-row">
            <div class="metric-card glass-panel">
              <div class="metric-icon teal"><Users size={24} /></div>
              <div class="metric-data">
                <h3>Active Users</h3>
                <div class="value">12,450</div>
                <div class="trend positive">+5.2% this week</div>
              </div>
            </div>
            <div class="metric-card glass-panel">
              <div class="metric-icon purple"><Activity size={24} /></div>
              <div class="metric-data">
                <h3>Active Consultations</h3>
                <div class="value">342</div>
                <div class="trend positive">Peak hours</div>
              </div>
            </div>
            <div class="metric-card glass-panel alert-card">
              <div class="metric-icon danger"><ShieldAlert size={24} /></div>
              <div class="metric-data">
                <h3>Active SOS Alerts</h3>
                <div class="value text-danger">3</div>
                <div class="trend danger">Requires immediate action</div>
              </div>
            </div>
            <div class="metric-card glass-panel">
              <div class="metric-icon"><Database size={24} /></div>
              <div class="metric-data">
                <h3>Cloud Storage</h3>
                <div class="value">78%</div>
                <div class="trend warning">Approaching limit</div>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div class="admin-main">
            {/* Live SOS Tracking */}
            <div class="sos-feed glass-panel">
              <h2><AlertCircle size={20} class="text-danger" /> Live Emergency Feed</h2>
              <div class="feed-list">
                <For each={sosAlerts()}>
                  {(alert) => (
                    <div class={`feed-item ${alert.type}`}>
                      <div class="time">{alert.time}</div>
                      <div class="details">
                        <strong>{alert.title}</strong>
                        <span>{alert.desc}</span>
                      </div>
                      <button class="btn-action" onClick={() => showSosOnMap(alert)}>Track</button>
                    </div>
                  )}
                </For>
              </div>

              {selectedSos() && (
                <div class="sos-map-overlay mt-4 animate-fade-in">
                  <div class="section-header">
                    <h3><Navigation size={18} /> Patient Location Tracking</h3>
                    <button class="btn-small danger" onClick={() => setSelectedSos(null)}>Close</button>
                  </div>
                  <div id="admin-sos-map" style={{ height: "350px", "border-radius": "12px", "margin-top": "1rem", border: "1px solid rgba(255,255,255,0.1)" }}></div>
                  <div class="map-stats mt-4 grid grid-cols-2 gap-4">
                    <div class="glass-panel p-3">
                      <p class="text-secondary text-sm">Patient</p>
                      <strong>{selectedSos().patientName}</strong>
                    </div>
                    <div class="glass-panel p-3">
                      <p class="text-secondary text-sm">Status</p>
                      <strong class="text-danger">Ambulance Dispatched</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Sub-Admin Appointment Approval Queue */}
            <div class="system-graph glass-panel">
              <div class="section-header mb-6">
                <h2>📋 Sub-Admin Appointment Approval Queue</h2>
                <p class="text-secondary text-sm">Approve or reject incoming offline and online video consultation requests.</p>
              </div>

              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse" style={{ "min-width": "900px" }}>
                  <thead>
                    <tr class="border-b border-white-10 text-secondary text-xs uppercase tracking-wider">
                      <th class="pb-3 px-4">Patient</th>
                      <th class="pb-3 px-4">Doctor</th>
                      <th class="pb-3 px-4">Hospital</th>
                      <th class="pb-3 px-4">Date & Time</th>
                      <th class="pb-3 px-4">Type</th>
                      <th class="pb-3 px-4">Status</th>
                      <th class="pb-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={appointments()}>
                      {(appt) => (
                        <tr class="border-b border-white-5 hover:bg-white-5 transition-colors text-sm">
                          <td class="py-4 px-4 font-bold text-white">{appt.patient_name || 'Patient'}</td>
                          <td class="py-4 px-4 text-teal font-semibold">{appt.doctor_name}</td>
                          <td class="py-4 px-4 text-secondary">{appt.hospital}</td>
                          <td class="py-4 px-4 whitespace-nowrap">{appt.date} at {appt.time}</td>
                          <td class="py-4 px-4 whitespace-nowrap">
                            <span class="px-2 py-0.5 rounded text-xs font-bold" style={{ background: appt.type === 'ONLINE' ? 'rgba(168, 85, 247, 0.2)' : 'rgba(0, 242, 254, 0.2)', color: appt.type === 'ONLINE' ? '#c084fc' : '#00f2fe' }}>
                              {appt.type || 'OFFLINE'}
                            </span>
                          </td>
                          <td class="py-4 px-4 whitespace-nowrap">
                            <span class={`appt-status-badge ${appt.status.toLowerCase()}`}>
                              {appt.status === 'PENDING' && '🕒 Pending'}
                              {appt.status === 'APPROVED' && '✅ Approved'}
                              {appt.status === 'REJECTED' && '❌ Rejected'}
                            </span>
                          </td>
                          <td class="py-4 px-4 text-right whitespace-nowrap">
                            {appt.status === 'PENDING' ? (
                              <div class="flex items-center justify-end gap-2">
                                <button class="btn-book py-1 px-3 text-xs font-bold bg-success" onClick={() => handleUpdateStatus(appt.id, 'APPROVED')}>
                                  Approve
                                </button>
                                <button class="btn-small danger py-1 px-3 text-xs font-bold" onClick={() => handleUpdateStatus(appt.id, 'REJECTED')}>
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span class="text-xs text-secondary italic">Processed</span>
                            )}
                          </td>
                        </tr>
                      )}
                    </For>
                    {appointments().length === 0 && (
                      <tr>
                        <td colSpan={7} class="text-center py-8 text-secondary">
                          No appointment requests in the queue.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;

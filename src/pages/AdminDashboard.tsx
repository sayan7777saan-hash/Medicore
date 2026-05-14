import { createSignal, onMount, For } from 'solid-js';
import type { Component } from 'solid-js';
import { io } from 'socket.io-client';
import { ShieldAlert, Server, Users, Activity, AlertCircle, Database, Lock } from 'lucide-solid';
import Sidebar from '../components/Sidebar';
import './Dashboard.css';
import './Admin.css';

const AdminDashboard: Component = () => {
  const [sosAlerts, setSosAlerts] = createSignal([
    { id: 1, type: 'critical', time: '10:42 AM', title: 'Fall Detected - Patient #8902', desc: 'Location: 123 Main St. Ambulance dispatched.' },
    { id: 2, type: 'warning', time: '10:15 AM', title: 'Abnormal Heart Rate - Patient #1402', desc: 'Auto-notified Dr. Jenkins.' }
  ]);

  let socket: any;

  onMount(() => {
    socket = io('http://localhost:3001');
    socket.emit('join_role', 'admin');

    socket.on('sos_alert', (data: any) => {
      const timeString = new Date(data.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
      const newAlert = {
        id: Date.now(),
        type: 'critical',
        time: timeString,
        title: `SOS ACTIVATED - ${data.patientId}`,
        desc: data.message
      };
      setSosAlerts(prev => [newAlert, ...prev]);
    });
  });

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
            <p class="text-secondary">AegisHealth System Status & Logs</p>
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
                      <button class="btn-action">View</button>
                    </div>
                  )}
                </For>
              </div>
            </div>

            {/* System Graph Mock */}
            <div class="system-graph glass-panel">
              <h2>Network Traffic & API Latency</h2>
              <div class="graph-placeholder">
                {/* Simulated CSS Graph */}
                <div class="bar-chart">
                  <div class="bar" style="height: 40%;"></div>
                  <div class="bar" style="height: 60%;"></div>
                  <div class="bar" style="height: 30%;"></div>
                  <div class="bar" style="height: 80%;"></div>
                  <div class="bar" style="height: 50%;"></div>
                  <div class="bar" style="height: 90%;"></div>
                  <div class="bar" style="height: 70%;"></div>
                  <div class="bar" style="height: 45%;"></div>
                  <div class="bar" style="height: 65%;"></div>
                  <div class="bar" style="height: 85%;"></div>
                </div>
                <div class="graph-labels">
                  <span>10:00</span>
                  <span>10:10</span>
                  <span>10:20</span>
                  <span>10:30</span>
                  <span>10:40</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;

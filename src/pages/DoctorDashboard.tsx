import { createSignal, onMount, For } from 'solid-js';
import type { Component } from 'solid-js';
import { io } from 'socket.io-client';
import { Users, Calendar, Video, Activity, AlertTriangle, User, Mic, MicOff, Video as VideoIcon, VideoOff, PhoneOff } from 'lucide-solid';
import Sidebar from '../components/Sidebar';
import './Dashboard.css'; 
import './Doctor.css';

const DoctorDashboard: Component = () => {
  const [inCall, setInCall] = createSignal(false);
  const [micOn, setMicOn] = createSignal(true);
  const [videoOn, setVideoOn] = createSignal(true);
  
  const [alerts, setAlerts] = createSignal([
    { id: 1, patient: 'Robert Smith (#1402)', desc: 'Arrhythmia detected via wearable 10 mins ago.' }
  ]);

  let socket: any;

  onMount(() => {
    socket = io('http://localhost:3001');
    socket.emit('join_role', 'doctor');

    socket.on('sos_alert', (data: any) => {
      setAlerts(prev => [
        { id: Date.now(), patient: `SOS: Patient ${data.patientId}`, desc: data.message },
        ...prev
      ]);
    });
  });

  const navItems = [
    { href: '/doctor', icon: Users, label: 'My Patients' },
    { href: '#', icon: Calendar, label: 'Appointments' },
    { href: '#', icon: Video, label: 'Telemedicine' },
    { href: '#', icon: Activity, label: 'AI Anomaly Reports' },
  ];

  return (
    <div class="dashboard-layout">
      <Sidebar role="doctor" navItems={navItems} />
      
      <main class="dashboard-content">
        <header class="dashboard-header">
          <div>
            <h1>Dr. Sarah Jenkins</h1>
            <p class="text-secondary">On-Duty • Cardiology Dept</p>
          </div>
          <div class="status-indicator">
            <span class="dot online"></span>
            Available for Consultations
          </div>
        </header>

        <div class="dashboard-grid doctor-grid">
          {/* Telemedicine Section */}
          <div class="telemedicine-section glass-panel">
            <div class="section-header">
              <h2><VideoIcon size={20} class="text-gradient" /> Live Telemedicine</h2>
              {!inCall() && <button class="btn-primary" onClick={() => setInCall(true)}>Join Next Patient</button>}
            </div>
            
            {inCall() ? (
              <div class="video-container active">
                <div class="video-feed patient-feed">
                  {videoOn() ? <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400" alt="Patient" /> : <div class="no-video"><User size={48} /></div>}
                  <div class="feed-label">John Doe (Patient)</div>
                </div>
                <div class="video-feed doctor-feed">
                   <div class="no-video"><User size={32} /></div>
                   <div class="feed-label">You</div>
                </div>
                
                <div class="call-controls">
                  <button class={`control-btn ${!micOn() ? 'danger' : ''}`} onClick={() => setMicOn(!micOn())}>
                    {micOn() ? <Mic size={20} /> : <MicOff size={20} />}
                  </button>
                  <button class={`control-btn ${!videoOn() ? 'danger' : ''}`} onClick={() => setVideoOn(!videoOn())}>
                    {videoOn() ? <VideoIcon size={20} /> : <VideoOff size={20} />}
                  </button>
                  <button class="control-btn end-call" onClick={() => setInCall(false)}>
                    <PhoneOff size={20} />
                  </button>
                </div>
              </div>
            ) : (
              <div class="video-container empty">
                <VideoIcon size={48} class="text-secondary mb-4" />
                <p>No active call. Next appointment in 15 mins.</p>
              </div>
            )}
          </div>

          {/* AI Alerts & Patient List */}
          <div class="patients-section">
             <div class="glass-panel alerts-panel mb-4">
                <h2 class="text-danger flex items-center gap-2"><AlertTriangle size={20} /> Critical AI Alerts</h2>
                <For each={alerts()}>
                  {(alert) => (
                    <div class="alert-item">
                      <div class="alert-icon"><Activity size={16} /></div>
                      <div class="alert-text">
                        <strong>{alert.patient}</strong>
                        <p>{alert.desc}</p>
                      </div>
                      <button class="btn-small danger">Review</button>
                    </div>
                  )}
                </For>
             </div>

             <div class="glass-panel patient-list">
                <h2>Today's Patients</h2>
                <div class="table-container">
                  <table class="modern-table">
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Time</th>
                        <th>Status</th>
                        <th>AI Risk</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>John Doe</td>
                        <td>09:00 AM</td>
                        <td><span class="badge in-call">In Call</span></td>
                        <td><span class="badge low">Low</span></td>
                      </tr>
                      <tr>
                        <td>Alice Wong</td>
                        <td>10:30 AM</td>
                        <td><span class="badge waiting">Waiting</span></td>
                        <td><span class="badge med">Medium</span></td>
                      </tr>
                      <tr>
                        <td>Robert Smith</td>
                        <td>11:00 AM</td>
                        <td><span class="badge scheduled">Scheduled</span></td>
                        <td><span class="badge high">High</span></td>
                      </tr>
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

export default DoctorDashboard;

import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { Activity, User, ShieldAlert, HeartPulse } from 'lucide-solid';
import './Landing.css';

const Landing: Component = () => {
  return (
    <div class="landing-container">
      <div class="landing-header">
        <HeartPulse size={48} color="var(--accent-teal)" class="pulse-icon" />
        <h1 class="text-gradient">AegisHealth AI</h1>
        <p class="subtitle">Smart Healthcare Remote Monitoring</p>
      </div>

      <div class="role-grid">
        <A href="/patient" class="role-card glass-panel">
          <div class="icon-wrapper teal">
            <User size={32} />
          </div>
          <h2>Patient Portal</h2>
          <p>Access your health dashboard, connect with doctors, and manage medications.</p>
        </A>

        <A href="/doctor" class="role-card glass-panel">
          <div class="icon-wrapper purple">
            <Activity size={32} />
          </div>
          <h2>Doctor Dashboard</h2>
          <p>Monitor patients, conduct telemedicine calls, and review AI anomaly alerts.</p>
        </A>

        <A href="/admin" class="role-card glass-panel">
          <div class="icon-wrapper danger">
            <ShieldAlert size={32} />
          </div>
          <h2>Admin Center</h2>
          <p>Manage users, oversee system health, and track emergency SOS alerts.</p>
        </A>
      </div>
    </div>
  );
};

export default Landing;

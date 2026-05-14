import { createSignal, onMount, For } from 'solid-js';
import type { Component } from 'solid-js';
import { io } from 'socket.io-client';
import { Activity, Pill, Bot, FileText, PhoneCall, AlertTriangle, User, Send } from 'lucide-solid';
import Sidebar from '../components/Sidebar';
import './Dashboard.css'; // Shared dashboard CSS

const PatientDashboard: Component = () => {
  const [sosActive, setSosActive] = createSignal(false);
  const [healthScore, setHealthScore] = createSignal(0);
  
  // Chat state
  const [chatHistory, setChatHistory] = createSignal([
    { role: 'ai', text: "Hello John, I noticed you haven't uploaded your latest ECG report. Would you like to scan it now?" }
  ]);
  const [inputText, setInputText] = createSignal("");
  const [isProcessing, setIsProcessing] = createSignal(false);

  let socket: any;

  onMount(() => {
    // Connect to backend
    socket = io('http://localhost:3001');
    socket.emit('join_role', 'patient');

    // Animate health score on load
    setTimeout(() => setHealthScore(85), 500);
  });

  const triggerSOS = () => {
    setSosActive(true);
    socket.emit('trigger_sos', { patientId: 'P-1402', message: 'Patient manually triggered SOS' });
    setTimeout(() => {
      alert("Emergency Contacts & Assigned Doctor Notified! Ambulance on standby.");
      setSosActive(false);
    }, 3000);
  };

  const sendMessage = async () => {
    if (!inputText().trim()) return;
    
    const userMsg = inputText();
    setChatHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setInputText("");
    setIsProcessing(true);

    try {
      const res = await fetch('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg })
      });
      const data = await res.json();
      setChatHistory(prev => [...prev, { role: 'ai', text: data.reply }]);
    } catch (err) {
      console.error(err);
      setChatHistory(prev => [...prev, { role: 'ai', text: "Error connecting to AI servers." }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const navItems = [
    { href: '/patient', icon: Activity, label: 'Health Overview' },
    { href: '#', icon: Pill, label: 'Medications' },
    { href: '#', icon: FileText, label: 'Prescriptions' },
    { href: '#', icon: Bot, label: 'AI Assistant' },
    { href: '#', icon: PhoneCall, label: 'Telemedicine' },
  ];

  return (
    <div class="dashboard-layout">
      <Sidebar role="patient" navItems={navItems} />
      
      <main class="dashboard-content">
        <header class="dashboard-header">
          <div>
            <h1>Welcome back, <span class="text-gradient">John Doe</span></h1>
            <p class="text-secondary">Your daily health summary</p>
          </div>
          
          <button 
            class={`sos-button ${sosActive() ? 'active' : ''}`} 
            onClick={triggerSOS}
          >
            <AlertTriangle size={24} />
            <span>{sosActive() ? 'SENDING ALERT...' : 'EMERGENCY SOS'}</span>
          </button>
        </header>

        <div class="dashboard-grid">
          {/* Vitals Overview */}
          <div class="vitals-section">
            <div class="vital-card glass-panel">
              <div class="vital-icon teal"><Activity size={24} /></div>
              <div class="vital-info">
                <h3>Heart Rate</h3>
                <div class="vital-value">72 <span class="unit">bpm</span></div>
                <div class="vital-status normal">Normal</div>
              </div>
            </div>
            <div class="vital-card glass-panel">
              <div class="vital-icon purple"><HeartPulse size={24} /></div>
              <div class="vital-info">
                <h3>Blood Pressure</h3>
                <div class="vital-value">120/80 <span class="unit">mmHg</span></div>
                <div class="vital-status normal">Optimal</div>
              </div>
            </div>
            <div class="vital-card glass-panel">
              <div class="vital-icon pink"><Activity size={24} /></div>
              <div class="vital-info">
                <h3>Oxygen Level</h3>
                <div class="vital-value">98 <span class="unit">%</span></div>
                <div class="vital-status normal">Healthy</div>
              </div>
            </div>
          </div>

          {/* Main Visuals & AI */}
          <div class="middle-section">
            <div class="health-score glass-panel">
              <h2>Overall Health Score</h2>
              <div class="score-circle">
                <svg viewBox="0 0 36 36" class="circular-chart teal">
                  <path class="circle-bg"
                    d="M18 2.0845
                      a 15.9155 15.9155 0 0 1 0 31.831
                      a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path class="circle"
                    stroke-dasharray={`${healthScore()}, 100`}
                    d="M18 2.0845
                      a 15.9155 15.9155 0 0 1 0 31.831
                      a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <text x="18" y="20.35" class="percentage">{healthScore()}</text>
                </svg>
              </div>
              <p class="score-desc">You are in the top 15% for your age group.</p>
            </div>

            <div class="ai-assistant glass-panel">
              <div class="ai-header">
                <Bot size={24} class="text-gradient" />
                <h2>Aegis AI Assistant</h2>
                <button class="voice-btn" title="Voice Assistant for Elderly"><Mic size={20} /></button>
              </div>
              <div class="ai-chat-mock">
                <For each={chatHistory()}>
                  {(msg) => (
                    <div class={`chat-bubble ${msg.role}`}>{msg.text}</div>
                  )}
                </For>
                {isProcessing() && <div class="chat-bubble ai processing">Analyzing data...</div>}
              </div>
              <div class="ai-input">
                <input 
                  type="text" 
                  placeholder="Ask about your health or describe symptoms..." 
                  value={inputText()}
                  onInput={(e) => setInputText(e.currentTarget.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                />
                <button class="upload-btn" onClick={sendMessage} title="Send Message">
                  <Send size={18} />
                </button>
              </div>
            </div>
          </div>

          {/* Right Sidebar - Meds & Wellness */}
          <div class="right-sidebar">
            <div class="meds-section glass-panel mb-4">
              <h2>Today's Medications</h2>
              <div class="med-list">
                <div class="med-item taken">
                  <Pill size={20} />
                  <div class="med-details">
                    <h4>Lisinopril 10mg</h4>
                    <span>08:00 AM - After breakfast</span>
                  </div>
                  <div class="status">Taken</div>
                </div>
                <div class="med-item pending">
                  <Pill size={20} />
                  <div class="med-details">
                    <h4>Metformin 500mg</h4>
                    <span>08:00 PM - After dinner</span>
                  </div>
                  <div class="status">Upcoming</div>
                </div>
              </div>
            </div>

            <div class="wellness-section glass-panel">
              <h2>Mental Wellness & Mood</h2>
              <p class="text-secondary mb-2">How are you feeling today?</p>
              <div class="mood-tracker">
                <button class="mood-btn active">😀</button>
                <button class="mood-btn">🙂</button>
                <button class="mood-btn">😐</button>
                <button class="mood-btn">😔</button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

import { HeartPulse, Mic } from 'lucide-solid';

export default PatientDashboard;

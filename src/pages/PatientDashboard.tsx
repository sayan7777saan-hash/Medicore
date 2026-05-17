import { createSignal, onMount, For } from 'solid-js';
import type { Component } from 'solid-js';
import { io } from 'socket.io-client';
import { Activity, Pill, Bot, FileText, AlertTriangle, User, Send, Mic, HeartPulse, MapPin, Navigation, Star, Calendar, Mail, Building, Video as VideoIcon, ScanLine, Upload } from 'lucide-solid';
import L from 'leaflet';
import Sidebar from '../components/Sidebar';
import './Dashboard.css'; // Shared dashboard CSS
import './Doctor.css'; // Reuse telemedicine styles

const PatientDashboard: Component = () => {
  const [activeTab, setActiveTab] = createSignal('overview');
  const [sosActive, setSosActive] = createSignal(false);
  const [healthScore, setHealthScore] = createSignal(0);

  // Chat state
  const [chatHistory, setChatHistory] = createSignal([
    { role: 'ai', text: "Hello John, I noticed you haven't uploaded your latest ECG report. Would you like to scan it now?" }
  ]);
  const [inputText, setInputText] = createSignal("");
  const [isProcessing, setIsProcessing] = createSignal(false);
  const [prescriptionScanActive, setPrescriptionScanActive] = createSignal(false);
  let fileInputRef: HTMLInputElement | undefined;


  // Map state for SOS
  const [coords, setCoords] = createSignal({ lat: 0, lng: 0 });
  let mapInstance: L.Map | null = null;

  // Prescription state
  const [prescriptions, setPrescriptions] = createSignal<any[]>([]);

  // --- New Book Doctor & Appointments State ---
  const [doctors, setDoctors] = createSignal<any[]>([]);
  const [selectedCategory, setSelectedCategory] = createSignal('All');
  const [selectedDoctorMap, setSelectedDoctorMap] = createSignal<any>(null);
  const [bookingDoctor, setBookingDoctor] = createSignal<any>(null);
  const [bookingType, setBookingType] = createSignal('OFFLINE');
  const [bookingDate, setBookingDate] = createSignal('');
  const [bookingTime, setBookingTime] = createSignal('');
  const [myAppointments, setMyAppointments] = createSignal<any[]>([]);
  const [searchDocName, setSearchDocName] = createSignal('');
  const [searchCategory, setSearchCategory] = createSignal('All');
  const [searchPlace, setSearchPlace] = createSignal('');
  const [searchDate, setSearchDate] = createSignal(new Date().toISOString().split('T')[0]);
  const [allAppointments, setAllAppointments] = createSignal<any[]>([]);

  let socket: any;
  let doctorMapInstance: L.Map | null = null;

  onMount(() => {
    // Connect to backend
    socket = io('http://localhost:3001');
    socket.emit('join_role', 'patient');

    // Animate health score on load
    setTimeout(() => setHealthScore(85), 500);

    socket.on('prescription_received', (data: any) => {
      setPrescriptions(prev => [data, ...prev]);
      alert(`New Health Report received from ${data.doctorName}!`);
    });

    socket.on('appointment_status_updated', (appt: any) => {
      setMyAppointments(prev => prev.map(a => a.id === appt.id ? appt : a));
      alert(`Appointment status updated to ${appt.status} for Dr. ${appt.doctor_name}!`);
    });

    socket.on('sos_confirmation', (data: any) => {
      const familyNames = data.familyNotified.map((f: any) => `${f.name} (${f.phone})`).join(', ');
      alert(`🚨 EMERGENCY SOS ACTIVATED!\n\n🏥 Calling Nearest Hospital: ${data.nearestHospital}\n📞 Hospital Phone: ${data.hospitalPhone}\n👥 Family Members Notified (SMS Sent): ${familyNames}\n🚑 Ambulance dispatched and tracking live!`);
    });

    // Fetch existing prescriptions
    fetch('http://localhost:3001/api/prescriptions/P-1402')
      .then(res => res.json())
      .then(setPrescriptions)
      .catch(console.error);

    // Fetch doctors directory
    fetch('http://localhost:3001/api/doctors')
      .then(res => res.json())
      .then(setDoctors)
      .catch(console.error);

    // Fetch patient appointments
    fetch('http://localhost:3001/api/appointments/P-1402')
      .then(res => res.json())
      .then(setMyAppointments)
      .catch(console.error);

    // Fetch all system appointments for availability checking
    fetch('http://localhost:3001/api/admin/appointments')
      .then(res => res.json())
      .then(setAllAppointments)
      .catch(console.error);
  });

  const initMap = (lat: number, lng: number) => {
    if (mapInstance) mapInstance.remove();

    setTimeout(() => {
      const mapEl = document.getElementById('sos-map');
      if (!mapEl) return;

      mapInstance = L.map('sos-map').setView([lat, lng], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(mapInstance);

      // Patient marker
      const patientIcon = L.divIcon({
        className: 'patient-marker',
        html: `<div style="background: var(--accent-teal); width: 12px; height: 12px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 15px var(--accent-teal);"></div>`
      });
      L.marker([lat, lng], { icon: patientIcon }).addTo(mapInstance).bindPopup("Your Location").openPopup();

      // Mock Nearby Hospitals
      const hospitals = [
        { name: "City General Hospital", lat: lat + 0.005, lng: lng + 0.003 },
        { name: "St. Jude Medical Center", lat: lat - 0.004, lng: lng - 0.006 }
      ];

      hospitals.forEach(h => {
        const hospitalIcon = L.divIcon({
          className: 'hospital-marker',
          html: `<div style="background: #ff4757; width: 10px; height: 10px; border-radius: 2px; transform: rotate(45deg); border: 2px solid white;"></div>`
        });
        L.marker([h.lat, h.lng], { icon: hospitalIcon }).addTo(mapInstance!).bindPopup(h.name);
      });
    }, 100);
  };

  const triggerSOS = () => {
    setSosActive(true);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        const { latitude, longitude } = position.coords;
        setCoords({ lat: latitude, lng: longitude });
        socket.emit('trigger_sos', {
          patientId: 'P-1402',
          patientName: 'Sayan',
          latitude,
          longitude,
          message: 'EMERGENCY: Patient triggered SOS with Live Location'
        });
        initMap(latitude, longitude);
      }, (err) => {
        console.error("Geolocation failed:", err);
        const lat = 40.7128, lng = -74.0060; // Mock NYC
        setCoords({ lat, lng });
        socket.emit('trigger_sos', { patientId: 'P-1402', latitude: lat, longitude: lng });
        initMap(lat, lng);
      });
    } else {
      const lat = 40.7128, lng = -74.0060;
      setCoords({ lat, lng });
      socket.emit('trigger_sos', { patientId: 'P-1402', latitude: lat, longitude: lng });
      initMap(lat, lng);
    }

    setTimeout(() => {
      if (sosActive()) {
        console.log("SOS emergency active. Tracking ambulance live.");
      }
    }, 3000);
  };

  const MEDICINE_DB: Record<string, any> = {
    'lisinopril': { use: 'ACE inhibitor for high blood pressure & heart failure', dose: 'Usually 10mg once daily after breakfast', sideEffects: ['Dry cough', 'Dizziness', 'High potassium levels', 'Low blood pressure'], warning: 'Do NOT take if pregnant. Avoid potassium supplements.' },
    'metformin': { use: 'Lowers blood sugar in Type 2 diabetes', dose: 'Usually 500mg twice daily with meals', sideEffects: ['Nausea', 'Diarrhoea', 'Stomach upset (usually goes away after 2 weeks)', 'Lactic acidosis (rare)'], warning: 'Take with food. Avoid alcohol. Inform doctor before any surgery or scan with contrast dye.' },
    'atorvastatin': { use: 'Statin that lowers LDL (bad) cholesterol', dose: 'Usually 20–40mg once daily at night', sideEffects: ['Muscle pain or weakness', 'Liver enzyme elevation', 'Headache'], warning: 'Avoid grapefruit juice. Report muscle pain immediately.' },
    'amlodipine': { use: 'Calcium channel blocker for hypertension & angina', dose: 'Usually 5–10mg once daily', sideEffects: ['Ankle swelling', 'Flushing', 'Headache', 'Palpitations'], warning: 'Do not stop suddenly. Grapefruit may increase drug levels.' },
    'aspirin': { use: 'Blood thinner / anti-inflammatory / pain relief', dose: 'Usually 75mg once daily (cardiac dose)', sideEffects: ['Stomach irritation', 'Bleeding risk', 'Tinnitus (high doses)'], warning: 'Avoid on empty stomach. Do not give to children under 16.' },
    'paracetamol': { use: 'Pain relief and fever reduction', dose: 'Usually 500mg–1g every 6 hours as needed', sideEffects: ['Liver damage (overdose)', 'Nausea'], warning: 'Do not exceed 4g/day. Avoid alcohol.' },
    'amoxicillin': { use: 'Antibiotic for bacterial infections', dose: 'Usually 500mg three times daily for 5–7 days', sideEffects: ['Diarrhoea', 'Rash', 'Nausea', 'Allergic reaction'], warning: 'Complete the full course. Inform doctor of penicillin allergy.' },
    'omeprazole': { use: 'Proton pump inhibitor — reduces stomach acid', dose: 'Usually 20mg once daily before breakfast', sideEffects: ['Headache', 'Diarrhoea', 'Low magnesium (long-term)', 'Bone density loss (long-term)'], warning: 'Take 30 minutes before eating. Not for long-term use without review.' },
  };

  const scanPrescription = (file: File) => {
    if (!file) return;
    setPrescriptionScanActive(true);
    setIsProcessing(true);
    setChatHistory(prev => [...prev, { role: 'user', text: `📷 Uploaded prescription image: ${file.name}` }]);

    // Simulate OCR + handwriting analysis delay
    setTimeout(() => {
      const detected = ['Lisinopril 10mg', 'Metformin 500mg', 'Omeprazole 20mg'];
      let summary = `🔍 **Prescription Scanned & Analysed**\n\nI've read your doctor's handwriting and detected the following medicines:\n\n`;

      detected.forEach((med, i) => {
        const key = med.split(' ')[0].toLowerCase();
        const info = MEDICINE_DB[key];
        if (info) {
          summary += `**${i + 1}. ${med}**\n`;
          summary += `• Purpose: ${info.use}\n`;
          summary += `• Dosage: ${info.dose}\n`;
          summary += `• Side Effects: ${info.sideEffects.slice(0, 3).join(', ')}\n`;
          summary += `• ⚠️ Warning: ${info.warning}\n\n`;
        }
      });

      summary += `💬 You can ask me anything about these medicines — like "what if I miss a dose?" or "can I take Metformin with alcohol?"\n`;
      summary += `\nRemember: Always follow your doctor's exact instructions. This is for information only.`;

      setChatHistory(prev => [...prev, { role: 'ai', text: summary }]);
      setIsProcessing(false);
      setPrescriptionScanActive(false);
    }, 2500);
  };

  const sendMessage = async () => {
    if (!inputText().trim()) return;

    const userMsg = inputText().toLowerCase();
    const rawMsg = inputText();
    setChatHistory(prev => [...prev, { role: 'user', text: rawMsg }]);
    setInputText("");
    setIsProcessing(true);

    // Local medicine knowledge base lookup
    const matchedMed = Object.keys(MEDICINE_DB).find(key => userMsg.includes(key));
    if (matchedMed) {
      const info = MEDICINE_DB[matchedMed];
      await new Promise(r => setTimeout(r, 800));
      const reply = `**${matchedMed.charAt(0).toUpperCase() + matchedMed.slice(1)} — Medicine Info**\n\n• **Used for:** ${info.use}\n• **Typical Dose:** ${info.dose}\n• **Side Effects:** ${info.sideEffects.join(', ')}\n• **⚠️ Warning:** ${info.warning}\n\nFeel free to ask more, like "can I take this with food?" or "what if I miss a dose?"`;
      setChatHistory(prev => [...prev, { role: 'ai', text: reply }]);
      setIsProcessing(false);
      return;
    }

    // Fallback to backend AI
    try {
      const res = await fetch('http://localhost:3001/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: rawMsg })
      });
      const data = await res.json();
      setChatHistory(prev => [...prev, { role: 'ai', text: data.reply }]);
    } catch (err) {
      console.error(err);
      setChatHistory(prev => [...prev, { role: 'ai', text: "I couldn't connect to the AI server. Please check your symptoms or medicine name and try again." }]);
    } finally {
      setIsProcessing(false);
    }
  };


  const showDoctorOnMap = (doc: any) => {
    setSelectedDoctorMap(doc);
    if (!doc.latitude || !doc.longitude) return;

    setTimeout(() => {
      const mapEl = document.getElementById('doctor-location-map');
      if (!mapEl) return;

      if (doctorMapInstance) doctorMapInstance.remove();
      doctorMapInstance = L.map('doctor-location-map').setView([doc.latitude, doc.longitude], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(doctorMapInstance);

      const hospitalIcon = L.divIcon({
        className: 'hospital-marker-lg',
        html: `<div style="background: #00f2fe; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 15px #00f2fe;"></div>`
      });

      L.marker([doc.latitude, doc.longitude], { icon: hospitalIcon }).addTo(doctorMapInstance)
        .bindPopup(`<b>${doc.hospital}</b><br/>${doc.name} (${doc.category})`).openPopup();
    }, 100);
  };

  const handleBookAppointment = (e: Event) => {
    e.preventDefault();
    if (!bookingDate() || !bookingTime()) {
      alert("Please select both date and time.");
      return;
    }

    const doc = bookingDoctor();
    if (!doc) return;

    fetch('http://localhost:3001/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: 'P-1402',
        patientName: 'Sayan',
        doctorId: doc.id,
        doctorName: doc.name,
        hospital: doc.hospital,
        date: bookingDate(),
        time: bookingTime(),
        type: bookingType()
      })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          alert("Appointment booked successfully! Pending approval by Sub Admin.");
          setMyAppointments(prev => [data.appointment, ...prev]);
          setAllAppointments(prev => [data.appointment, ...prev]);
          setBookingDoctor(null);
          setBookingDate('');
          setBookingTime('');
          setActiveTab('appointments');
        }
      })
      .catch(console.error);
  };

  const handleRateDoctor = async (doctorId: number, rating: number) => {
    try {
      const res = await fetch(`http://localhost:3001/api/doctors/${doctorId}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientId: 'P-1402', rating })
      });
      const data = await res.json();
      if (data.success) {
        setDoctors(prev => prev.map(d => d.id === doctorId ? { ...d, rating: data.newRating } : d));
        setSelectedDoctorMap((prev: any) => prev ? { ...prev, rating: data.newRating } : null);
        alert(`Thank you for rating Dr. ${selectedDoctorMap()?.name || ''}! New verified rating is ${data.newRating} / 5.0.`);
      }
    } catch (err) {
      console.error(err);
      alert("Error submitting rating.");
    }
  };

  const categories = ['All', 'Cardiologist', 'Gynecologist', 'Pediatrics', 'Neurologist', 'Orthopedics', 'General Physician', 'Dermatologist', 'Ophthalmologist', 'Oncologist', 'Psychiatrist'];

  const doctorImages: { [key: string]: string } = {
    // Female Doctors
    'Dr. Alka Kriplani': 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400',
    'Dr. Firuza Parikh': 'https://images.unsplash.com/photo-1594824813586-b48d61741753?auto=format&fit=crop&q=80&w=400',
    'Dr. Suneeta Mittal': 'https://images.unsplash.com/photo-1527613426441-4da17471b66d?auto=format&fit=crop&q=80&w=400',
    'Dr. Soonu Udani': 'https://images.unsplash.com/photo-1614608682850-e0d6ed316d47?auto=format&fit=crop&q=80&w=400',
    'Dr. Jamuna Pai': 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400',
    'Dr. Rekha Sheth': 'https://images.unsplash.com/photo-1580894732475-8cb50436d40c?auto=format&fit=crop&q=80&w=400',
    // Male Doctors
    'Dr. Vivek Jawali': 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400',
    'Dr. Naresh Trehan': 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=400',
    'Dr. Devi Shetty': 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=400',
    'Dr. Anupam Sibal': 'https://images.unsplash.com/photo-1550831107-1553da8c8464?auto=format&fit=crop&q=80&w=400',
    'Dr. Y. K. Amdekar': 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400',
    'Dr. P. N. Tandon': 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=400',
    'Dr. Keki Turel': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
    'Dr. Sandeep Vaishya': 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=400',
    'Dr. Ashok Rajgopal': 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=400',
    'Dr. S. K. S. Marya': 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
    'Dr. Vikram Shah': 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
    'Dr. Randeep Guleria': 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=400',
    'Dr. Shashank Joshi': 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=400',
    'Dr. Sandeep Budhiraja': 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=400',
    'Dr. Sachith Abraham': 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&q=80&w=400',
    'Dr. Gullapalli N. Rao': 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&q=80&w=400',
    'Dr. Amar Agarwal': 'https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?auto=format&fit=crop&q=80&w=400',
    'Dr. Mahipal S. Sachdev': 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=400',
    'Dr. Suresh H. Advani': 'https://images.unsplash.com/photo-1463453091185-61582044d556?auto=format&fit=crop&q=80&w=400',
    'Dr. Raghu Ram': 'https://images.unsplash.com/photo-1521119989659-a83eee488004?auto=format&fit=crop&q=80&w=400',
    'Dr. Harit Chaturvedi': 'https://images.unsplash.com/photo-1542206395-9feb3edaa68d?auto=format&fit=crop&q=80&w=400',
    'Dr. Samir Parikh': 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&q=80&w=400',
    'Dr. Harish Shetty': 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80&w=400',
    'Dr. Vihang Vahia': 'https://images.unsplash.com/photo-1525450824786-227cbef70703?auto=format&fit=crop&q=80&w=400'
  };

  const getAvatar = (name: string) => {
    if (doctorImages[name]) return doctorImages[name];
    const isFemale = ['Alka', 'Firuza', 'Suneeta', 'Soonu', 'Jamuna', 'Rekha'].some(fn => name.includes(fn));
    return isFemale 
      ? "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400"
      : "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400";
  };

  const filteredDoctors = () => {
    let list = doctors();
    if (searchCategory() !== 'All') {
      list = list.filter(d => d.category === searchCategory());
    } else if (selectedCategory() !== 'All') {
      list = list.filter(d => d.category === selectedCategory());
    }
    if (searchDocName().trim()) {
      const q = searchDocName().toLowerCase();
      list = list.filter(d => d.name.toLowerCase().includes(q));
    }
    if (searchPlace().trim()) {
      const p = searchPlace().toLowerCase();
      list = list.filter(d => d.hospital.toLowerCase().includes(p) || (d.city && d.city.toLowerCase().includes(p)));
    }
    return list;
  };

  const navItems = [
    { href: '#overview', icon: Activity, label: 'Health Overview', id: 'overview' },
    { href: '#book-doctor', icon: User, label: 'Book Doctor', id: 'book-doctor' },
    { href: '#appointments', icon: FileText, label: 'My Appointments', id: 'appointments' },
  ];

  return (
    <div class="dashboard-layout">
      <Sidebar role="patient" navItems={navItems} activeId={activeTab()} onSelect={setActiveTab} />

      <main class="dashboard-content">
        <header class="dashboard-header">
          <div>
            <h1>Welcome back, <span class="text-gradient">Sayan</span></h1>
            <p class="text-secondary">Your daily health summary & portal access</p>
          </div>

          <div class="sos-container">
            <button
              class={`sos-circle-btn ${sosActive() ? 'active' : ''}`}
              onClick={triggerSOS}
              title="Connect instantly to nearest hospital & notify family"
            >
              <AlertTriangle size={28} />
              <span>SOS</span>
            </button>
          </div>
        </header>

        {/* TAB 1: HEALTH OVERVIEW */}
        {activeTab() === 'overview' && (
          <div style={{ "display": "flex", "flex-direction": "column", "gap": "1.5rem" }}>

            {/* AI Assistant - TOP */}
            <div class="ai-assistant glass-panel">
              <div class="ai-header">
                <Bot size={24} class="text-gradient" />
                <h2>Medicore AI Assistant</h2>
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

            {/* Minimal Vitals Strip */}
            <div class="glass-panel" style={{ "padding": "1.25rem 1.5rem" }}>
              <p class="text-xs font-bold uppercase tracking-wider text-secondary mb-3">Today's Vitals</p>
              <div style={{ "display": "grid", "grid-template-columns": "repeat(5, 1fr)", "gap": "0.75rem" }}>
                {/* Heart Rate */}
                <div style={{ "text-align": "center", "padding": "0.75rem 0.5rem", "background": "rgba(0, 242, 254, 0.07)", "border-radius": "12px", "border": "1px solid rgba(0, 242, 254, 0.15)" }}>
                  <Activity size={18} style={{ "color": "#00f2fe", "margin": "0 auto 0.4rem" }} />
                  <div style={{ "font-size": "1.2rem", "font-weight": "700", "color": "white" }}>72</div>
                  <div style={{ "font-size": "0.65rem", "color": "#00f2fe", "font-weight": "600" }}>bpm</div>
                  <div style={{ "font-size": "0.65rem", "color": "rgba(255,255,255,0.4)", "margin-top": "0.2rem" }}>Heart Rate</div>
                </div>
                {/* Blood Pressure */}
                <div style={{ "text-align": "center", "padding": "0.75rem 0.5rem", "background": "rgba(168, 85, 247, 0.07)", "border-radius": "12px", "border": "1px solid rgba(168, 85, 247, 0.15)" }}>
                  <HeartPulse size={18} style={{ "color": "#a855f7", "margin": "0 auto 0.4rem" }} />
                  <div style={{ "font-size": "1.2rem", "font-weight": "700", "color": "white" }}>120/80</div>
                  <div style={{ "font-size": "0.65rem", "color": "#a855f7", "font-weight": "600" }}>mmHg</div>
                  <div style={{ "font-size": "0.65rem", "color": "rgba(255,255,255,0.4)", "margin-top": "0.2rem" }}>Blood Pressure</div>
                </div>
                {/* Oxygen */}
                <div style={{ "text-align": "center", "padding": "0.75rem 0.5rem", "background": "rgba(46, 213, 115, 0.07)", "border-radius": "12px", "border": "1px solid rgba(46, 213, 115, 0.15)" }}>
                  <Activity size={18} style={{ "color": "#2ed573", "margin": "0 auto 0.4rem" }} />
                  <div style={{ "font-size": "1.2rem", "font-weight": "700", "color": "white" }}>98%</div>
                  <div style={{ "font-size": "0.65rem", "color": "#2ed573", "font-weight": "600" }}>SpO₂</div>
                  <div style={{ "font-size": "0.65rem", "color": "rgba(255,255,255,0.4)", "margin-top": "0.2rem" }}>Oxygen Level</div>
                </div>
                {/* Blood Sugar */}
                <div style={{ "text-align": "center", "padding": "0.75rem 0.5rem", "background": "rgba(255, 171, 0, 0.07)", "border-radius": "12px", "border": "1px solid rgba(255, 171, 0, 0.15)" }}>
                  <Activity size={18} style={{ "color": "#ffab00", "margin": "0 auto 0.4rem" }} />
                  <div style={{ "font-size": "1.2rem", "font-weight": "700", "color": "white" }}>95</div>
                  <div style={{ "font-size": "0.65rem", "color": "#ffab00", "font-weight": "600" }}>mg/dL</div>
                  <div style={{ "font-size": "0.65rem", "color": "rgba(255,255,255,0.4)", "margin-top": "0.2rem" }}>Blood Sugar</div>
                </div>
                {/* Overall Health Score */}
                <div style={{ "text-align": "center", "padding": "0.75rem 0.5rem", "background": "rgba(0, 242, 254, 0.07)", "border-radius": "12px", "border": "1px solid rgba(0, 242, 254, 0.15)" }}>
                  <Activity size={18} style={{ "color": "#00f2fe", "margin": "0 auto 0.4rem" }} />
                  <div style={{ "font-size": "1.2rem", "font-weight": "700", "color": "#00f2fe" }}>{healthScore()}</div>
                  <div style={{ "font-size": "0.65rem", "color": "#00f2fe", "font-weight": "600" }}>/ 100</div>
                  <div style={{ "font-size": "0.65rem", "color": "rgba(255,255,255,0.4)", "margin-top": "0.2rem" }}>Health Score</div>
                </div>
              </div>
            </div>

            {/* Digital Prescriptions */}
            <div class="prescriptions-section glass-panel">
              <h2>Digital Prescriptions</h2>
              <div class="prescription-list">
                <For each={prescriptions()}>
                  {(p) => (
                    <div class="prescription-card mb-3 p-3 border border-white-10 rounded-lg">
                      <div class="flex justify-between items-start mb-2">
                        <strong class="text-teal">{p.diagnosis}</strong>
                        <span class="text-xs text-secondary">{new Date(p.timestamp).toLocaleDateString()}</span>
                      </div>
                      <p class="text-sm mb-2">{p.medications}</p>
                      <div class="text-xs text-secondary">Ordered by: {p.doctorName}</div>
                    </div>
                  )}
                </For>
                {prescriptions().length === 0 && <p class="text-secondary text-center py-4">No prescriptions yet.</p>}
              </div>
            </div>

            {/* Emergency Tracking Map */}
            {sosActive() && (
              <div class="sos-tracking-panel glass-panel animate-fade-in">
                <div class="section-header">
                  <h2 class="text-danger flex items-center gap-2"><Navigation size={20} /> Live Ambulance Tracking</h2>
                  <span class="badge in-call">Ambulance Dispatched</span>
                </div>
                <div id="sos-map" style={{ height: "300px", "border-radius": "12px", "margin-top": "1rem" }}></div>
                <div class="tracking-info mt-4">
                  <div class="info-item">
                    <MapPin size={18} class="text-teal" />
                    <div>
                      <strong>Nearby Hospital:</strong>
                      <p>City General Hospital (2.4km away)</p>
                      <p class="text-xs text-secondary mt-1">Live GPS: {coords().lat.toFixed(4)}, {coords().lng.toFixed(4)}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: BOOK DOCTOR DIRECTORY */}
        {activeTab() === 'book-doctor' && (
          <div class="book-doctor-container">
            {/* Search & Filter Bar - Elevated Glowing Pop Up */}
            <div
              class="search-bar-container p-6 mb-8"
              style={{
                "display": "grid",
                "grid-template-columns": "repeat(4, 1fr)",
                "gap": "1rem",
                "align-items": "end",
                "background": "linear-gradient(135deg, rgba(13, 15, 23, 0.9) 0%, rgba(22, 27, 46, 0.9) 100%)",
                "backdrop-filter": "blur(20px)",
                "border": "1px solid rgba(0, 242, 254, 0.4)",
                "box-shadow": "0 8px 32px -8px rgba(0, 242, 254, 0.3), 0 0 20px rgba(168, 85, 247, 0.2)",
                "border-radius": "16px"
              }}
            >
              <div class="filter-group">
                <label class="text-xs font-bold mb-1 block uppercase tracking-wider" style={{ color: "#00f2fe" }}>Doctor Name</label>
                <input
                  type="text"
                  class="glass-input w-full"
                  placeholder="Enter doctor name..."
                  value={searchDocName()}
                  onInput={(e) => setSearchDocName(e.currentTarget.value)}
                  style={{ "background": "rgba(0, 0, 0, 0.6)", "border": "1px solid rgba(0, 242, 254, 0.3)", "border-radius": "10px", "color": "white", "padding": "0.65rem 1rem", "font-size": "0.9rem", "width": "100%", "box-sizing": "border-box" }}
                />
              </div>

              <div class="filter-group">
                <label class="text-xs font-bold mb-1 block uppercase tracking-wider" style={{ color: "#a855f7" }}>Specialty</label>
                <select
                  class="glass-input w-full"
                  value={searchCategory()}
                  onChange={(e) => setSearchCategory(e.currentTarget.value)}
                  style={{ "background": "rgba(0, 0, 0, 0.6)", "border": "1px solid rgba(168, 85, 247, 0.3)", "border-radius": "10px", "color": "white", "padding": "0.65rem 1rem", "font-size": "0.9rem", "width": "100%", "box-sizing": "border-box" }}
                >
                  <For each={categories}>
                    {(cat) => <option value={cat} style={{ background: "#1a1c23", color: "white" }}>{cat}</option>}
                  </For>
                </select>
              </div>

              <div class="filter-group">
                <label class="text-xs font-bold mb-1 block uppercase tracking-wider" style={{ color: "#00f2fe" }}>Date</label>
                <input
                  type="date"
                  class="glass-input w-full"
                  value={searchDate()}
                  onInput={(e) => {
                    setSearchDate(e.currentTarget.value);
                    setBookingDate(e.currentTarget.value);
                  }}
                  style={{ "background": "rgba(0, 0, 0, 0.6)", "border": "1px solid rgba(0, 242, 254, 0.3)", "border-radius": "10px", "color": "white", "padding": "0.65rem 1rem", "font-size": "0.9rem", "width": "100%", "box-sizing": "border-box" }}
                />
              </div>

              <div class="filter-group">
                <label class="text-xs font-bold mb-1 block uppercase tracking-wider" style={{ color: "#a855f7" }}>Place / Hospital</label>
                <input
                  type="text"
                  class="glass-input w-full"
                  placeholder="e.g. Mumbai, AIIMS..."
                  value={searchPlace()}
                  onInput={(e) => setSearchPlace(e.currentTarget.value)}
                  style={{ "background": "rgba(0, 0, 0, 0.6)", "border": "1px solid rgba(168, 85, 247, 0.3)", "border-radius": "10px", "color": "white", "padding": "0.65rem 1rem", "font-size": "0.9rem", "width": "100%", "box-sizing": "border-box" }}
                />
              </div>

              {(searchDocName() || searchCategory() !== 'All' || searchPlace()) ? (
                <div class="filter-group" style={{ "grid-column": "span 4" }}>
                  <button
                    class="btn-small danger"
                    onClick={() => {
                      setSearchDocName('');
                      setSearchCategory('All');
                      setSearchPlace('');
                      setSelectedCategory('All');
                    }}
                    style={{ "padding": "0.5rem 1.5rem", "border-radius": "8px", "font-weight": "bold" }}
                  >
                    Reset Filters
                  </button>
                </div>
              ) : null}
            </div>

            <div class="book-doctor-header mb-8">
              <div>
                <h2>Find & Book Specialized Doctors</h2>
                <p class="text-secondary">Browse verified doctors, view hospital locations, and schedule appointments instantly.</p>
              </div>
            </div>

            {/* Doctors Grid */}
            <div class="doctors-grid">
              <For each={filteredDoctors()}>
                {(doc) => {
                  return (
                    <div class="doctor-card">
                      <div class="doctor-card-header" style={{ "display": "flex", "align-items": "center", "gap": "1rem" }}>
                        <div class="doctor-avatar-container" style={{ "flex-shrink": "0" }}>
                          <img
                            src={getAvatar(doc.name)}
                            alt={doc.name}
                            class="doctor-avatar-img"
                            style={{ "width": "64px", "height": "64px", "border-radius": "50%", "object-fit": "cover", "border": "2px solid #00f2fe", "box-shadow": "0 0 10px rgba(0, 242, 254, 0.3)" }}
                          />
                        </div>
                        <div class="doctor-info">
                          <h3>{doc.name}</h3>
                          <span class="doctor-category">{doc.category}</span>
                          <div class="doctor-rating">
                            <Star size={16} fill="#fbbf24" />
                            <span>{doc.rating} / 5.0 Verified Rating</span>
                          </div>
                        </div>
                      </div>

                    <p class="doctor-cert"><strong>Certifications:</strong> {doc.certifications}</p>

                    <div class="doctor-meta">
                      <div class="doctor-meta-item">
                        <Building size={16} class="text-teal" />
                        <span><strong>Hospital:</strong> {doc.hospital}</span>
                      </div>
                      <div class="doctor-meta-item">
                        <Mail size={16} class="text-purple" />
                        <span><strong>Contact:</strong> {doc.email}</span>
                      </div>
                    </div>

                    {/* Quick Interactive Rating directly on Profile Card */}
                    {myAppointments().some((appt: any) => appt.doctor_name === doc.name) ? (
                      <div class="doctor-quick-rate">
                        <span class="text-xs text-secondary font-semibold">Rate Doctor:</span>
                        <div class="flex items-center gap-1">
                          <For each={[1, 2, 3, 4, 5]}>
                            {(star) => (
                              <button
                                type="button"
                                class="star-btn"
                                onClick={() => handleRateDoctor(doc.id, star)}
                                title={`Rate ${star} Stars`}
                              >
                                <Star size={18} fill={doc.rating >= star ? "#fbbf24" : "none"} color="#fbbf24" />
                              </button>
                            )}
                          </For>
                        </div>
                      </div>
                    ) : (
                      <div class="doctor-quick-rate locked">
                        <span class="text-xs text-secondary italic" style={{ color: "rgba(255,255,255,0.4)" }}>⭐ Book an appointment to unlock rating</span>
                      </div>
                    )}

                    {/* Real-time Doctor Availability & Schedule Status */}
                    {(() => {
                      const apptsForDoctorOnDate = allAppointments().filter(a => a.doctor_name === doc.name && a.date === searchDate());
                      return apptsForDoctorOnDate.length > 0 ? (
                        <div class="doctor-schedule-status occupied" style={{ "margin": "1rem 0", "padding": "0.75rem", "background": "rgba(255, 71, 87, 0.15)", "border": "1px solid rgba(255, 71, 87, 0.3)", "border-radius": "0.5rem" }}>
                          <div style={{ "display": "flex", "align-items": "center", "gap": "0.5rem", "color": "#ff4757", "font-weight": "bold", "font-size": "0.9rem" }}>
                            <span>🔴 Fully Booked for {searchDate()}</span>
                          </div>
                          <div style={{ "margin-top": "0.5rem", "font-size": "0.85rem", "color": "#ccc" }}>
                            <span>Scheduled Patients: </span>
                            <strong>{apptsForDoctorOnDate.map(a => `${a.patient_name} (${a.time})`).join(', ')}</strong>
                          </div>
                        </div>
                      ) : (
                        <div class="doctor-schedule-status free" style={{ "margin": "1rem 0", "padding": "0.75rem", "background": "rgba(46, 213, 115, 0.15)", "border": "1px solid rgba(46, 213, 115, 0.3)", "border-radius": "0.5rem" }}>
                          <div style={{ "display": "flex", "align-items": "center", "gap": "0.5rem", "color": "#2ed573", "font-weight": "bold", "font-size": "0.9rem" }}>
                            <span>🟢 Available on {searchDate()}</span>
                          </div>
                          <p style={{ "margin-top": "0.25rem", "font-size": "0.85rem", "color": "#aaa", "margin-bottom": "0" }}>No prior bookings. Slots are open for immediate consultation!</p>
                        </div>
                      );
                    })()}

                    <div class="doctor-actions" style={{ "display": "grid", "grid-template-columns": "1fr 1fr 1fr", "gap": "0.5rem" }}>
                      <button class="btn-map" onClick={() => showDoctorOnMap(doc)} style={{ "padding": "0.6rem 0.4rem", "font-size": "0.85rem" }}>
                        <MapPin size={14} />
                        <span>Location</span>
                      </button>
                      <button class="btn-book" onClick={() => { setBookingDoctor(doc); setBookingType('OFFLINE'); }} style={{ "padding": "0.6rem 0.4rem", "font-size": "0.85rem" }}>
                        <Calendar size={14} />
                        <span>Offline Booking</span>
                      </button>
                      <button
                        class="btn-map"
                        onClick={() => {
                          setBookingDoctor(doc);
                          setBookingType('ONLINE');
                        }}
                        style={{ "padding": "0.6rem 0.4rem", "font-size": "0.85rem", "background": "rgba(168, 85, 247, 0.2)", "border-color": "rgba(168, 85, 247, 0.4)", "color": "#c084fc" }}
                      >
                        <VideoIcon size={14} />
                        <span>Online Booking</span>
                      </button>
                    </div>
                  </div>
                );
              }}
              </For>
            </div>

            {/* Doctor Map Overlay Modal */}
            {selectedDoctorMap() && (
              <div class="modal-overlay" onClick={() => setSelectedDoctorMap(null)}>
                <div class="modal-card" onClick={(e) => e.stopPropagation()}>
                  <button class="modal-close" onClick={() => setSelectedDoctorMap(null)}>✕</button>
                  <h3 class="text-xl font-bold mb-1">{selectedDoctorMap().name}</h3>
                  <p class="text-teal mb-4">{selectedDoctorMap().hospital} Location</p>
                  <div id="doctor-location-map" style={{ height: "350px", "border-radius": "16px", border: "1px solid rgba(255,255,255,0.1)" }}></div>
                  <div class="mt-4 flex justify-end">
                    <button class="btn-book px-6 py-2" onClick={() => {
                      const doc = selectedDoctorMap();
                      setSelectedDoctorMap(null);
                      setBookingDoctor(doc);
                      setBookingType('OFFLINE');
                    }}>
                      Book Appointment Here
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Booking Modal */}
            {bookingDoctor() && (
              <div class="modal-overlay" onClick={() => setBookingDoctor(null)}>
                <div class="modal-card" onClick={(e) => e.stopPropagation()}>
                  <button class="modal-close" onClick={() => setBookingDoctor(null)}>✕</button>
                  <h3 class="text-2xl font-bold mb-2">{bookingType() === 'ONLINE' ? 'Book Online Video Consultation' : 'Book Offline Hospital Visit'}</h3>
                  <p class="text-secondary mb-6">Scheduling {bookingType() === 'ONLINE' ? 'video call' : 'hospital visit'} with <strong class="text-teal">{bookingDoctor().name}</strong> at {bookingDoctor().hospital}.</p>

                  <form onSubmit={handleBookAppointment}>
                    <div class="form-group">
                      <label>Select Date</label>
                      <input
                        type="date"
                        class="form-input"
                        value={bookingDate()}
                        onInput={(e) => setBookingDate(e.currentTarget.value)}
                        required
                      />
                    </div>
                    <div class="form-group">
                      <label>Select Preferred Time</label>
                      <input
                        type="time"
                        class="form-input"
                        value={bookingTime()}
                        onInput={(e) => setBookingTime(e.currentTarget.value)}
                        required
                      />
                    </div>
                    <div class="mt-8 flex gap-4">
                      <button type="button" class="btn-map flex-1" onClick={() => setBookingDoctor(null)}>Cancel</button>
                      <button type="submit" class="btn-book flex-1">Confirm Booking</button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MY APPOINTMENTS */}
        {activeTab() === 'appointments' && (
          <div class="appointments-container mt-4">
            <div class="section-header mb-6">
              <h2>My Appointments & Status</h2>
              <p class="text-secondary">Track your booking approvals from hospital sub-admins.</p>
            </div>

            <div class="glass-panel p-6">
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse" style={{ "min-width": "1150px" }}>
                  <thead>
                    <tr class="border-b border-white-10 text-secondary text-sm">
                      <th class="pb-4 px-4 font-semibold">Doctor</th>
                      <th class="pb-4 px-4 font-semibold">Hospital</th>
                      <th class="pb-4 px-4 font-semibold">Date & Time</th>
                      <th class="pb-4 px-4 font-semibold">Status</th>
                      <th class="pb-4 px-4 font-semibold">Rate Doctor</th>
                      <th class="pb-4 px-4 font-semibold">Digital Prescription</th>
                      <th class="pb-4 px-4 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={myAppointments()}>
                      {(appt) => (
                        <tr class="border-b border-white-5 hover:bg-white-5 transition-colors">
                          <td class="py-5 px-4 font-bold text-white whitespace-nowrap">
                            <div class="flex items-center gap-2">
                              <span>{appt.doctor_name}</span>
                              <span class="px-2 py-0.5 rounded text-xs font-bold" style={{ background: appt.type === 'ONLINE' ? 'rgba(168, 85, 247, 0.2)' : 'rgba(0, 242, 254, 0.2)', color: appt.type === 'ONLINE' ? '#c084fc' : '#00f2fe' }}>
                                {appt.type || 'OFFLINE'}
                              </span>
                            </div>
                          </td>
                          <td class="py-5 px-4 text-secondary pr-8">{appt.hospital}</td>
                          <td class="py-5 px-4 text-teal whitespace-nowrap">{appt.date} at {appt.time}</td>
                          <td class="py-5 px-4 whitespace-nowrap">
                            <span class={`appt-status-badge ${appt.status.toLowerCase()}`}>
                              {appt.status === 'PENDING' && '🕒 Pending Approval'}
                              {appt.status === 'APPROVED' && '✅ Approved'}
                              {appt.status === 'REJECTED' && '❌ Rejected'}
                            </span>
                          </td>
                          <td class="py-5 px-4 whitespace-nowrap">
                            <div class="flex items-center gap-1">
                              <For each={[1, 2, 3, 4, 5]}>
                                {(star) => {
                                  const doc = doctors().find(d => d.id === appt.doctor_id);
                                  const currentRating = doc ? doc.rating : 4.8;
                                  return (
                                    <button
                                      type="button"
                                      class="star-btn"
                                      onClick={() => handleRateDoctor(appt.doctor_id, star)}
                                      title={`Rate ${star} Stars`}
                                    >
                                      <Star size={16} fill={currentRating >= star ? "#fbbf24" : "none"} color="#fbbf24" />
                                    </button>
                                  );
                                }}
                              </For>
                            </div>
                          </td>
                          <td class="py-5 px-4 whitespace-nowrap">
                            {(() => {
                              const rx = prescriptions().find(p => p.doctor_name === appt.doctor_name);
                              return rx ? (
                                <button
                                  class="btn-map py-1.5 px-4 text-sm font-semibold text-teal"
                                  style={{ width: "auto", display: "inline-flex", "border-color": "rgba(0, 242, 254, 0.3)" }}
                                  onClick={() => {
                                    const content = `=================================================\n          MEDICORE DIGITAL PRESCRIPTION          \n=================================================\nDoctor: ${rx.doctor_name}\nPatient ID: ${rx.patient_id}\nDate: ${new Date(rx.timestamp).toLocaleString()}\n-------------------------------------------------\nDiagnosis:\n${rx.instructions || 'Routine Checkup'}\n\nMedications & Dosage:\n${rx.medications}\n-------------------------------------------------\n* Electronically verified & secured by Medicore *`;
                                    const blob = new Blob([content], { type: 'text/plain' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = `Prescription_${rx.doctor_name.replace(/\s+/g, '_')}.txt`;
                                    a.click();
                                    URL.revokeObjectURL(url);
                                  }}
                                >
                                  📄 Download
                                </button>
                              ) : (
                                <span class="text-xs text-secondary italic">⏳ Pending Visit</span>
                              );
                            })()}
                          </td>
                          <td class="py-5 px-4 whitespace-nowrap">
                            <div class="flex items-center gap-2">
                              <button class="btn-map py-1.5 px-4 text-sm font-semibold" style={{ width: "auto", display: "inline-flex" }} onClick={() => {
                                const doc = doctors().find(d => d.name === appt.doctor_name);
                                if (doc) showDoctorOnMap(doc);
                                else alert(`Hospital Location: ${appt.hospital}`);
                              }}>
                                View Hospital
                              </button>
                              {appt.type === 'ONLINE' && (
                                <button
                                  class="btn-book py-1.5 px-4 text-sm font-semibold"
                                  style={{ width: "auto", display: "inline-flex", background: appt.status === 'APPROVED' ? "linear-gradient(135deg, #a855f7 0%, #6366f1 100%)" : "rgba(255,255,255,0.1)", cursor: appt.status === 'APPROVED' ? "pointer" : "not-allowed", opacity: appt.status === 'APPROVED' ? 1 : 0.5 }}
                                  disabled={appt.status !== 'APPROVED'}
                                  onClick={() => {
                                    const doc = doctors().find(d => d.name === appt.doctor_name);
                                    const docName = doc ? doc.name : appt.doctor_name;
                                    socket.emit('initiate_call', { patientId: 'P-1402', patientName: 'Sayan', doctorName: docName });
                                    alert(`Joining Approved Secure Video Consultation with ${docName}...`);
                                  }}
                                >
                                  {appt.status === 'APPROVED' ? '📹 Join Call' : '🔒 Awaiting Approval'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </For>
                    {myAppointments().length === 0 && (
                      <tr>
                        <td colSpan={6} class="text-center py-8 text-secondary">
                          No appointments booked yet. Go to 'Book Doctor' to schedule your first visit!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}


      </main>
    </div>
  );
};

export default PatientDashboard;

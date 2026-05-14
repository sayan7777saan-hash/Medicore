const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const db = require('./database');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Basic API Routes
app.get('/api/vitals/:patientId', (req, res) => {
  const patientId = req.params.patientId;
  db.all('SELECT * FROM vitals WHERE patient_id = ? ORDER BY timestamp DESC LIMIT 10', [patientId], (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows);
  });
});

app.post('/api/ai/chat', (req, res) => {
  const { message } = req.body;
  console.log(`Received AI chat request: "${message}"`);
  
  // Simple rule-based AI mock response
  let reply = "I'm analyzing your request.";
  
  const lowerMsg = message.toLowerCase();
  if (lowerMsg.includes('prescription') || lowerMsg.includes('scan')) {
    reply = "I've analyzed the uploaded prescription. No anomalies detected. Your predictive risk factor is low. Keep up the good work!";
  } else if (lowerMsg.includes('pain') || lowerMsg.includes('hurt')) {
    reply = "I'm sorry you're in pain. I recommend scheduling a telemedicine call with Dr. Jenkins.";
  } else if (lowerMsg.includes('hello') || lowerMsg.includes('hi')) {
    reply = "Hello! How can AegisHealth AI assist you today?";
  } else {
    reply = "Based on your latest vitals and the provided context, everything looks stable. Would you like to log this symptom?";
  }

  res.json({ reply });
});

// WebSockets for Real-time features (Telemedicine & SOS)
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  socket.on('join_role', (role) => {
    socket.join(role); // e.g., 'admin', 'doctor', 'patient'
    console.log(`Socket ${socket.id} joined role: ${role}`);
  });

  socket.on('trigger_sos', (data) => {
    console.log('SOS Triggered by patient:', data.patientId);
    // Broadcast to admins and doctors
    io.to('admin').to('doctor').emit('sos_alert', {
      patientId: data.patientId,
      message: data.message || 'Emergency SOS Activated',
      timestamp: new Date().toISOString()
    });
    
    // Save to DB
    db.run('INSERT INTO sos_alerts (patient_id, status) VALUES (?, ?)', [data.patientId, 'ACTIVE']);
  });

  // Simple WebRTC Signaling Mock for Telemedicine
  socket.on('join_call', (data) => {
    socket.to(data.roomId).emit('user_joined_call', { userId: socket.id });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`AegisHealth Backend running on http://localhost:${PORT}`);
});

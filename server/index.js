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

// --- Auth Endpoints ---
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role } = req.body;
  db.run('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
    [name, email, password, role || 'patient'], function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, id: this.lastID });
    });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  db.get('SELECT * FROM users WHERE email = ? AND password = ?', [email, password], (err, user) => {
    if (err) res.status(500).json({ error: err.message });
    else if (user) res.json(user);
    else res.status(401).json({ error: 'Invalid credentials' });
  });
});

// --- Medication Endpoints ---
app.get('/api/medications/:userId', (req, res) => {
  db.all('SELECT * FROM medications WHERE user_id = ?', [req.params.userId], (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows || []);
  });
});

app.post('/api/medications', (req, res) => {
  const { userId, name, time } = req.body;
  db.run('INSERT INTO medications (user_id, name, time) VALUES (?, ?, ?)', [userId, name, time], function (err) {
    if (err) res.status(500).json({ error: err.message });
    else res.json({ id: this.lastID });
  });
});

// --- Family Contacts Endpoints ---
app.get('/api/contacts/:userId', (req, res) => {
  db.all('SELECT * FROM family_contacts WHERE user_id = ?', [req.params.userId], (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows || []);
  });
});

app.post('/api/contacts', (req, res) => {
  const { userId, name, phone } = req.body;
  db.run('INSERT INTO family_contacts (user_id, name, phone) VALUES (?, ?, ?)', [userId, name, phone], function (err) {
    if (err) res.status(500).json({ error: err.message });
    else res.json({ id: this.lastID });
  });
});

// Basic API Routes
app.get('/api/vitals/:patientId', (req, res) => {
  const patientId = req.params.patientId;
  db.all('SELECT * FROM vitals WHERE patient_id = ? ORDER BY timestamp DESC LIMIT 10', [patientId], (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows);
  });
});

// Prescription Endpoints
app.get('/api/prescriptions/:patientId', (req, res) => {
  const patientId = req.params.patientId;
  db.all('SELECT * FROM prescriptions WHERE patient_id = ? ORDER BY timestamp DESC', [patientId], (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows);
  });
});

app.post('/api/prescriptions', (req, res) => {
  const { patientId, doctorName, diagnosis, medications } = req.body;
  db.run('INSERT INTO prescriptions (patient_id, doctor_name, diagnosis, medications) VALUES (?, ?, ?, ?)',
    [patientId, doctorName, diagnosis, medications], function (err) {
      if (err) return res.status(500).json({ error: err.message });

      // Notify patient via socket
      io.to('patient').emit('prescription_received', {
        id: this.lastID,
        doctorName,
        diagnosis,
        medications,
        timestamp: new Date().toISOString()
      });

      res.json({ success: true, id: this.lastID });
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
    reply = "Hello! How can Medicore AI assist you today?";
  } else {
    reply = "Based on your latest vitals and the provided context, everything looks stable. Would you like to log this symptom?";
  }

  res.json({ reply });
});

// --- Doctors & Appointments Endpoints ---
app.get('/api/doctors', (req, res) => {
  db.all('SELECT * FROM doctors', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });

    // If fewer than 30 doctors exist, re-seed with full list sequentially
    if (!rows || rows.length < 30) {
      db.serialize(() => {
        db.run('DELETE FROM doctors');
        const seedDoctors = [
          // Cardiologist
          ['Dr. Vivek Jawali', 'Cardiologist', 'MBBS, MS, MCh, Chairman Cardiothoracic Surgery', 4.9, 'v.jawali@fortis.in', 'Fortis Hospital, Bangalore', 12.8916, 77.5980],
          ['Dr. Naresh Trehan', 'Cardiologist', 'MBBS, FAHA, Padma Bhushan, Chairman & MD', 4.8, 'n.trehan@medanta.org', 'Medanta The Medicity, Gurugram', 28.4312, 77.0498],
          ['Dr. Devi Shetty', 'Cardiologist', 'MBBS, MS, FRCS, Padma Bhushan, Founder Narayana Health', 4.9, 'd.shetty@narayanahealth.org', 'Narayana Institute of Cardiac Sciences', 12.8156, 77.6912],
          // Gynecologist
          ['Dr. Alka Kriplani', 'Gynecologist', 'MBBS, MD, FRCOG, Padma Shri, Former HOD AIIMS', 4.9, 'a.kriplani@aiims.edu', 'AIIMS, New Delhi', 28.5672, 77.2100],
          ['Dr. Firuza Parikh', 'Gynecologist', 'MBBS, MD, Director Assisted Reproduction', 4.8, 'f.parikh@jaslokhospital.net', 'Jaslok Hospital, Mumbai', 18.9715, 72.8087],
          ['Dr. Suneeta Mittal', 'Gynecologist', 'MBBS, MD, Director Obstetrics & Gynecology', 4.7, 's.mittal@fortis.in', 'Fortis Memorial Research Institute', 28.4595, 77.0726],
          // Pediatrics
          ['Dr. Anupam Sibal', 'Pediatrics', 'MBBS, MD, FIMSA, Group Medical Director', 4.9, 'a.sibal@apollohospitals.com', 'Indraprastha Apollo Hospital, Delhi', 28.5414, 77.2845],
          ['Dr. Y. K. Amdekar', 'Pediatrics', 'MBBS, MD, DCH, Former President Indian Academy of Pediatrics', 4.8, 'yk.amdekar@wockhardthospitals.com', 'Wockhardt Hospital, Mumbai', 18.9750, 72.8258],
          ['Dr. Soonu Udani', 'Pediatrics', 'MBBS, MD, Director Pediatric Intensive Care', 4.8, 's.udani@srcc.in', 'SRCC Childrens Hospital, Mumbai', 18.9811, 72.8152],
          // Neurologist
          ['Dr. P. N. Tandon', 'Neurologist', 'MBBS, MS, FRCS, Padma Vibhushan, Professor Emeritus AIIMS', 4.9, 'pn.tandon@aiims.edu', 'AIIMS, New Delhi', 28.5672, 77.2100],
          ['Dr. Keki Turel', 'Neurologist', 'MBBS, MS, FICS, Professor of Neurosurgery', 4.8, 'k.turel@bombayhospital.com', 'Bombay Hospital & Medical Research Centre', 18.9402, 72.8285],
          ['Dr. Sandeep Vaishya', 'Neurologist', 'MBBS, MS, MCh, Executive Director Neurosurgery', 4.9, 's.vaishya@fortis.in', 'Fortis Memorial Research Institute', 28.4595, 77.0726],
          // Orthopedics
          ['Dr. Ashok Rajgopal', 'Orthopedics', 'MBBS, MS, MCh, Padma Shri, Group Chairman Orthopedics', 4.9, 'a.rajgopal@medanta.org', 'Medanta The Medicity, Gurugram', 28.4312, 77.0498],
          ['Dr. S. K. S. Marya', 'Orthopedics', 'MBBS, MS, MCh, Chairman Bone & Joint Institute', 4.8, 'sks.marya@maxhealthcare.com', 'Max Super Speciality Hospital, Saket', 28.5275, 77.2120],
          ['Dr. Vikram Shah', 'Orthopedics', 'MBBS, MS, Founder & Chairman Shalby Hospitals', 4.8, 'v.shah@shalby.in', 'Shalby Multi-Specialty Hospital, Ahmedabad', 23.0284, 72.5117],
          // General Physician
          ['Dr. Randeep Guleria', 'General Physician', 'MBBS, MD, Padma Shri, Former Director AIIMS', 4.9, 'r.guleria@medanta.org', 'Medanta The Medicity, Gurugram', 28.4312, 77.0498],
          ['Dr. Shashank Joshi', 'General Physician', 'MBBS, MD, DM, Padma Shri, Dean Indian College of Physicians', 4.8, 's.joshi@lilavatihospital.com', 'Lilavati Hospital & Research Centre, Mumbai', 19.0514, 72.8277],
          ['Dr. Sandeep Budhiraja', 'General Physician', 'MBBS, MD, Group Medical Director', 4.7, 's.budhiraja@maxhealthcare.com', 'Max Super Speciality Hospital, Saket', 28.5275, 77.2120],
          // Dermatologist
          ['Dr. Jamuna Pai', 'Dermatologist', 'MBBS, Pioneer in Aesthetic Medicine & Cosmetology', 4.8, 'j.pai@skinflair.in', 'SkinLab Mumbai', 19.0552, 72.8310],
          ['Dr. Rekha Sheth', 'Dermatologist', 'MBBS, MD, Founder President Cosmetic Dermatology Society', 4.9, 'r.sheth@yuva.in', 'Yuva Skin & Hair Clinic, Mumbai', 19.0600, 72.8350],
          ['Dr. Sachith Abraham', 'Dermatologist', 'MBBS, MD, DDD, Senior Consultant Dermatology', 4.7, 's.abraham@manipalhospitals.com', 'Manipal Hospital, Bangalore', 12.9592, 77.6485],
          // Ophthalmologist
          ['Dr. Gullapalli N. Rao', 'Ophthalmologist', 'MBBS, MS, FACS, Padma Shri, Founder LVPEI', 4.9, 'gn.rao@lvpei.org', 'L V Prasad Eye Institute, Hyderabad', 17.4239, 78.4287],
          ['Dr. Amar Agarwal', 'Ophthalmologist', 'MBBS, MS, FRCS, Chairman Dr. Agarwals Eye Hospital', 4.8, 'a.agarwal@agarwaleye.com', 'Dr. Agarwals Eye Hospital, Chennai', 13.0475, 80.2522],
          ['Dr. Mahipal S. Sachdev', 'Ophthalmologist', 'MBBS, MD, Padma Shri, Chairman Centre for Sight', 4.8, 'm.sachdev@centreforsight.net', 'Centre for Sight, New Delhi', 28.5600, 77.2000],
          // Oncologist
          ['Dr. Suresh H. Advani', 'Oncologist', 'MBBS, MD, FICP, Padma Bhushan, Pioneer in Bone Marrow Transplant', 4.9, 's.advani@jaslokhospital.net', 'Jaslok Hospital, Mumbai', 18.9715, 72.8087],
          ['Dr. Raghu Ram', 'Oncologist', 'MBBS, MS, FRCS, Padma Shri, Director Breast Oncology', 4.9, 'r.ram@kimshospitals.com', 'KIMS Hospitals, Hyderabad', 17.4435, 78.4900],
          ['Dr. Harit Chaturvedi', 'Oncologist', 'MBBS, MS, MCh, Chairman Cancer Care', 4.8, 'h.chaturvedi@maxhealthcare.com', 'Max Super Speciality Hospital, Saket', 28.5275, 77.2120],
          // Psychiatrist
          ['Dr. Samir Parikh', 'Psychiatrist', 'MBBS, MD, DPM, Director Mental Health & Behavioral Sciences', 4.8, 's.parikh@fortis.in', 'Fortis Healthcare, Delhi', 28.5550, 77.2600],
          ['Dr. Harish Shetty', 'Psychiatrist', 'MBBS, MD, Senior Social Psychiatrist', 4.8, 'h.shetty@drLhiranandani.com', 'Dr L Hiranandani Hospital, Mumbai', 19.1186, 72.9072],
          ['Dr. Vihang Vahia', 'Psychiatrist', 'MBBS, MD, DPM, Professor Emeritus', 4.7, 'v.vahia@breachcandyhospital.org', 'Breach Candy Hospital, Mumbai', 18.9700, 72.805]
        ];
        const stmt = db.prepare('INSERT INTO doctors (name, category, certifications, rating, email, hospital, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        seedDoctors.forEach(doc => stmt.run(doc));
        stmt.finalize();
        console.log('Auto-seeded 30 Indian doctors into database sequentially.');

        db.all('SELECT * FROM doctors', [], (err, newRows) => {
          res.json(newRows || []);
        });
      });
    } else {
      res.json(rows);
    }
  });
});

app.post('/api/doctors/:id/rate', (req, res) => {
  const { id } = req.params;
  const { patientId, rating } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  db.run('INSERT INTO doctor_ratings (doctor_id, patient_id, rating) VALUES (?, ?, ?)', [id, patientId || 'P-1402', rating], function (err) {
    if (err) return res.status(500).json({ error: err.message });

    // Calculate new average rating
    db.get('SELECT AVG(rating) as avgRating FROM doctor_ratings WHERE doctor_id = ?', [id], (err, row) => {
      const patientAvg = row && row.avgRating ? row.avgRating : rating;

      db.get('SELECT rating FROM doctors WHERE id = ?', [id], (err, doc) => {
        const baseRating = doc ? doc.rating : 4.8;
        const blendedRating = Math.round(((baseRating * 5) + patientAvg) / 6 * 10) / 10;

        db.run('UPDATE doctors SET rating = ? WHERE id = ?', [blendedRating, id], (err) => {
          if (err) return res.status(500).json({ error: err.message });
          res.json({ success: true, newRating: blendedRating });
        });
      });
    });
  });
});

app.post('/api/appointments', (req, res) => {
  const { patientId, patientName, doctorId, doctorName, hospital, date, time, type } = req.body;
  const apptType = type || 'OFFLINE';
  db.run('INSERT INTO appointments (patient_id, patient_name, doctor_id, doctor_name, hospital, date, time, status, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [patientId, patientName || 'Sayan', doctorId, doctorName, hospital, date, time, 'PENDING', apptType], function (err) {
      if (err) return res.status(500).json({ error: err.message });

      const newAppt = {
        id: this.lastID,
        patient_id: patientId,
        patient_name: patientName || 'Sayan',
        doctor_id: doctorId,
        doctor_name: doctorName,
        hospital,
        date,
        time,
        status: 'PENDING',
        type: apptType,
        timestamp: new Date().toISOString()
      };

      // Notify admin/sub-admin via socket
      io.to('admin').emit('new_appointment_pending', newAppt);

      res.json({ success: true, appointment: newAppt });
    });
});

app.get('/api/appointments/:patientId', (req, res) => {
  db.all('SELECT * FROM appointments WHERE patient_id = ? ORDER BY timestamp DESC', [req.params.patientId], (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows || []);
  });
});

app.get('/api/admin/appointments', (req, res) => {
  db.all('SELECT * FROM appointments ORDER BY timestamp DESC', [], (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows || []);
  });
});

app.post('/api/admin/appointments/:id/status', (req, res) => {
  const { status } = req.body;
  const id = req.params.id;
  db.run('UPDATE appointments SET status = ? WHERE id = ?', [status, id], function (err) {
    if (err) return res.status(500).json({ error: err.message });

    // Fetch updated appointment to notify patient
    db.get('SELECT * FROM appointments WHERE id = ?', [id], (err, appt) => {
      if (!err && appt) {
        io.emit('appointment_status_updated', appt);
      }
    });

    res.json({ success: true, status });
  });
});

app.post('/api/prescriptions', (req, res) => {
  const { patientId, doctorName, medications, instructions, diagnosis } = req.body;
  const finalInstructions = diagnosis || instructions || 'Routine Checkup';
  db.run('INSERT INTO prescriptions (patient_id, doctor_name, medications, instructions) VALUES (?, ?, ?, ?)',
    [patientId || 'P-1402', doctorName || 'Dr. Sarah Jenkins', medications, finalInstructions], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      
      const newRx = {
        id: this.lastID,
        patient_id: patientId || 'P-1402',
        doctor_name: doctorName || 'Dr. Sarah Jenkins',
        medications,
        instructions: finalInstructions,
        timestamp: new Date().toISOString()
      };
      
      io.to('patient').emit('prescription_received', newRx);
      res.json({ success: true, prescription: newRx });
    });
});

app.get('/api/prescriptions/:patientId', (req, res) => {
  db.all('SELECT * FROM prescriptions WHERE patient_id = ? ORDER BY timestamp DESC', [req.params.patientId], (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows || []);
  });
});

// WebSockets for Real-time features (Telemedicine & SOS)
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  socket.on('join_role', (role) => {
    socket.join(role); // e.g., 'admin', 'doctor', 'patient'
    console.log(`Socket ${socket.id} joined role: ${role}`);
  });

  socket.on('trigger_sos', (data) => {
    console.log('SOS Triggered with location:', data.latitude, data.longitude);

    // Fetch family contacts or use default mock family members
    db.all('SELECT * FROM family_contacts WHERE user_id = ?', [data.patientId || 'P-1402'], (err, contacts) => {
      const familyList = contacts && contacts.length > 0 ? contacts : [
        { name: 'Jane Doe (Wife)', phone: '+1 (555) 019-2834' },
        { name: 'Robert Doe (Son)', phone: '+1 (555) 019-5678' }
      ];

      const alertPayload = {
        patientId: data.patientId,
        patientName: data.patientName || 'Sayan',
        latitude: data.latitude,
        longitude: data.longitude,
        nearestHospital: 'City General Hospital (Emergency Trauma Center)',
        hospitalPhone: '+1 (555) 911-0001',
        familyNotified: familyList,
        message: data.message || 'EMERGENCY SOS: Immediate Ambulance & Hospital Call Initiated',
        timestamp: new Date().toISOString()
      };

      // Broadcast to admins/doctors and send confirmation back to patient
      io.to('admin').to('doctor').emit('sos_alert', alertPayload);
      socket.emit('sos_confirmation', alertPayload);

      // Save alert to DB
      db.run('INSERT INTO sos_alerts (patient_id, status, latitude, longitude) VALUES (?, ?, ?, ?)',
        [data.patientId, 'ACTIVE', data.latitude, data.longitude]);
    });
  });

  // WebRTC Signaling Mock for Telemedicine
  socket.on('initiate_call', (data) => {
    console.log('Call initiated by patient:', data.patientId, 'for doctor:', data.doctorName);
    io.to('doctor').emit('incoming_call', {
      patientId: data.patientId,
      patientName: data.patientName,
      doctorName: data.doctorName,
      roomId: socket.id // Using socket ID as a simple room ID
    });
  });

  socket.on('answer_call', (data) => {
    console.log('Call answered by doctor for room:', data.roomId);
    socket.to(data.roomId).emit('call_accepted', {
      doctorId: socket.id,
      doctorName: data.doctorName
    });
  });

  socket.on('join_call', (data) => {
    socket.to(data.roomId).emit('user_joined_call', { userId: socket.id });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Medicore Backend running on http://localhost:${PORT}`);
});

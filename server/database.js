const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'healthcare.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    db.run(`CREATE TABLE IF NOT EXISTS vitals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER,
      heart_rate INTEGER,
      blood_pressure TEXT,
      oxygen_level INTEGER,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS sos_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER,
      status TEXT,
      latitude REAL,
      longitude REAL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS prescriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id TEXT,
      doctor_name TEXT,
      diagnosis TEXT,
      medications TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT UNIQUE,
      password TEXT,
      role TEXT,
      language TEXT DEFAULT 'en',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS medications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT,
      time TEXT,
      taken INTEGER DEFAULT 0,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS family_contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT,
      phone TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS doctors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      category TEXT,
      certifications TEXT,
      rating REAL,
      email TEXT,
      hospital TEXT,
      latitude REAL,
      longitude REAL
    )`, (err) => {
      if (!err) {
        db.get('SELECT COUNT(*) as count FROM doctors', (err, row) => {
          if (row && row.count === 0) {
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
            console.log('Seeded initial doctors data.');
          }
        });
      }
    });

    db.run(`CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id TEXT,
      patient_name TEXT,
      doctor_id INTEGER,
      doctor_name TEXT,
      hospital TEXT,
      date TEXT,
      time TEXT,
      status TEXT DEFAULT 'PENDING',
      type TEXT DEFAULT 'OFFLINE',
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
      if (!err) {
        db.run("ALTER TABLE appointments ADD COLUMN type TEXT DEFAULT 'OFFLINE'", (err) => {});
      }
    });

    db.run(`CREATE TABLE IF NOT EXISTS doctor_ratings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doctor_id INTEGER,
      patient_id TEXT,
      rating INTEGER,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS prescriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id TEXT,
      doctor_name TEXT,
      medications TEXT,
      instructions TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
  }
});

module.exports = db;

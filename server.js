import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

// Initialize SQLite Database
const db = new sqlite3.Database(join(__dirname, 'database.sqlite'), (err) => {
  if (err) console.error('Database opening error: ', err);
});

db.serialize(() => {
  // Create tables
  db.run(`CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    company TEXT,
    salary TEXT,
    time TEXT,
    locationLat REAL,
    locationLng REAL,
    address TEXT,
    distance TEXT,
    requirements TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    jobId INTEGER,
    title TEXT,
    company TEXT,
    status TEXT,
    date TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS cv (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    age TEXT,
    phone TEXT,
    education TEXT,
    previousWork TEXT,
    experience TEXT,
    motivationalText TEXT
  )`);

  // Insert mock jobs if empty
  db.get("SELECT COUNT(*) as count FROM jobs", (err, row) => {
    if (row.count === 0) {
      const stmt = db.prepare("INSERT INTO jobs (title, company, salary, time, locationLat, locationLng, address, distance, requirements) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
      stmt.run('مبرمج واجهات أمامية', 'شركة التقنية الحديثة', '800$ - 1200$', 'دوام كامل (8 ساعات)', 33.3152, 44.3661, 'بغداد, المنصور', '1.2 كم', 'خبرة سنتين في React.');
      stmt.run('مصمم جرافيك', 'وكالة الإبداع', '600$ - 900$', 'دوام جزئي (5 ساعات)', 33.3000, 44.4000, 'بغداد, الكرادة', '3.5 كم', 'إتقان فوتوشوب واليستريتور.');
      stmt.run('مسؤول مبيعات', 'الشركة التجارية', '500$ + عمولة', 'دوام كامل (8 ساعات)', 33.3300, 44.3500, 'بغداد, حي الجامعة', '2.1 كم', 'لباقة في الكلام.');
      stmt.finalize();
    }
  });
  
  db.get("SELECT COUNT(*) as count FROM applications", (err, row) => {
    if (row.count === 0) {
      const stmt = db.prepare("INSERT INTO applications (jobId, title, company, status, date) VALUES (?, ?, ?, ?, ?)");
      stmt.run(1, 'مبرمج واجهات أمامية', 'شركة التقنية الحديثة', 'pending', 'قبل يومين');
      stmt.run(2, 'مصمم جرافيك', 'وكالة الإبداع', 'accepted', 'قبل أسبوع');
      stmt.finalize();
    }
  });
});

// API Routes
app.get('/api/jobs', (req, res) => {
  db.all("SELECT * FROM jobs", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    // Format location
    const formattedJobs = rows.map(job => ({
      ...job,
      location: [job.locationLat, job.locationLng]
    }));
    res.json(formattedJobs);
  });
});

app.post('/api/jobs', (req, res) => {
  const { title, company, salary, time, locationLat, locationLng, address, distance, requirements } = req.body;
  const stmt = db.prepare("INSERT INTO jobs (title, company, salary, time, locationLat, locationLng, address, distance, requirements) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
  stmt.run(title, company || 'مستخدم جديد', salary, time, locationLat || 33.32, locationLng || 44.38, address, distance || 'قريب منك', requirements, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, message: 'Job added successfully' });
  });
});

app.get('/api/applications', (req, res) => {
  db.all("SELECT * FROM applications", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/applications', (req, res) => {
  const { jobId, title, company } = req.body;
  const stmt = db.prepare("INSERT INTO applications (jobId, title, company, status, date) VALUES (?, ?, ?, ?, ?)");
  stmt.run(jobId, title, company, 'pending', 'الآن', function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, message: 'Application sent successfully' });
  });
});

app.get('/api/cv', (req, res) => {
  db.get("SELECT * FROM cv ORDER BY id DESC LIMIT 1", [], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(row || {});
  });
});

app.post('/api/cv', (req, res) => {
  const { name, age, phone, education, previousWork, experience, motivationalText } = req.body;
  const stmt = db.prepare("INSERT INTO cv (name, age, phone, education, previousWork, experience, motivationalText) VALUES (?, ?, ?, ?, ?, ?, ?)");
  stmt.run(name, age, phone, education, previousWork, experience, motivationalText, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, message: 'CV updated successfully' });
  });
});

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});

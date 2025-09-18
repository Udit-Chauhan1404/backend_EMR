// server.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');
const FRONTEND_DIR = path.join(__dirname, 'frontend');

app.use(cors());
app.use(express.json());
app.use(express.static(FRONTEND_DIR));

// Helpers
function loadDB() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ patients: [] }, null, 2));
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (err) {
    console.error('Error parsing data.json — returning empty DB', err);
    return { patients: [] };
  }
}
function saveDB(db) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

// Routes
app.get('/api/patients', (req, res) => {
  const db = loadDB();
  res.json(db.patients);
});

app.get('/api/patients/:mrn', (req, res) => {
  const db = loadDB();
  const mrn = Number(req.params.mrn);
  const p = db.patients.find(x => x.mrn === mrn);
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  res.json(p);
});

app.post('/api/patients', (req, res) => {
  const db = loadDB();
  const { name, age, gender, cond } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  // create unique MRN
  let mrn;
  do {
    mrn = Math.floor(Math.random() * 9000) + 1000;
  } while (db.patients.some(x => x.mrn === mrn));

  const patient = {
    mrn,
    name,
    age: age ? Number(age) : null,
    gender: gender || '',
    cond: cond || '',
    tests: [],
    notes: [],
    medicines: []
  };
  db.patients.push(patient);
  saveDB(db);
  res.status(201).json(patient);
});

app.post('/api/patients/:mrn/tests', (req, res) => {
  const db = loadDB();
  const mrn = Number(req.params.mrn);
  const p = db.patients.find(x => x.mrn === mrn);
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  const { type, value, note, date } = req.body;
  p.tests.push({ type, value: Number(value), note: note || '', date: date || new Date().toISOString().split('T')[0] });
  saveDB(db);
  res.json(p);
});

app.post('/api/patients/:mrn/notes', (req, res) => {
  const db = loadDB();
  const mrn = Number(req.params.mrn);
  const p = db.patients.find(x => x.mrn === mrn);
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  const { text, date } = req.body;
  p.notes.push({ text, date: date || new Date().toISOString().split('T')[0] });
  saveDB(db);
  res.json(p);
});

app.delete('/api/patients/:mrn/notes/last', (req, res) => {
  const db = loadDB();
  const mrn = Number(req.params.mrn);
  const p = db.patients.find(x => x.mrn === mrn);
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  if (p.notes && p.notes.length) p.notes.pop();
  saveDB(db);
  res.json(p);
});

app.post('/api/patients/:mrn/medicines', (req, res) => {
  const db = loadDB();
  const mrn = Number(req.params.mrn);
  const p = db.patients.find(x => x.mrn === mrn);
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  const { name, dose, freq, duration } = req.body;
  p.medicines.push({ name, dose, freq, duration });
  saveDB(db);
  res.json(p);
});

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});

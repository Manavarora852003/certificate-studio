require('dotenv').config();
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'certificates.json');
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;
const ADMIN_HASH = ADMIN_PASSWORD ? bcrypt.hashSync(ADMIN_PASSWORD, 10) : null;
if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12 || !SESSION_SECRET || SESSION_SECRET.length < 32) {
  console.error('Set ADMIN_PASSWORD (12+ chars) and SESSION_SECRET (32+ chars) environment variables before starting.');
  process.exit(1);
}
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, '[]');
const readDB = () => { try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return []; } };
const writeDB = rows => fs.writeFileSync(DB_FILE, JSON.stringify(rows, null, 2));
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  name: 'certstudio.sid', secret: SESSION_SECRET, resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, 'public')));
const requireAdmin = (req, res, next) => req.session && req.session.admin ? next() : res.status(401).json({ error: 'Admin login required' });
const clean = v => String(v ?? '').trim().slice(0, 500);

app.get('/api/session', (req, res) => res.json({ authenticated: !!req.session.admin, username: req.session.admin ? ADMIN_USERNAME : null }));
app.post('/api/login', async (req, res) => {
  const username = clean(req.body.username);
  const password = String(req.body.password || '');
  const valid = username === ADMIN_USERNAME && await bcrypt.compare(password, ADMIN_HASH);
  if (!valid) return res.status(401).json({ error: 'Incorrect username or password' });
  req.session.admin = true; res.json({ ok: true });
});
app.post('/api/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get('/api/certificates', requireAdmin, (req, res) => res.json(readDB().sort((a,b) => b.updatedAt.localeCompare(a.updatedAt))));
app.post('/api/certificates', requireAdmin, (req, res) => {
  const body = req.body || {};
  if (!clean(body.recipient) || !clean(body.course) || !clean(body.issuer)) return res.status(400).json({ error: 'Recipient, course and issuing organisation are required.' });
  const rows = readDB();
  const row = {
    id: crypto.randomBytes(8).toString('hex'),
    certificateNo: `CS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    recipient: clean(body.recipient), course: clean(body.course), issuer: clean(body.issuer),
    instructor: clean(body.instructor), completionDate: clean(body.completionDate),
    duration: clean(body.duration), description: clean(body.description),
    status: body.status === 'revoked' ? 'revoked' : 'active',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
  };
  rows.push(row); writeDB(rows); res.status(201).json(row);
});
app.put('/api/certificates/:id', requireAdmin, (req, res) => {
  const rows = readDB(); const i = rows.findIndex(x => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Record not found' });
  const b = req.body || {}; const old = rows[i];
  rows[i] = { ...old, recipient: clean(b.recipient), course: clean(b.course), issuer: clean(b.issuer), instructor: clean(b.instructor), completionDate: clean(b.completionDate), duration: clean(b.duration), description: clean(b.description), status: b.status === 'revoked' ? 'revoked' : 'active', updatedAt: new Date().toISOString() };
  if (!rows[i].recipient || !rows[i].course || !rows[i].issuer) return res.status(400).json({ error: 'Recipient, course and issuing organisation are required.' });
  writeDB(rows); res.json(rows[i]);
});
app.delete('/api/certificates/:id', requireAdmin, (req, res) => { const rows = readDB(); const next = rows.filter(x => x.id !== req.params.id); if (next.length === rows.length) return res.status(404).json({ error: 'Record not found' }); writeDB(next); res.json({ ok: true }); });
app.get('/api/public/:id', (req, res) => { const row = readDB().find(x => x.id === req.params.id); if (!row) return res.status(404).json({ error: 'Certificate record not found' }); res.json(row); });
app.get('/c/:id', (req, res) => res.sendFile(path.join(__dirname, 'public', 'certificate.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`Certificate Studio running on port ${PORT}`));

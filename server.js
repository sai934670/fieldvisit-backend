const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'visits.json');

function loadVisits() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
      return [];
    }
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveVisits(visits) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(visits, null, 2));
}

let visits = loadVisits();

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Device-Id'],
  })
);
app.use(express.json());

function getDeviceId(req) {
  const raw = req.header('x-device-id') || req.query.deviceId || '';
  const cleaned = String(raw).trim();
  return cleaned.length >= 6 && cleaned.length <= 128 ? cleaned : null;
}

app.get('/health', (req, res) => res.status(200).json({ ok: true }));

app.get('/api/visits', (req, res) => {
  const deviceId = getDeviceId(req);
  if (!deviceId) return res.status(400).json({ error: 'Missing X-Device-Id' });

  const scoped = visits.filter((v) => v.deviceId === deviceId);
  res.json(scoped);
});

app.post('/api/visits', (req, res) => {
  const deviceId = getDeviceId(req);
  if (!deviceId) return res.status(400).json({ error: 'Missing X-Device-Id' });

  const nextId = visits.length ? Math.max(...visits.map((v) => v.id)) + 1 : 1;
  const visit = {
    id: nextId,
    deviceId,
    customerName: String(req.body?.customerName || '').trim(),
    location: String(req.body?.location || '').trim(),
    notes: String(req.body?.notes || '').trim(),
    status: 'Pending',
    createdAt: new Date().toISOString(),
    visitedAt: null,
  };
  visits.push(visit);
  saveVisits(visits);
  res.status(201).json(visit);
});

app.patch('/api/visits/:id', (req, res) => {
  const deviceId = getDeviceId(req);
  if (!deviceId) return res.status(400).json({ error: 'Missing X-Device-Id' });

  const visit = visits.find(
    (v) => v.id === Number(req.params.id) && v.deviceId === deviceId
  );
  if (!visit) return res.status(404).json({ error: 'Not found' });

  const nextStatus =
    req.body?.status || (visit.status === 'Pending' ? 'Visited' : 'Pending');
  visit.status = nextStatus;
  visit.visitedAt = nextStatus === 'Visited' ? new Date().toISOString() : null;

  saveVisits(visits);
  res.json(visit);
});

app.delete('/api/visits', (req, res) => {
  const deviceId = getDeviceId(req);
  if (!deviceId) return res.status(400).json({ error: 'Missing X-Device-Id' });

  visits = visits.filter((v) => v.deviceId !== deviceId);
  saveVisits(visits);
  res.status(204).send();
});

app.delete('/api/visits/:id', (req, res) => {
  const deviceId = getDeviceId(req);
  if (!deviceId) return res.status(400).json({ error: 'Missing X-Device-Id' });

  const before = visits.length;
  visits = visits.filter(
    (v) => !(v.id === Number(req.params.id) && v.deviceId === deviceId)
  );
  if (visits.length === before) return res.status(404).json({ error: 'Not found' });
  saveVisits(visits);
  res.status(204).send();
});

app.listen(PORT, '0.0.0.0', () => console.log(`Running on http://0.0.0.0:${PORT}`));

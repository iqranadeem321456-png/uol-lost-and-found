const express = require('express');
const fs = require('fs');
const path = require('path');

const ALLOWED_TYPES = ['lost', 'found'];
const ALLOWED_CATEGORIES = [
  'Electronics',
  'ID Cards/Documents',
  'Books/Notes',
  'Accessories',
  'Keys',
  'Other',
];
const ALLOWED_LOCATIONS = [
  'Main Library',
  'Engineering Block',
  'CS Department',
  'Cafeteria',
  'Admin Block',
  'Main Gate',
  'Sports Complex',
  'Pharmacy Block',
];

const DEFAULT_SEED_ITEMS = [
  {
    id: 'uol-1008',
    referenceCode: 'UOL-1008',
    title: 'Dell 65W USB-C Laptop Charger',
    type: 'found',
    status: 'Found',
    category: 'Electronics',
    location: 'CS Department',
    date: '2026-12-05',
    description:
      'Found plugged in near Lab 3, 2nd Floor after the morning Object-Oriented Programming session. Submitted to the CS Department coordinator desk.',
    contactName: 'Hammad Raza',
    contactInfo: 'cs-desk@uol.edu.pk · Ext. 214',
    claimed: false,
    claimedAt: null,
    claimantNote: null,
    createdAt: '2026-12-05T09:15:00.000Z',
  },
  {
    id: 'uol-1007',
    referenceCode: 'UOL-1007',
    title: 'UOL Student Smart ID Card (BSCS-2023)',
    type: 'lost',
    status: 'Lost',
    category: 'ID Cards/Documents',
    location: 'Main Library',
    date: '2026-12-05',
    description:
      'Lost near the 2nd Floor Quiet Reading Hall printer station. Card belongs to Ayesha Siddiqui, green lanyard attached.',
    contactName: 'Ayesha Siddiqui',
    contactInfo: '0301-5558492 · ayesha.s@student.uol.edu.pk',
    claimed: false,
    claimedAt: null,
    claimantNote: null,
    createdAt: '2026-12-05T08:30:00.000Z',
  },
  {
    id: 'uol-1006',
    referenceCode: 'UOL-1006',
    title: 'Casio fx-991EX Scientific Calculator',
    type: 'found',
    status: 'Found',
    category: 'Electronics',
    location: 'Engineering Block',
    date: '2026-12-04',
    description:
      'Black ClassWiz calculator left on the front desk in Electrical Engineering Room E-104. Has a small blue sticker on the slide cover.',
    contactName: 'Engr. Bilal Tariq',
    contactInfo: 'bilal.tariq@ee.uol.edu.pk · Room E-102',
    claimed: false,
    claimedAt: null,
    claimantNote: null,
    createdAt: '2026-12-04T15:40:00.000Z',
  },
  {
    id: 'uol-1005',
    referenceCode: 'UOL-1005',
    title: 'Operating Systems Spiral Notes & Blue Folder',
    type: 'lost',
    status: 'Lost',
    category: 'Books/Notes',
    location: 'Cafeteria',
    date: '2026-12-04',
    description:
      'Left on the outdoor patio table near the juice counter. Contains handwritten lecture notes and quiz preparation sheets.',
    contactName: 'Usman Farooq',
    contactInfo: '0322-4489120',
    claimed: false,
    claimedAt: null,
    claimantNote: null,
    createdAt: '2026-12-04T13:10:00.000Z',
  },
  {
    id: 'uol-1004',
    referenceCode: 'UOL-1004',
    title: 'Honda Motorcycle Keys with UOL Green Keychain',
    type: 'found',
    status: 'Found',
    category: 'Keys',
    location: 'Main Gate',
    date: '2026-12-04',
    description:
      'Picked up near the Defence Road Campus Main Gate student parking turnstile. Currently held safely at Main Gate Security Post #1.',
    contactName: 'Security Supervisor Asif',
    contactInfo: 'Main Gate Security Cabin · Ext. 101',
    claimed: false,
    claimedAt: null,
    claimantNote: null,
    createdAt: '2026-12-04T10:05:00.000Z',
  },
  {
    id: 'uol-1003',
    referenceCode: 'UOL-1003',
    title: 'Apple AirPods Pro (2nd Gen) Charging Case',
    type: 'found',
    status: 'Claimed',
    category: 'Electronics',
    location: 'Admin Block',
    date: '2026-12-03',
    description:
      'Found near the Student Affairs waiting lounge seating area. Serial number verified by owner at the Admin Block Lost & Found desk.',
    contactName: 'Zainab Malik',
    contactInfo: 'student.affairs@uol.edu.pk',
    claimed: true,
    claimedAt: '2026-12-04T11:20:00.000Z',
    claimantNote: 'Claimed by Hamza Iqbal after serial number & Bluetooth pairing verification.',
    createdAt: '2026-12-03T16:25:00.000Z',
  },
];

function sanitizeText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

function calculateStats(items) {
  const total = items.length;
  const claimed = items.filter((item) => item.claimed === true || item.status === 'Claimed').length;
  const activeLost = items.filter(
    (item) => item.type === 'lost' && !item.claimed && item.status !== 'Claimed',
  ).length;
  const activeFound = items.filter(
    (item) => item.type === 'found' && !item.claimed && item.status !== 'Claimed',
  ).length;
  const totalLost = items.filter((item) => item.type === 'lost').length;
  const totalFound = items.filter((item) => item.type === 'found').length;

  return {
    total,
    claimed,
    activeLost,
    activeFound,
    totalLost,
    totalFound,
  };
}

function createApp(options = {}) {
  const dataFilePath = options.dataFilePath
    ? path.resolve(options.dataFilePath)
    : path.resolve(__dirname, 'data.json');

  let items = [];

  function saveItemsToDisk() {
    const dir = path.dirname(dataFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(dataFilePath, JSON.stringify(items, null, 2), 'utf8');
  }

  function loadItemsFromDisk() {
    try {
      if (fs.existsSync(dataFilePath)) {
        const raw = fs.readFileSync(dataFilePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          items = parsed;
          return;
        }
      }
    } catch (err) {
      console.error('Failed to read data store, initializing seed items:', err.message);
    }
    items = DEFAULT_SEED_ITEMS.map((entry) => ({ ...entry }));
    saveItemsToDisk();
  }

  loadItemsFromDisk();

  const app = express();

  // Security & JSON middleware
  app.use(express.json({ limit: '256kb' }));
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Serve static frontend files from public/
  app.use(express.static(path.join(__dirname, 'public')));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'uol-lost-and-found-portal',
      itemCount: items.length,
    });
  });

  // GET /api/items — Fetch all items (with optional server-side filters) and live stats
  app.get('/api/items', (req, res) => {
    const statusFilter = sanitizeText(req.query.status, 30).toLowerCase();
    const categoryFilter = sanitizeText(req.query.category, 60);
    const locationFilter = sanitizeText(req.query.location, 60);
    const searchQuery = sanitizeText(req.query.q || req.query.search, 120).toLowerCase();

    const filtered = items.filter((item) => {
      if (statusFilter && statusFilter !== 'all') {
        if (statusFilter === 'claimed' || statusFilter === 'resolved') {
          if (!item.claimed && item.status !== 'Claimed') return false;
        } else if (statusFilter === 'lost') {
          if (item.type !== 'lost' || item.claimed) return false;
        } else if (statusFilter === 'found') {
          if (item.type !== 'found' || item.claimed) return false;
        }
      }

      if (categoryFilter && categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }

      if (locationFilter && locationFilter !== 'All' && item.location !== locationFilter) {
        return false;
      }

      if (searchQuery) {
        const searchable = [
          item.referenceCode,
          item.title,
          item.description,
          item.category,
          item.location,
          item.contactName,
        ]
          .join(' ')
          .toLowerCase();
        if (!searchable.includes(searchQuery)) return false;
      }

      return true;
    });

    res.status(200).json({
      success: true,
      count: filtered.length,
      stats: calculateStats(items),
      items: filtered,
    });
  });

  // POST /api/items — Create a new Lost or Found report
  app.post('/api/items', (req, res) => {
    const body = req.body || {};

    const title = sanitizeText(body.title, 140);
    const type = sanitizeText(body.type, 20).toLowerCase();
    const category = sanitizeText(body.category, 60);
    const location = sanitizeText(body.location, 60);
    const date = sanitizeText(body.date, 20) || new Date().toISOString().slice(0, 10);
    const description = sanitizeText(body.description, 800);
    const contactName = sanitizeText(body.contactName, 100);
    const contactInfo = sanitizeText(body.contactInfo, 160);

    if (!title || !ALLOWED_TYPES.includes(type) || !description || !contactName || !contactInfo) {
      return res.status(400).json({
        success: false,
        error:
          'Missing or invalid required fields. Please provide title, type (lost/found), description, contactName, and contactInfo.',
      });
    }

    const normalizedCategory = ALLOWED_CATEGORIES.includes(category) ? category : 'Other';
    const normalizedLocation = ALLOWED_LOCATIONS.includes(location) ? location : 'Main Library';
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? date
      : new Date().toISOString().slice(0, 10);

    const nextNum =
      items.reduce((max, item) => {
        const match = String(item.referenceCode || '').match(/UOL-(\d+)/);
        return match ? Math.max(max, Number(match[1])) : max;
      }, 1000) + 1;

    const newItem = {
      id: `uol-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      referenceCode: `UOL-${nextNum}`,
      title,
      type,
      status: type === 'lost' ? 'Lost' : 'Found',
      category: normalizedCategory,
      location: normalizedLocation,
      date: validDate,
      description,
      contactName,
      contactInfo,
      claimed: false,
      claimedAt: null,
      claimantNote: null,
      createdAt: new Date().toISOString(),
    };

    items.unshift(newItem);
    saveItemsToDisk();

    return res.status(201).json({
      success: true,
      item: newItem,
      stats: calculateStats(items),
    });
  });

  // PATCH /api/items/:id/claim — Mark an item as Claimed / Resolved
  app.patch('/api/items/:id/claim', (req, res) => {
    const id = sanitizeText(req.params.id, 80);
    const index = items.findIndex((item) => item.id === id);

    if (index === -1) {
      return res.status(404).json({
        success: false,
        error: 'Item not found.',
      });
    }

    const note = sanitizeText((req.body && req.body.claimantNote) || '', 300);

    items[index] = {
      ...items[index],
      claimed: true,
      status: 'Claimed',
      claimedAt: new Date().toISOString(),
      claimantNote: note || items[index].claimantNote || 'Verified and marked as resolved on UOL Portal.',
    };

    saveItemsToDisk();

    return res.status(200).json({
      success: true,
      item: items[index],
      stats: calculateStats(items),
    });
  });

  // DELETE /api/items/:id — Delete an item listing
  app.delete('/api/items/:id', (req, res) => {
    const id = sanitizeText(req.params.id, 80);
    const index = items.findIndex((item) => item.id === id);

    if (index === -1) {
      return res.status(404).json({
        success: false,
        error: 'Item not found.',
      });
    }

    const [removed] = items.splice(index, 1);
    saveItemsToDisk();

    return res.status(200).json({
      success: true,
      deletedId: removed.id,
      stats: calculateStats(items),
    });
  });

  // Fallback to index.html for non-API GET routes
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ success: false, error: 'API endpoint not found.' });
    }
    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });

  return app;
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  const HOST = '0.0.0.0';
  const app = createApp();

  app.listen(PORT, HOST, () => {
    console.log(`University of Lahore (UOL) Lost & Found Portal running on http://${HOST}:${PORT}`);
  });
}

module.exports = {
  createApp,
  calculateStats,
  ALLOWED_TYPES,
  ALLOWED_CATEGORIES,
  ALLOWED_LOCATIONS,
};

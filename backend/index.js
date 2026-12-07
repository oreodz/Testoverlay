require('dotenv').config();
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { connectTikTokLive, disconnectTikTokLive } = require('./services/tiktokService');
const { synthesizeSpeech } = require('./services/ttsService');

const app = express();
app.use(cors());
app.use(express.json());

// Serve OBS Widgets statically from ../obs-widget
const widgetDir = path.join(__dirname, '..', 'obs-widget');
app.use('/widgets', express.static(widgetDir, { extensions: ['html'] }));
app.get('/widget/alerts', (req, res) => res.sendFile(path.join(widgetDir, 'alerts.html')));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// In-memory store (replace with PostgreSQL + Redis in production)
const userConfigs = new Map();
const userLeaderboards = new Map();
const userStats = new Map();

const DEFAULT_CONFIG = {
  alerts: { primaryColor: '#ff1e38', accentColor: '#00d4ff', font: 'Cairo', durationMs: 5000, soundEnabled: true },
  goals: { title: 'هدف الهدايا اليومي', targetCoins: 5000, currentCoins: 1250, barColor: '#ff1e38' },
  tts: { enabled: true, lang: 'ar-XA', minCoins: 1, prefix: '' },
  chatbot: { enabled: true, welcomeMessage: 'مرحباً بك في البث يا {user}!', giftReply: 'شكراً {user} على {gift}!' },
  socialRotator: {
    intervalMs: 6000,
    items: [
      { platform: 'TikTok', handle: '@dz_overlay' },
      { platform: 'Instagram', handle: '@dz.overlay' },
      { platform: 'YouTube', handle: 'DZ Overlay Official' },
    ],
  },
  subscription: { plan: 'free', status: 'active' },
};

function getConfig(uid) {
  if (!userConfigs.has(uid)) {
    userConfigs.set(uid, JSON.parse(JSON.stringify(DEFAULT_CONFIG)));
  }
  return userConfigs.get(uid);
}

function getStats(uid) {
  if (!userStats.has(uid)) {
    userStats.set(uid, { viewers: 142, followers: 1280, supporters: 34, totalCoins: 1250 });
  }
  return userStats.get(uid);
}

function updateLeaderboard(uid, user, coins, profilePic) {
  if (!userLeaderboards.has(uid)) userLeaderboards.set(uid, new Map());
  const board = userLeaderboards.get(uid);
  const existing = board.get(user) || { user, coins: 0, profilePic };
  existing.coins += coins;
  if (profilePic) existing.profilePic = profilePic;
  board.set(user, existing);
  return Array.from(board.values())
    .sort((a, b) => b.coins - a.coins)
    .slice(0, 10);
}

async function handleTikTokEvent(uid, event) {
  const cfg = getConfig(uid);
  const stats = getStats(uid);

  if (event.type === 'gift') {
    const coins = event.coins || event.amount || 1;
    stats.totalCoins += coins;
    stats.supporters += 1;
    cfg.goals.currentCoins += coins;

    const topSupporters = updateLeaderboard(uid, event.user, coins, event.profilePic);
    io.to(uid).emit('leaderboard_update', topSupporters);
    io.to(uid).emit('goal_update', cfg.goals);
    io.to(uid).emit('stream_stats', stats);
  } else if (event.type === 'follow') {
    stats.followers += 1;
    io.to(uid).emit('stream_stats', stats);
  } else if (event.type === 'chat' && cfg.tts.enabled) {
    const ttsResult = await synthesizeSpeech(`${event.user} يقول: ${event.comment}`, cfg.tts.lang);
    io.to(uid).emit('tts_event', ttsResult);
  }

  io.to(uid).emit('tiktok_event', event);
}

// REST API Routes
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'dz-overlay-backend' }));

app.get('/api/config/:uid', (req, res) => {
  res.json({
    config: getConfig(req.params.uid),
    stats: getStats(req.params.uid),
    leaderboard: Array.from((userLeaderboards.get(req.params.uid) || new Map()).values())
      .sort((a, b) => b.coins - a.coins)
      .slice(0, 10),
  });
});

app.post('/api/config/:uid', (req, res) => {
  const current = getConfig(req.params.uid);
  const updated = { ...current, ...req.body };
  userConfigs.set(req.params.uid, updated);
  io.to(req.params.uid).emit('config_updated', updated);
  res.json({ ok: true, config: updated });
});

app.post('/api/tiktok/connect', (req, res) => {
  const { uid, tiktokUsername } = req.body;
  const result = connectTikTokLive(uid || 'user_12345', tiktokUsername, io, handleTikTokEvent);
  res.json(result);
});

app.post('/api/tiktok/disconnect', (req, res) => {
  disconnectTikTokLive(req.body.uid || 'user_12345');
  res.json({ ok: true });
});

app.post('/api/test-event/:uid', async (req, res) => {
  const uid = req.params.uid;
  const event = req.body.event || {
    type: 'gift',
    user: 'Amine_DZ',
    giftName: 'Galaxy',
    amount: 1,
    coins: 1000,
    profilePic: 'https://i.pravatar.cc/150?img=12',
  };
  await handleTikTokEvent(uid, event);
  res.json({ ok: true, emitted: event });
});

app.post('/api/subscriptions/select', (req, res) => {
  const { uid, plan } = req.body;
  const prices = { free: 0, monthly: 14.99, quarterly: 39.99, yearly: 139.99 };
  const cfg = getConfig(uid || 'user_12345');
  cfg.subscription = { plan, price: prices[plan] ?? 0, status: 'active', updatedAt: new Date().toISOString() };
  res.json({ ok: true, subscription: cfg.subscription });
});

// Socket.io Real-time Room per User ID
io.on('connection', (socket) => {
  const uid = socket.handshake.query.uid || 'user_12345';
  socket.join(uid);
  console.log(`[Socket] Client connected: ${socket.id} joined room ${uid}`);

  socket.emit('config_updated', getConfig(uid));
  socket.emit('stream_stats', getStats(uid));
  socket.emit('goal_update', getConfig(uid).goals);

  socket.on('disconnect', () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`DZ Overlay Backend running on http://localhost:${PORT}`));

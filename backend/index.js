require('dotenv').config();
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { connectTikTokLive, disconnectTikTokLive } = require('./services/tiktokService');
const { synthesizeSpeech } = require('./services/ttsService');
const { loadUserConfig, saveUserConfig } = require('./services/dbService');

const app = express();
app.use(cors());
app.use(express.json());

const widgetDir = path.join(__dirname, '..', 'obs-widget');
app.use('/widgets', express.static(widgetDir, { extensions: ['html'] }));
app.get('/widget/alerts', (req, res) => res.sendFile(path.join(widgetDir, 'alerts.html')));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const userConfigs = new Map();
const userLeaderboards = new Map();
const userStats = new Map();
const userEvents = new Map();

const DEFAULT_CONFIG = {
  alerts: {
    primaryColor: '#ff1e38',
    accentColor: '#00d4ff',
    font: 'Cairo',
    durationMs: 5000,
    soundEnabled: true,
    giftTemplate: 'أرسل {gift} x{amount}!',
    followTemplate: 'انضم للمتابعين الآن!',
  },
  goals: { title: 'هدف الهدايا اليومي', targetCoins: 5000, currentCoins: 1250, barColor: '#ff1e38' },
  tts: { enabled: true, lang: 'ar-XA', minCoins: 0 },
  chatbot: {
    enabled: true,
    welcomeMessage: 'مرحباً بك في البث يا {user}!',
    giftReply: 'شكراً {user} على {gift}!',
    commands: [
      { trigger: '!discord', reply: 'انضم لسيرفر الديسكورد: discord.gg/dzoverlay' },
      { trigger: '!insta', reply: 'حسابي على إنستغرام: @dz.overlay' },
    ],
  },
  socialRotator: {
    intervalMs: 5000,
    items: [
      { platform: 'TikTok', handle: '@dz_overlay' },
      { platform: 'Instagram', handle: '@dz.overlay' },
      { platform: 'YouTube', handle: 'DZ Overlay Official' },
    ],
  },
  subscription: { plan: 'free', status: 'active' },
};

async function getConfig(uid) {
  if (!userConfigs.has(uid)) {
    const dbCfg = await loadUserConfig(uid);
    userConfigs.set(uid, dbCfg ? { ...DEFAULT_CONFIG, ...dbCfg } : JSON.parse(JSON.stringify(DEFAULT_CONFIG)));
  }
  return userConfigs.get(uid);
}

function getStats(uid) {
  if (!userStats.has(uid)) {
    userStats.set(uid, { viewers: 142, followers: 1280, supporters: 34, totalCoins: 1250 });
  }
  return userStats.get(uid);
}

function pushEventLog(uid, event) {
  if (!userEvents.has(uid)) userEvents.set(uid, []);
  const list = userEvents.get(uid);
  list.unshift({ ...event, id: Date.now() + Math.random(), timestamp: new Date().toISOString() });
  if (list.length > 30) list.pop();
  return list;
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
  const cfg = await getConfig(uid);
  const stats = getStats(uid);

  const feed = pushEventLog(uid, event);
  io.to(uid).emit('activity_feed', feed);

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
  } else if (event.type === 'chat') {
    if (cfg.chatbot?.enabled && Array.isArray(cfg.chatbot.commands)) {
      const cmd = cfg.chatbot.commands.find((c) => event.comment?.trim().toLowerCase() === c.trigger.toLowerCase());
      if (cmd) {
        io.to(uid).emit('chatbot_reply', { trigger: cmd.trigger, reply: cmd.reply, user: event.user });
      }
    }
    if (cfg.tts?.enabled) {
      const ttsResult = await synthesizeSpeech(`${event.user}: ${event.comment}`, cfg.tts.lang || 'ar-XA');
      io.to(uid).emit('tts_event', ttsResult);
    }
  }

  io.to(uid).emit('tiktok_event', event);
}

// REST Endpoints
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'dz-overlay-backend', version: '2.0.0' }));

app.get('/api/config/:uid', async (req, res) => {
  const uid = req.params.uid;
  const config = await getConfig(uid);
  res.json({
    config,
    stats: getStats(uid),
    events: userEvents.get(uid) || [],
    leaderboard: Array.from((userLeaderboards.get(uid) || new Map()).values())
      .sort((a, b) => b.coins - a.coins)
      .slice(0, 10),
  });
});

app.post('/api/config/:uid', async (req, res) => {
  const uid = req.params.uid;
  const current = await getConfig(uid);
  const updated = { ...current, ...req.body };
  userConfigs.set(uid, updated);
  await saveUserConfig(uid, updated);
  io.to(uid).emit('config_updated', updated);
  io.to(uid).emit('goal_update', updated.goals);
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
  const kind = req.body.type || 'gift';
  const samples = {
    gift: { type: 'gift', user: 'Amine_DZ', giftName: 'Galaxy', amount: 1, coins: 1000, profilePic: 'https://i.pravatar.cc/150?img=12' },
    follow: { type: 'follow', user: 'Sara_Stream', profilePic: 'https://i.pravatar.cc/150?img=25' },
    like: { type: 'like', user: 'Karim_16', likeCount: 25, profilePic: 'https://i.pravatar.cc/150?img=33' },
    chat: { type: 'chat', user: 'Yacine_DZ', comment: 'تحية كبيرة لصانع المحتوى!', profilePic: 'https://i.pravatar.cc/150?img=15' },
  };
  const event = req.body.event || samples[kind] || samples.gift;
  await handleTikTokEvent(uid, event);
  res.json({ ok: true, emitted: event });
});

app.post('/api/subscriptions/select', async (req, res) => {
  const { uid, plan } = req.body;
  const prices = { free: 0, monthly: 14.99, quarterly: 39.99, yearly: 139.99 };
  const targetUid = uid || 'user_12345';
  const cfg = await getConfig(targetUid);
  cfg.subscription = { plan, price: prices[plan] ?? 0, status: 'active', updatedAt: new Date().toISOString() };
  userConfigs.set(targetUid, cfg);
  await saveUserConfig(targetUid, cfg);
  res.json({ ok: true, subscription: cfg.subscription });
});

io.on('connection', async (socket) => {
  const uid = socket.handshake.query.uid || 'user_12345';
  socket.join(uid);
  const cfg = await getConfig(uid);
  socket.emit('config_updated', cfg);
  socket.emit('stream_stats', getStats(uid));
  socket.emit('goal_update', cfg.goals);
  socket.emit('activity_feed', userEvents.get(uid) || []);
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`DZ Overlay Backend running on port ${PORT}`));

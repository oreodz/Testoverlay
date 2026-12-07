const { WebcastPushConnection } = require('tiktok-live-connector');

const activeConnections = new Map();

function connectTikTokLive(uid, tiktokUsername, io, onEvent) {
  if (!tiktokUsername) return { ok: false, error: 'TikTok username is required' };

  if (activeConnections.has(uid)) {
    try {
      activeConnections.get(uid).disconnect();
    } catch (_) {}
    activeConnections.delete(uid);
  }

  const cleanUsername = tiktokUsername.replace(/^@/, '').trim();
  const tiktokLiveConnection = new WebcastPushConnection(cleanUsername, {
    processInitialData: false,
    enableExtendedGiftInfo: true,
  });

  tiktokLiveConnection
    .connect()
    .then((state) => {
      console.log(`[TikTok] Connected to @${cleanUsername} (roomId: ${state.roomId}) for uid=${uid}`);
      io.to(uid).emit('tiktok_status', { connected: true, username: cleanUsername, roomId: state.roomId });
    })
    .catch((err) => {
      console.error(`[TikTok] Connection failed for @${cleanUsername}:`, err.message);
      io.to(uid).emit('tiktok_status', { connected: false, username: cleanUsername, error: err.message });
    });

  tiktokLiveConnection.on('gift', (data) => {
    if (data.giftType === 1 && !data.repeatEnd) return;
    const payload = {
      type: 'gift',
      user: data.uniqueId,
      nickname: data.nickname,
      giftName: data.giftName || 'Gift',
      amount: data.repeatCount || 1,
      coins: (data.diamondCount || 1) * (data.repeatCount || 1),
      profilePic: data.profilePictureUrl || 'https://i.pravatar.cc/150?img=1',
    };
    onEvent(uid, payload);
  });

  tiktokLiveConnection.on('follow', (data) => {
    onEvent(uid, {
      type: 'follow',
      user: data.uniqueId,
      nickname: data.nickname,
      profilePic: data.profilePictureUrl || 'https://i.pravatar.cc/150?img=2',
    });
  });

  tiktokLiveConnection.on('like', (data) => {
    onEvent(uid, {
      type: 'like',
      user: data.uniqueId,
      likeCount: data.likeCount || 1,
      totalLikeCount: data.totalLikeCount || 0,
      profilePic: data.profilePictureUrl || 'https://i.pravatar.cc/150?img=3',
    });
  });

  tiktokLiveConnection.on('chat', (data) => {
    onEvent(uid, {
      type: 'chat',
      user: data.uniqueId,
      comment: data.comment,
      profilePic: data.profilePictureUrl || 'https://i.pravatar.cc/150?img=4',
    });
  });

  tiktokLiveConnection.on('roomUser', (data) => {
    io.to(uid).emit('stream_stats', { viewers: data.viewerCount || 0 });
  });

  activeConnections.set(uid, tiktokLiveConnection);
  return { ok: true, username: cleanUsername };
}

function disconnectTikTokLive(uid) {
  if (activeConnections.has(uid)) {
    try {
      activeConnections.get(uid).disconnect();
    } catch (_) {}
    activeConnections.delete(uid);
  }
}

module.exports = { connectTikTokLive, disconnectTikTokLive };

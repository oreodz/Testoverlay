'use client';

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import {
  Copy,
  Check,
  Users,
  Heart,
  Coins,
  Sparkles,
  Volume2,
  Trophy,
  Target,
  Share2,
  Flame,
  Globe,
  Sliders,
  LayoutDashboard,
  Link2,
  CreditCard,
  ExternalLink,
  MessageSquare,
  Save,
} from 'lucide-react';
import { TRANSLATIONS, Lang } from '@/lib/i18n';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001';

type Tab = 'overview' | 'studio' | 'obs' | 'pricing';

export default function Dashboard() {
  const [lang, setLang] = useState<Lang>('ar');
  const [tab, setTab] = useState<Tab>('overview');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [tiktokUser, setTiktokUser] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [saveMsg, setSaveMsg] = useState('');
  const [stats, setStats] = useState({ viewers: 142, followers: 1280, supporters: 34, totalCoins: 1250 });
  const [events, setEvents] = useState<any[]>([]);
  const [activePlan, setActivePlan] = useState('free');

  const [alertsCfg, setAlertsCfg] = useState({
    primaryColor: '#ff1e38',
    accentColor: '#00d4ff',
    font: 'Cairo',
    durationMs: 5000,
    soundEnabled: true,
  });
  const [goalsCfg, setGoalsCfg] = useState({
    title: 'هدف الهدايا اليومي',
    targetCoins: 5000,
    currentCoins: 1250,
    barColor: '#ff1e38',
  });
  const [ttsCfg, setTtsCfg] = useState({ enabled: true, lang: 'ar-XA', minCoins: 0 });
  const [chatbotCfg, setChatbotCfg] = useState({
    enabled: true,
    welcomeMessage: 'مرحباً بك في البث يا {user}!',
    giftReply: 'شكراً {user} على {gift}!',
  });

  const userId = 'user_12345';
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/config/${userId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.config?.alerts) setAlertsCfg(data.config.alerts);
        if (data.config?.goals) setGoalsCfg(data.config.goals);
        if (data.config?.tts) setTtsCfg(data.config.tts);
        if (data.config?.chatbot) setChatbotCfg((prev) => ({ ...prev, ...data.config.chatbot }));
        if (data.config?.subscription?.plan) setActivePlan(data.config.subscription.plan);
        if (data.stats) setStats(data.stats);
        if (data.events) setEvents(data.events);
      })
      .catch(() => {});

    const socket = io(BACKEND_URL, { query: { uid: userId } });
    socket.on('stream_stats', (data) => setStats((prev) => ({ ...prev, ...data })));
    socket.on('goal_update', (g) => g && setGoalsCfg(g));
    socket.on('activity_feed', (feed) => Array.isArray(feed) && setEvents(feed));
    return () => {
      socket.disconnect();
    };
  }, []);

  const widgets = [
    { id: 'alerts', name: 'Alerts (التنبيهات)', path: 'alerts', icon: Sparkles },
    { id: 'top-supporters', name: 'Top Supporters (أبرز الداعمين)', path: 'top-supporters', icon: Trophy },
    { id: 'goals', name: 'Gift Goals (أهداف الهدايا)', path: 'goals', icon: Target },
    { id: 'tts', name: 'Text-to-Speech (TTS)', path: 'tts', icon: Volume2 },
    { id: 'social-rotator', name: 'Social Rotator (السوشيال ميديا)', path: 'social-rotator', icon: Share2 },
    { id: 'heart-fountain', name: 'Heart Fountain (نافورة القلوب)', path: 'heart-fountain', icon: Heart },
    { id: 'coin-jar', name: 'Coin Jar (وعاء العملات)', path: 'coin-jar', icon: Coins },
  ];

  const plans = [
    { id: 'free', name: t.freeTier, price: '$0', period: '', features: ['Alerts & Goals', 'Watermarked Widgets'] },
    { id: 'monthly', name: t.monthlyTier, price: '$14.99', period: '/ mo', features: ['All 7 Widgets', 'Google TTS & Chat Bot'] },
    { id: 'quarterly', name: t.quarterlyTier, price: '$39.99', period: '/ 3 mo', highlight: true, features: ['All Pro Features', 'Priority Support', 'Save 11%'] },
    { id: 'yearly', name: t.yearlyTier, price: '$139.99', period: '/ yr', features: ['All Pro Features', 'Custom Branding', 'Save 22%'] },
  ];

  const copyUrl = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleConnectTikTok = async () => {
    const res = await fetch(`${BACKEND_URL}/api/tiktok/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: userId, tiktokUsername: tiktokUser }),
    });
    const data = await res.json();
    setStatusMsg(data.ok ? `Connected @${data.username}` : data.error);
  };

  const triggerTest = async (type: 'gift' | 'follow' | 'like' | 'chat') => {
    await fetch(`${BACKEND_URL}/api/test-event/${userId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type }),
    });
  };

  const saveAllSettings = async () => {
    await fetch(`${BACKEND_URL}/api/config/${userId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alerts: alertsCfg, goals: goalsCfg, tts: ttsCfg, chatbot: chatbotCfg }),
    });
    setSaveMsg(t.savedSuccess);
    setTimeout(() => setSaveMsg(''), 2500);
  };

  const handleSelectPlan = async (planId: string) => {
    setActivePlan(planId);
    await fetch(`${BACKEND_URL}/api/subscriptions/select`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: userId, plan: planId }),
    });
  };

  return (
    <div className="min-h-screen bg-[#0a0a0d] text-white" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Top Navbar */}
      <header className="border-b border-gray-800 bg-[#0e0e14]/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-black border border-red-600/70 flex items-center justify-center shadow-[0_0_20px_rgba(255,30,56,0.55)]">
              <span className="text-2xl font-black dz-logo-3d">DZ</span>
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-wide">
                <span className="text-[#ff1e38]">DZ</span> Overlay
              </h1>
              <p className="text-xs text-gray-400">{t.brandSub}</p>
            </div>
          </div>

          <nav className="flex flex-wrap gap-2">
            {[
              { id: 'overview', label: t.tabOverview, icon: LayoutDashboard },
              { id: 'studio', label: t.tabStudio, icon: Sliders },
              { id: 'obs', label: t.tabObs, icon: Link2 },
              { id: 'pricing', label: t.tabPricing, icon: CreditCard },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id as Tab)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                  tab === item.id
                    ? 'bg-[#ff1e38] text-white shadow-[0_0_15px_rgba(255,30,56,0.45)]'
                    : 'bg-[#14141a] text-gray-300 hover:text-white border border-gray-800'
                }`}
              >
                <item.icon size={16} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-[#14141a] border border-gray-800 rounded-lg px-2 py-1">
              <Globe size={15} className="text-[#00d4ff]" />
              {(['ar', 'en', 'fr'] as Lang[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`px-2 py-1 text-xs rounded uppercase transition ${
                    lang === l ? 'bg-[#ff1e38] text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
            <a
              href="/api/auth/signin"
              className="bg-white/10 hover:bg-white/20 border border-gray-700 px-3.5 py-2 rounded-lg text-xs font-semibold transition"
            >
              {t.loginGoogle}
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8 space-y-8">
        {tab === 'overview' && (
          <>
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: t.viewers, value: stats.viewers, icon: Users, color: 'text-[#00d4ff]' },
                { label: t.followers, value: stats.followers, icon: Heart, color: 'text-[#ff1e38]' },
                { label: t.supporters, value: stats.supporters, icon: Trophy, color: 'text-yellow-400' },
                { label: t.coins, value: stats.totalCoins, icon: Coins, color: 'text-emerald-400' },
              ].map((s) => (
                <div key={s.label} className="bg-[#14141a] border border-gray-800 rounded-xl p-5">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-400">{s.label}</span>
                    <s.icon size={20} className={s.color} />
                  </div>
                  <div className="text-2xl font-black">{s.value.toLocaleString()}</div>
                </div>
              ))}
            </section>

            <section className="bg-[#14141a] border border-gray-800 rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Flame className="text-[#ff1e38]" size={20} /> {t.connectTiktok}
              </h2>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={tiktokUser}
                  onChange={(e) => setTiktokUser(e.target.value)}
                  placeholder={t.tiktokPlaceholder}
                  className="flex-1 bg-black border border-gray-700 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[#00d4ff]"
                />
                <button
                  onClick={handleConnectTikTok}
                  className="bg-[#00d4ff] text-black font-bold px-6 py-2.5 rounded-lg text-sm hover:opacity-90 transition"
                >
                  {t.connectBtn}
                </button>
              </div>
              {statusMsg && <p className="text-xs text-[#00d4ff]">{statusMsg}</p>}
              <div className="flex flex-wrap gap-2 pt-2">
                <button onClick={() => triggerTest('gift')} className="bg-red-600/20 border border-red-500/40 hover:bg-red-600/30 px-3.5 py-2 rounded-lg text-xs font-semibold">🎁 {t.testGift}</button>
                <button onClick={() => triggerTest('follow')} className="bg-cyan-600/20 border border-cyan-500/40 hover:bg-cyan-600/30 px-3.5 py-2 rounded-lg text-xs font-semibold">➕ {t.testFollow}</button>
                <button onClick={() => triggerTest('like')} className="bg-pink-600/20 border border-pink-500/40 hover:bg-pink-600/30 px-3.5 py-2 rounded-lg text-xs font-semibold">❤️ {t.testLike}</button>
                <button onClick={() => triggerTest('chat')} className="bg-purple-600/20 border border-purple-500/40 hover:bg-purple-600/30 px-3.5 py-2 rounded-lg text-xs font-semibold">🔊 {t.testChat}</button>
              </div>
            </section>

            <section className="bg-[#14141a] border border-gray-800 rounded-xl p-6">
              <h2 className="text-lg font-bold mb-4">{t.activityFeed}</h2>
              {events.length === 0 ? (
                <p className="text-sm text-gray-500">لا توجد أحداث بعد — جرّب الضغط على أزرار الاختبار بالأعلى.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {events.map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between bg-black/50 border border-gray-800 rounded-lg px-4 py-2.5 text-sm">
                      <div className="flex items-center gap-3">
                        <span className="text-xs uppercase px-2 py-0.5 rounded bg-[#ff1e38]/20 text-[#ff4d63] font-bold">{ev.type}</span>
                        <span className="font-semibold">{ev.user}</span>
                        <span className="text-gray-400">{ev.giftName ? `${ev.giftName} x${ev.amount}` : ev.comment || ''}</span>
                      </div>
                      <span className="text-xs text-gray-500">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'studio' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Alerts Customizer + Live Preview */}
            <section className="bg-[#14141a] border border-gray-800 rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold flex items-center gap-2"><Sparkles className="text-[#ff1e38]" size={20} /> تخصيص التنبيهات (Alerts)</h2>
              <div className="grid grid-cols-2 gap-4">
                <label className="text-xs text-gray-400 space-y-1">
                  <span>لون الإطار الأساسي</span>
                  <input type="color" value={alertsCfg.primaryColor} onChange={(e) => setAlertsCfg({ ...alertsCfg, primaryColor: e.target.value })} className="w-full h-10 bg-black rounded cursor-pointer" />
                </label>
                <label className="text-xs text-gray-400 space-y-1">
                  <span>لون التوهج الثانوي</span>
                  <input type="color" value={alertsCfg.accentColor} onChange={(e) => setAlertsCfg({ ...alertsCfg, accentColor: e.target.value })} className="w-full h-10 bg-black rounded cursor-pointer" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <label className="text-xs text-gray-400 space-y-1">
                  <span>الخط</span>
                  <select value={alertsCfg.font} onChange={(e) => setAlertsCfg({ ...alertsCfg, font: e.target.value })} className="w-full bg-black border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
                    <option value="Cairo">Cairo</option>
                    <option value="Poppins">Poppins</option>
                  </select>
                </label>
                <label className="text-xs text-gray-400 space-y-1">
                  <span>مدة الظهور (ms)</span>
                  <input type="number" value={alertsCfg.durationMs} onChange={(e) => setAlertsCfg({ ...alertsCfg, durationMs: Number(e.target.value) })} className="w-full bg-black border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
                </label>
              </div>

              {/* Live Preview Box */}
              <div className="bg-black/80 border border-dashed border-gray-700 rounded-xl p-6 flex justify-center items-center">
                <div
                  className="text-center rounded-2xl px-8 py-5 bg-[#0a0a0e]"
                  style={{ border: `2px solid ${alertsCfg.primaryColor}`, boxShadow: `0 0 22px ${alertsCfg.primaryColor}` }}
                >
                  <div className="w-14 h-14 mx-auto rounded-full mb-2 bg-gray-800 flex items-center justify-center text-xl" style={{ border: `2px solid ${alertsCfg.accentColor}` }}>🎁</div>
                  <div className="font-bold text-lg">Amine_DZ</div>
                  <div className="text-sm text-pink-200">أرسل Galaxy x1!</div>
                </div>
              </div>
            </section>

            {/* Goals, TTS & ChatBot */}
            <section className="bg-[#14141a] border border-gray-800 rounded-xl p-6 space-y-5">
              <h2 className="text-lg font-bold flex items-center gap-2"><Target className="text-[#00d4ff]" size={20} /> أهداف الهدايا + TTS + Chat Bot</h2>
              <div className="space-y-3">
                <input
                  type="text"
                  value={goalsCfg.title}
                  onChange={(e) => setGoalsCfg({ ...goalsCfg, title: e.target.value })}
                  placeholder="عنوان الهدف"
                  className="w-full bg-black border border-gray-700 rounded-lg px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" value={goalsCfg.currentCoins} onChange={(e) => setGoalsCfg({ ...goalsCfg, currentCoins: Number(e.target.value) })} placeholder="الحالي" className="bg-black border border-gray-700 rounded-lg px-3 py-2 text-sm" />
                  <input type="number" value={goalsCfg.targetCoins} onChange={(e) => setGoalsCfg({ ...goalsCfg, targetCoins: Number(e.target.value) })} placeholder="الهدف" className="bg-black border border-gray-700 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>

              <div className="border-t border-gray-800 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold flex items-center gap-2"><Volume2 size={16} className="text-[#00d4ff]" /> تفعيل القراءة الصوتية (TTS)</span>
                  <input type="checkbox" checked={ttsCfg.enabled} onChange={(e) => setTtsCfg({ ...ttsCfg, enabled: e.target.checked })} className="w-4 h-4 accent-[#ff1e38]" />
                </div>
                <select value={ttsCfg.lang} onChange={(e) => setTtsCfg({ ...ttsCfg, lang: e.target.value })} className="w-full bg-black border border-gray-700 rounded-lg px-3 py-2 text-sm">
                  <option value="ar-XA">العربية (Arabic)</option>
                  <option value="en-US">English (US)</option>
                  <option value="fr-FR">Français (FR)</option>
                </select>
              </div>

              <div className="border-t border-gray-800 pt-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold flex items-center gap-2"><MessageSquare size={16} className="text-[#ff1e38]" /> بوت الدردشة (Chat Bot)</span>
                  <input type="checkbox" checked={chatbotCfg.enabled} onChange={(e) => setChatbotCfg({ ...chatbotCfg, enabled: e.target.checked })} className="w-4 h-4 accent-[#ff1e38]" />
                </div>
                <input type="text" value={chatbotCfg.giftReply} onChange={(e) => setChatbotCfg({ ...chatbotCfg, giftReply: e.target.value })} className="w-full bg-black border border-gray-700 rounded-lg px-3 py-2 text-sm" />
              </div>

              <button onClick={saveAllSettings} className="w-full bg-[#ff1e38] hover:bg-red-600 py-2.5 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition">
                <Save size={16} /> {t.saveSettings}
              </button>
              {saveMsg && <p className="text-center text-xs text-emerald-400">{saveMsg}</p>}
            </section>
          </div>
        )}

        {tab === 'obs' && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold">{t.widgetsTitle}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {widgets.map((w) => {
                const url = `${BACKEND_URL}/widgets/${w.path}?uid=${userId}`;
                return (
                  <div key={w.id} className="bg-[#14141a] border border-gray-800 hover:border-[#00d4ff]/60 rounded-xl p-5 transition">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <w.icon size={20} className="text-[#ff1e38]" />
                        <h3 className="font-bold text-sm">{w.name}</h3>
                      </div>
                      <a href={url} target="_blank" rel="noreferrer" className="text-xs text-[#00d4ff] hover:underline flex items-center gap-1">
                        Preview <ExternalLink size={12} />
                      </a>
                    </div>
                    <div className="flex items-center gap-2 bg-black p-2.5 rounded-lg border border-gray-800">
                      <input type="text" value={url} readOnly className="bg-transparent text-gray-400 w-full outline-none text-xs" />
                      <button onClick={() => copyUrl(w.id, url)} className="bg-[#ff1e38] hover:bg-red-600 p-2 rounded-md transition">
                        {copiedId === w.id ? <Check size={16} /> : <Copy size={16} />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'pricing' && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold">{t.pricingTitle}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {plans.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-xl p-6 border flex flex-col justify-between ${
                    p.highlight ? 'bg-gradient-to-b from-[#1e1016] to-[#14141a] border-[#ff1e38]' : 'bg-[#14141a] border-gray-800'
                  }`}
                >
                  <div>
                    <h3 className="font-bold text-lg mb-2">{p.name}</h3>
                    <div className="text-3xl font-black mb-4 text-[#00d4ff]">
                      {p.price} <span className="text-sm font-normal text-gray-400">{p.period}</span>
                    </div>
                    <ul className="space-y-2 text-xs text-gray-300 mb-6">
                      {p.features.map((f) => (
                        <li key={f}>✓ {f}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    onClick={() => handleSelectPlan(p.id)}
                    className={`w-full py-2.5 rounded-lg text-sm font-bold transition ${
                      activePlan === p.id ? 'bg-emerald-600 text-white' : 'bg-[#ff1e38] hover:bg-red-600 text-white'
                    }`}
                  >
                    {activePlan === p.id ? '✓ Active' : t.choosePlan}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

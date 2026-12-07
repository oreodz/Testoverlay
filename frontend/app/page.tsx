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
  Zap,
} from 'lucide-react';
import { TRANSLATIONS, Lang } from '@/lib/i18n';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001';

export default function Dashboard() {
  const [lang, setLang] = useState<Lang>('ar');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [tiktokUser, setTiktokUser] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [stats, setStats] = useState({ viewers: 142, followers: 1280, supporters: 34, totalCoins: 1250 });
  const [activePlan, setActivePlan] = useState('free');

  const userId = 'user_12345';
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';

  useEffect(() => {
    const socket = io(BACKEND_URL, { query: { uid: userId } });
    socket.on('stream_stats', (data) => {
      setStats((prev) => ({ ...prev, ...data }));
    });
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
    { id: 'free', name: t.freeTier, price: '$0', period: '' },
    { id: 'monthly', name: t.monthlyTier, price: '$14.99', period: '/ mo' },
    { id: 'quarterly', name: t.quarterlyTier, price: '$39.99', period: '/ 3 mo', highlight: true },
    { id: 'yearly', name: t.yearlyTier, price: '$139.99', period: '/ yr' },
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

  const handleTestEvent = async () => {
    await fetch(`${BACKEND_URL}/api/test-event/${userId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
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
    <div className="min-h-screen bg-[#0a0a0d] text-white p-6 md:p-10" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <header className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4 mb-10 border-b border-gray-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-black border border-red-600/60 flex items-center justify-center shadow-[0_0_20px_rgba(255,30,56,0.5)]">
            <span className="text-2xl font-black dz-logo-3d">DZ</span>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-wide">
              <span className="text-[#ff1e38]">DZ</span> Overlay
            </h1>
            <p className="text-xs text-gray-400">{t.brandSub}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-[#14141a] border border-gray-800 rounded-lg px-2 py-1">
            <Globe size={16} className="text-[#00d4ff]" />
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
            className="bg-[#ff1e38] hover:bg-red-600 px-4 py-2 rounded-lg text-sm font-semibold transition-all shadow-[0_0_15px_rgba(255,30,56,0.4)] hover:scale-105"
          >
            {t.loginGoogle}
          </a>
        </div>
      </header>

      <main className="max-w-7xl mx-auto space-y-10">
        {/* Stats Row */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: t.viewers, value: stats.viewers, icon: Users, color: 'text-[#00d4ff]' },
            { label: t.followers, value: stats.followers, icon: Heart, color: 'text-[#ff1e38]' },
            { label: t.supporters, value: stats.supporters, icon: Trophy, color: 'text-yellow-400' },
            { label: t.coins, value: stats.totalCoins, icon: Coins, color: 'text-emerald-400' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-[#14141a] border border-gray-800 hover:border-red-500/50 rounded-xl p-5 transition-all"
            >
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-400">{stat.label}</span>
                <stat.icon size={20} className={stat.color} />
              </div>
              <div className="text-2xl font-bold">{stat.value.toLocaleString()}</div>
            </div>
          ))}
        </section>

        {/* TikTok Live Connection */}
        <section className="bg-[#14141a] border border-gray-800 rounded-xl p-6 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex-1 w-full">
            <h2 className="text-lg font-bold mb-2 flex items-center gap-2">
              <Flame className="text-[#ff1e38]" size={20} /> {t.connectTiktok}
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={tiktokUser}
                onChange={(e) => setTiktokUser(e.target.value)}
                placeholder={t.tiktokPlaceholder}
                className="flex-1 bg-black border border-gray-700 rounded-lg px-4 py-2 text-sm outline-none focus:border-[#00d4ff]"
              />
              <button
                onClick={handleConnectTikTok}
                className="bg-[#00d4ff] text-black font-bold px-5 py-2 rounded-lg text-sm hover:opacity-90 transition"
              >
                {t.connectBtn}
              </button>
            </div>
            {statusMsg && <p className="text-xs text-[#00d4ff] mt-2">{statusMsg}</p>}
          </div>

          <button
            onClick={handleTestEvent}
            className="bg-gray-800 hover:bg-gray-700 border border-red-500/40 px-5 py-3 rounded-lg text-sm font-semibold flex items-center gap-2 transition"
          >
            <Zap size={16} className="text-[#ff1e38]" /> {t.testAlert}
          </button>
        </section>

        {/* OBS Widgets Grid */}
        <section>
          <h2 className="text-xl font-bold mb-4">{t.widgetsTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {widgets.map((w) => {
              const url = `${BACKEND_URL}/widgets/${w.path}?uid=${userId}`;
              return (
                <div
                  key={w.id}
                  className="bg-[#14141a] border border-gray-800 hover:border-[#00d4ff]/60 rounded-xl p-5 transition-all"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <w.icon size={20} className="text-[#ff1e38]" />
                    <h3 className="font-bold text-base">{w.name}</h3>
                  </div>
                  <div className="flex items-center gap-2 bg-black p-2.5 rounded-lg border border-gray-800">
                    <input
                      type="text"
                      value={url}
                      readOnly
                      className="bg-transparent text-gray-400 w-full outline-none text-xs"
                    />
                    <button
                      onClick={() => copyUrl(w.id, url)}
                      className="bg-[#ff1e38] hover:bg-red-600 p-2 rounded-md transition-colors"
                      title={t.copyUrl}
                    >
                      {copiedId === w.id ? <Check size={16} className="text-white" /> : <Copy size={16} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing Section */}
        <section>
          <h2 className="text-xl font-bold mb-4">{t.pricingTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {plans.map((p) => (
              <div
                key={p.id}
                className={`rounded-xl p-6 border transition-all ${
                  p.highlight
                    ? 'bg-gradient-to-b from-[#1e1016] to-[#14141a] border-[#ff1e38] shadow-[0_0_25px_rgba(255,30,56,0.25)]'
                    : 'bg-[#14141a] border-gray-800'
                }`}
              >
                <h3 className="font-bold text-lg mb-2">{p.name}</h3>
                <div className="text-3xl font-black mb-4 text-[#00d4ff]">
                  {p.price} <span className="text-sm font-normal text-gray-400">{p.period}</span>
                </div>
                <button
                  onClick={() => handleSelectPlan(p.id)}
                  className={`w-full py-2 rounded-lg text-sm font-bold transition ${
                    activePlan === p.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#ff1e38] hover:bg-red-600 text-white'
                  }`}
                >
                  {activePlan === p.id ? '✓ Active' : t.choosePlan}
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

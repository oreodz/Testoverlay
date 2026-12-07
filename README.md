# DZ Overlay — TikTok Live Overlays & Widgets SaaS

منصة **DZ Overlay** هي منصة SaaS متكاملة لصناع محتوى TikTok Live، توفر تنبيهات احترافية، أهداف الهدايا، قوائم أبرز الداعمين، تحويل النص إلى كلام (TTS)، وتأثيرات تفاعلية شفافة متوافقة مع OBS Studio.

## هيكل المشروع (Project Structure)

```text
dz-overlay/
├── frontend/          # Next.js (App Router) + TypeScript + Tailwind CSS + i18n (AR/EN/FR)
├── backend/           # Node.js + Express + Socket.io + TikTok Live Connector + Google TTS
├── obs-widget/        # Transparent HTML/CSS/JS OBS Browser Source Widgets
├── database/          # PostgreSQL schema (users, subscriptions, widgets, supporters)
└── .github/workflows/ # CI & Auto-Unzip GitHub Actions workflows
```

## التشغيل المحلي (Local Setup)

### 1. قاعدة البيانات (PostgreSQL & Redis)
قم بتشغيل PostgreSQL و Redis، ثم نفّذ ملف `database/schema.sql`.

### 2. الخادم الخلفي (Backend)
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
سيعمل الخادم على `http://localhost:3001`.

### 3. الواجهة الأمامية (Frontend)
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
ستعمل الواجهة على `http://localhost:3000`.

### 4. روابط OBS (OBS Browser Sources)
يعمل كل ودجت عبر رابط مباشر بخلفية شفافة، مثل:
- `http://localhost:3001/widgets/alerts?uid=user_12345`
- `http://localhost:3001/widgets/top-supporters?uid=user_12345`
- `http://localhost:3001/widgets/goals?uid=user_12345`
- `http://localhost:3001/widgets/tts?uid=user_12345`
- `http://localhost:3001/widgets/social-rotator?uid=user_12345`
- `http://localhost:3001/widgets/heart-fountain?uid=user_12345`
- `http://localhost:3001/widgets/coin-jar?uid=user_12345`

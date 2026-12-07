# DZ Overlay — Full-Stack TikTok Live Overlays & Widgets SaaS

منصة **DZ Overlay** المتكاملة لصناع محتوى TikTok Live:
- **لوحة تحكم شاملة (Dashboard)** مع إحصائيات لحظية وسجل أحداث مباشر.
- **استوديو تخصيص الودجتات (Widget Studio)** مع معاينة حية وتعديل الألوان والخطوط والأهداف وبوت الدردشة.
- **7 ودجتات OBS شفافة** متصلة لحظياً عبر Socket.io.
- **دعم 3 لغات**: العربية (RTL)، الإنجليزية، والفرنسية.

## النشر على Railway
1. **Backend Service**:
   - Root Directory: `/` (فارغ)
   - Build Command: `cd backend && npm install`
   - Start Command: `cd backend && npm start`
2. **Frontend Service**:
   - Root Directory: `frontend`
   - Variables: `NEXT_PUBLIC_BACKEND_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`

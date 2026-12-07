import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DZ Overlay — TikTok Live Overlays & Widgets SaaS',
  description: 'منصة إدارة وتفاعل البث المباشر لصناع محتوى TikTok Live',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar">
      <body className="bg-[#0a0a0d] text-white antialiased">{children}</body>
    </html>
  );
}

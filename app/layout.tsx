import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
// @ts-ignore: allow global CSS side-effect import
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'VaultKeep',
  description: 'Organize your sermons, teaching notes, and documents locally.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#DC143C',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans bg-white text-gray-900 antialiased overflow-x-hidden" suppressHydrationWarning style={{
        background: 'linear-gradient(135deg, #a7f3d0 0%, #60a5fa 50%, #f0fdf4 100%)'
      }}>
        {children}
      </body>
    </html>
  );
}


import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'SignalDesk — Incident Response & Privacy-Safe Service Status',
  description: 'Incident lifecycle management, isolated communications drafting, and zero-leakage public status pages.'
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4">
            SignalDesk Operations — Separation of internal incident diagnosis from customer status publishing.
          </div>
        </footer>
      </body>
    </html>
  );
}


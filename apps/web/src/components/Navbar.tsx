'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Radio, Activity, AlertTriangle, Layers, Calendar, BarChart3, Globe, User } from 'lucide-react';
import { useState } from 'react';

export function Navbar() {
  const pathname = usePathname();
  const [currentUser] = useState<string>('Sarah Connor (Commander)');

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-xl text-slate-900 group">
            <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-sm group-hover:bg-red-700 transition">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <span>SignalDesk</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link
              href="/app/overview"
              className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                pathname === '/app/overview' || pathname.startsWith('/app/incidents')
                  ? 'bg-slate-100 text-slate-900 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Incidents
            </Link>
            <Link
              href="/app/services"
              className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                pathname === '/app/services'
                  ? 'bg-slate-100 text-slate-900 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Services
            </Link>
            <Link
              href="/app/maintenance"
              className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                pathname === '/app/maintenance'
                  ? 'bg-slate-100 text-slate-900 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Maintenance
            </Link>
            <Link
              href="/app/reports"
              className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                pathname === '/app/reports'
                  ? 'bg-slate-100 text-slate-900 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Metrics & MTTR
            </Link>
            <Link
              href="/status/acme-cloud"
              className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                pathname.startsWith('/status')
                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                Public Status
              </span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition"
          >
            <User className="w-3.5 h-3.5 text-red-600" />
            <span>{currentUser}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}


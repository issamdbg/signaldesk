import Link from 'next/link';
import { Radio, AlertTriangle, ShieldCheck, ArrowRight, EyeOff, Clock, Layers, Users } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="space-y-16 py-12">
      {/* Hero */}
      <section className="max-w-5xl mx-auto px-4 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
          <ShieldCheck className="w-4 h-4 text-red-600" />
          <span>Production Incident Response Monolith</span>
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight">
          Incident Management & <br />
          <span className="text-red-600">Privacy-Safe Status Publishing</span>
        </h1>
        <p className="max-w-2xl mx-auto text-lg text-slate-600 leading-relaxed">
          Built for engineering teams who need rigorous incident command, immutable acknowledgment timestamps, and strict cryptographic separation between internal diagnostics and public customer status.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link
            href="/app/overview"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-red-600 text-white font-medium shadow-sm hover:bg-red-700 transition"
          >
            <span>Command Center</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/status/acme-cloud"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition shadow-sm"
          >
            <span>Public Status Page</span>
          </Link>
        </div>
      </section>

      {/* Domain Invariants Showcase */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-slate-900">Engineering Invariants in SignalDesk</h2>
          <p className="text-sm text-slate-500 mt-1">Guarantees enforced at database transaction boundaries</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <EyeOff className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900 text-lg">Zero Diagnostic Leakage</h3>
            <p className="text-sm text-slate-600">
              Internal timeline notes, credentials, and host IP addresses never serialize to public status endpoints. Public updates are separately drafted and reviewed.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900 text-lg">First Ack Timestamp Stability</h3>
            <p className="text-sm text-slate-600">
              Repeated acknowledgment clicks or concurrent responder retries preserve the exact first acknowledgment timestamp and never alter MTTA metrics.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900 text-lg">Terminal Resolution & OCC</h3>
            <p className="text-sm text-slate-600">
              Incidents transition strictly through validated states with optimistic concurrency control. Reopening resolved incidents is prohibited by state machine invariants.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}


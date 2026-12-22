'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Clock, CheckCircle2, ArrowRight, Plus, Radio, ShieldAlert } from 'lucide-react';
import { IncidentSummaryDto, IncidentSeverity, IncidentState } from '@signaldesk/contracts';

const fallbackIncidents: IncidentSummaryDto[] = [
  {
    id: 'inc-active-21',
    number: 21,
    title: 'Elevated 504 Gateway Timeouts on Edge Proxy',
    severity: IncidentSeverity.SEV2_MAJOR,
    state: IncidentState.INVESTIGATING,
    declaredAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    acknowledgedAt: new Date(Date.now() - 39 * 60 * 1000).toISOString(),
    resolvedAt: null,
    commander: { id: 'u-1', displayName: 'Sarah Connor' },
    services: [{ id: 's-1', name: 'API Gateway & Edge Proxy', impactLevel: 'MAJOR' }],
    version: 1
  },
  {
    id: 'inc-resolved-20',
    number: 20,
    title: 'Database connection pool saturation',
    severity: IncidentSeverity.SEV1_CRITICAL,
    state: IncidentState.RESOLVED,
    declaredAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    acknowledgedAt: new Date(Date.now() - 23.9 * 3600 * 1000).toISOString(),
    resolvedAt: new Date(Date.now() - 23.2 * 3600 * 1000).toISOString(),
    commander: { id: 'u-1', displayName: 'Sarah Connor' },
    services: [{ id: 's-2', name: 'Primary PostgreSQL Cluster', impactLevel: 'CRITICAL' }],
    version: 3
  }
];

export default function IncidentsOverviewPage() {
  const [incidents, setIncidents] = useState<IncidentSummaryDto[]>(fallbackIncidents);
  const [filter, setFilter] = useState<'all' | 'active' | 'resolved'>('all');

  useEffect(() => {
    fetch('http://localhost:4007/api/v1/incidents')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setIncidents(data);
        }
      })
      .catch(() => {});
  }, []);

  const filtered = incidents.filter((inc) => {
    if (filter === 'active') return inc.state !== IncidentState.RESOLVED;
    if (filter === 'resolved') return inc.state === IncidentState.RESOLVED;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Incident Command Center</h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time operational triage, responder assignments, and lifecycle state management.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-md transition ${filter === 'all' ? 'bg-white shadow text-slate-900 font-bold' : 'text-slate-600'}`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('active')}
              className={`px-3 py-1.5 rounded-md transition ${filter === 'active' ? 'bg-white shadow text-slate-900 font-bold' : 'text-slate-600'}`}
            >
              Active
            </button>
            <button
              onClick={() => setFilter('resolved')}
              className={`px-3 py-1.5 rounded-md transition ${filter === 'resolved' ? 'bg-white shadow text-slate-900 font-bold' : 'text-slate-600'}`}
            >
              Resolved
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        {filtered.map((inc) => {
          const isActive = inc.state !== IncidentState.RESOLVED;
          return (
            <div
              key={inc.id}
              className={`bg-white rounded-xl border p-6 shadow-sm transition hover:shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6 ${
                isActive ? 'border-red-200 bg-red-50/10' : 'border-slate-200'
              }`}
            >
              <div className="space-y-3 max-w-2xl">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-slate-500">#{inc.number}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                      inc.severity === IncidentSeverity.SEV1_CRITICAL
                        ? 'bg-rose-100 text-rose-800'
                        : inc.severity === IncidentSeverity.SEV2_MAJOR
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {inc.severity}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                      isActive ? 'bg-red-600 text-white animate-pulse' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {inc.state}
                  </span>
                </div>

                <h2 className="text-xl font-bold text-slate-900 hover:text-red-700 transition">
                  <Link href={`/app/incidents/${inc.id}`}>{inc.title}</Link>
                </h2>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span>Commander: <strong className="text-slate-700">{inc.commander.displayName}</strong></span>
                  <span>
                    Services: {inc.services.map((s) => s.name).join(', ')}
                  </span>
                  <span>Declared: {new Date(inc.declaredAt).toLocaleTimeString()}</span>
                  {inc.acknowledgedAt && (
                    <span className="text-emerald-700 font-medium">
                      Ack: {new Date(inc.acknowledgedAt).toLocaleTimeString()}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <Link
                  href={`/app/incidents/${inc.id}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white font-medium text-xs hover:bg-slate-800 transition shadow-sm"
                >
                  <span>Open Incident Room</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}


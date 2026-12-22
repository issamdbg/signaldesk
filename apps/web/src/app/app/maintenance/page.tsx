'use client';

import { useState, useEffect } from 'react';
import { Calendar, Clock, Layers, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { MaintenanceWindowDto, MaintenanceState } from '@signaldesk/contracts';

const fallbackWindows: MaintenanceWindowDto[] = [
  {
    id: 'mw-1',
    title: 'Scheduled Database Vacuum & Storage Compaction',
    publicDescription: 'Routine maintenance window to optimize database indexes and perform storage compaction. Minimal downtime expected.',
    state: MaintenanceState.SCHEDULED,
    startsAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    endsAt: new Date(Date.now() + 26 * 3600 * 1000).toISOString(),
    affectedServices: [{ id: 's-3', name: 'Primary PostgreSQL Cluster' }]
  }
];

export default function MaintenancePage() {
  const [windows, setWindows] = useState<MaintenanceWindowDto[]>(fallbackWindows);

  useEffect(() => {
    fetch('http://localhost:4007/api/v1/maintenance')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setWindows(data);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Maintenance Windows</h1>
        <p className="text-sm text-slate-500 mt-1">
          Plan, broadcast, and track routine operational maintenance windows and service impacts.
        </p>
      </div>

      <div className="grid gap-6">
        {windows.map((w) => (
          <div key={w.id} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 text-blue-800">
                  {w.state}
                </span>
                <h2 className="text-xl font-bold text-slate-900 mt-1">{w.title}</h2>
              </div>

              <div className="text-xs text-slate-500 space-y-0.5">
                <span className="block">Starts: {new Date(w.startsAt).toLocaleString()}</span>
                <span className="block">Ends: {new Date(w.endsAt).toLocaleString()}</span>
              </div>
            </div>

            <p className="text-sm text-slate-600">{w.publicDescription}</p>

            <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
              <span className="font-medium text-slate-700">Affected Services: </span>
              {w.affectedServices.map((s) => s.name).join(', ')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


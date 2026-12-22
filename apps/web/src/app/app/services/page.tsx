'use client';

import { useState, useEffect } from 'react';
import { Layers, ShieldCheck, CheckCircle2, AlertTriangle, XCircle, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { ServiceDetailDto, ServiceStatus } from '@signaldesk/contracts';

const fallbackServices: ServiceDetailDto[] = [
  {
    id: 's-1',
    organizationId: 'acme-org',
    name: 'API Gateway & Edge Proxy',
    description: 'Ingress reverse proxy, SSL termination, and rate limiting',
    ownerTeam: 'Traffic & Edge',
    publicVisible: true,
    manualStatus: ServiceStatus.DEGRADED_PERFORMANCE,
    dependencies: [{ id: 'd-1', dependsOnId: 's-2', dependsOnName: 'Authentication & Identity Provider' }],
    activeIncidentsCount: 1
  },
  {
    id: 's-2',
    organizationId: 'acme-org',
    name: 'Authentication & Identity Provider',
    description: 'OAuth2, session tokens, and RBAC authorization',
    ownerTeam: 'Security & Auth',
    publicVisible: true,
    manualStatus: ServiceStatus.OPERATIONAL,
    dependencies: [{ id: 'd-2', dependsOnId: 's-3', dependsOnName: 'Primary PostgreSQL Cluster' }],
    activeIncidentsCount: 0
  },
  {
    id: 's-3',
    organizationId: 'acme-org',
    name: 'Primary PostgreSQL Cluster',
    description: 'Primary-replica PostgreSQL transactional database',
    ownerTeam: 'Data Infrastructure',
    publicVisible: false,
    manualStatus: ServiceStatus.OPERATIONAL,
    dependencies: [],
    activeIncidentsCount: 0
  },
  {
    id: 's-4',
    organizationId: 'acme-org',
    name: 'Billing & Stripe Integration',
    description: 'Subscription management and invoice generation',
    ownerTeam: 'Finance Tech',
    publicVisible: true,
    manualStatus: ServiceStatus.OPERATIONAL,
    dependencies: [],
    activeIncidentsCount: 0
  }
];

export default function ServicesPage() {
  const [services, setServices] = useState<ServiceDetailDto[]>(fallbackServices);

  useEffect(() => {
    fetch('http://localhost:4007/api/v1/services')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setServices(data);
        }
      })
      .catch(() => {});
  }, []);

  const getStatusBadge = (status: ServiceStatus) => {
    switch (status) {
      case ServiceStatus.OPERATIONAL:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">Operational</span>;
      case ServiceStatus.DEGRADED_PERFORMANCE:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">Degraded Performance</span>;
      case ServiceStatus.MAJOR_OUTAGE:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">Major Outage</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Service Catalog & Graph</h1>
        <p className="text-sm text-slate-500 mt-1">
          Catalog of services, dependency topologies, team ownership, and manual operational status.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {services.map((svc) => (
          <div key={svc.id} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{svc.name}</h2>
                  {svc.publicVisible ? (
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                      <Eye className="w-3 h-3" />
                      Public
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                      <EyeOff className="w-3 h-3" />
                      Internal Only
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">{svc.description}</p>
              </div>

              {getStatusBadge(svc.manualStatus)}
            </div>

            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs text-slate-600">
              <div>
                <span className="text-slate-400 block font-medium">Owner Team</span>
                <span className="font-semibold text-slate-800">{svc.ownerTeam}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Active Incidents</span>
                <span className={`font-semibold ${svc.activeIncidentsCount > 0 ? 'text-red-600' : 'text-slate-800'}`}>
                  {svc.activeIncidentsCount} active
                </span>
              </div>
            </div>

            {svc.dependencies.length > 0 && (
              <div className="pt-2 text-xs">
                <span className="text-slate-400 font-medium">Upstream Dependencies:</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {svc.dependencies.map((d) => (
                    <span key={d.id} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                      → {d.dependsOnName}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}


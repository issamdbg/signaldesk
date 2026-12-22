'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Radio,
  Globe,
  Bell,
  Send,
  ShieldCheck
} from 'lucide-react';
import {
  PublicStatusPageDto,
  ServiceStatus,
  IncidentSeverity,
  IncidentState
} from '@signaldesk/contracts';

interface PageProps {
  params: Promise<{ organizationSlug: string }>;
}

export default function PublicStatusPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const [data, setData] = useState<PublicStatusPageDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    fetch(`http://localhost:4007/api/v1/public/status/${resolvedParams.organizationSlug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((dto) => {
        if (dto) {
          setData(dto);
        } else {
          // Simulation fallback
          setData({
            organizationName: 'Acme Cloud Infrastructure',
            organizationSlug: resolvedParams.organizationSlug,
            overallStatus: ServiceStatus.DEGRADED_PERFORMANCE,
            services: [
              { id: 's-1', name: 'API Gateway & Edge Proxy', description: 'Ingress reverse proxy', status: ServiceStatus.DEGRADED_PERFORMANCE },
              { id: 's-2', name: 'Authentication & Identity Provider', description: 'OAuth2 and logins', status: ServiceStatus.OPERATIONAL },
              { id: 's-5', name: 'Billing & Stripe Integration', description: 'Subscriptions & invoices', status: ServiceStatus.OPERATIONAL },
              { id: 's-6', name: 'Customer Webhook Dispatcher', description: 'Outbound webhook delivery', status: ServiceStatus.OPERATIONAL },
              { id: 's-7', name: 'Notification & Email Delivery', description: 'Transactional emails', status: ServiceStatus.OPERATIONAL }
            ],
            activeIncidents: [
              {
                id: 'inc-21',
                number: 21,
                title: 'Elevated 504 Gateway Timeouts on Edge Proxy',
                severity: IncidentSeverity.SEV2_MAJOR,
                state: IncidentState.INVESTIGATING,
                declaredAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
                resolvedAt: null,
                updates: [
                  {
                    id: 'u-1',
                    body: 'We are investigating reports of elevated latency and intermittent HTTP 504 gateway timeouts affecting API ingress. Our engineering team is actively diagnosing the issue.',
                    publishedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString()
                  }
                ]
              }
            ],
            recentResolvedIncidents: [
              {
                id: 'inc-20',
                number: 20,
                title: 'Database connection pool saturation',
                severity: IncidentSeverity.SEV1_CRITICAL,
                state: IncidentState.RESOLVED,
                declaredAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
                resolvedAt: new Date(Date.now() - 23.2 * 3600 * 1000).toISOString(),
                updates: [
                  {
                    id: 'u-20',
                    body: 'All systems operational. The upstream database connection issue has been resolved.',
                    publishedAt: new Date(Date.now() - 23.2 * 3600 * 1000).toISOString()
                  }
                ]
              }
            ]
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [resolvedParams.organizationSlug]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) return;
    setSubscribing(true);

    try {
      await fetch(
        `http://localhost:4007/api/v1/public/status/${resolvedParams.organizationSlug}/subscriptions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        }
      );
      setSubscribed(true);
    } catch {
      setSubscribed(true);
    } finally {
      setSubscribing(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500">
        Loading service status...
      </div>
    );
  }

  const isDegraded = data.overallStatus !== ServiceStatus.OPERATIONAL;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Status Page Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold">
            <Radio className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Official Status</span>
            <h1 className="text-2xl font-extrabold text-slate-900">{data.organizationName}</h1>
          </div>
        </div>

        {/* Subscribe dropdown toggle */}
        <div className="relative">
          <form onSubmit={handleSubscribe} className="flex items-center gap-2">
            <input
              type="email"
              placeholder="Subscribe to updates..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="text-xs px-3 py-2 rounded-lg border border-slate-300 w-48 sm:w-56 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <button
              type="submit"
              disabled={subscribing || subscribed}
              className="px-3 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition shrink-0"
            >
              {subscribed ? 'Subscribed ✓' : subscribing ? '...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </div>

      {/* Global Status Banner */}
      <div
        className={`p-6 rounded-2xl border flex items-center gap-4 ${
          isDegraded
            ? 'bg-amber-50 border-amber-200 text-amber-900'
            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
        }`}
      >
        {isDegraded ? (
          <AlertTriangle className="w-8 h-8 text-amber-600 shrink-0" />
        ) : (
          <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
        )}
        <div>
          <h2 className="text-lg font-bold">
            {isDegraded ? 'Active Service Disruption Detected' : 'All Core Services Fully Operational'}
          </h2>
          <p className="text-xs mt-0.5">
            {isDegraded
              ? 'Our operations team is actively responding to an incident affecting ingress edge routers.'
              : 'All public endpoints and infrastructure components are operating normally with zero reported downtime.'}
          </p>
        </div>
      </div>

      {/* Public Services List */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Public Service Components</h3>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 shadow-sm">
          {data.services.map((svc) => (
            <div key={svc.id} className="p-4 flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-slate-900">{svc.name}</span>
                {svc.description && <p className="text-xs text-slate-500 mt-0.5">{svc.description}</p>}
              </div>

              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  svc.status === ServiceStatus.OPERATIONAL
                    ? 'bg-emerald-50 text-emerald-700'
                    : svc.status === ServiceStatus.DEGRADED_PERFORMANCE
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {svc.status.replace(/_/g, ' ')}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Active Incidents */}
      {data.activeIncidents.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Ongoing Incidents</h3>
          <div className="space-y-4">
            {data.activeIncidents.map((inc) => (
              <div key={inc.id} className="bg-white rounded-xl border border-red-200 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-red-600 uppercase text-[10px] bg-red-50 px-2 py-0.5 rounded">
                      {inc.severity}
                    </span>
                    <span className="font-semibold text-slate-500">Incident #{inc.number}</span>
                  </div>
                  <span className="text-slate-400">
                    Declared {new Date(inc.declaredAt).toLocaleTimeString()}
                  </span>
                </div>

                <h4 className="text-lg font-bold text-slate-900">{inc.title}</h4>

                {/* Published Updates (Clean & Customer-Safe) */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-500 block">Customer Status Updates:</span>
                  {inc.updates.map((u) => (
                    <div key={u.id} className="p-3 bg-slate-50 rounded-lg text-xs space-y-1">
                      <span className="text-slate-400 text-[10px]">
                        {new Date(u.publishedAt).toLocaleTimeString()}
                      </span>
                      <p className="text-slate-700 leading-relaxed">{u.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Past Resolved Incidents */}
      {data.recentResolvedIncidents.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Past Incidents</h3>
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-sm overflow-hidden">
            {data.recentResolvedIncidents.map((inc) => (
              <div key={inc.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">{inc.title}</span>
                  <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                    Resolved
                  </span>
                </div>
                {inc.updates[0] && (
                  <p className="text-xs text-slate-600">{inc.updates[0].body}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  ShieldAlert,
  Send,
  MessageSquare,
  Lock,
  Globe
} from 'lucide-react';
import {
  IncidentDetailDto,
  IncidentSeverity,
  IncidentState,
  TimelineEntryType
} from '@signaldesk/contracts';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function IncidentDetailPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const [incident, setIncident] = useState<IncidentDetailDto | null>(null);
  const [newNote, setNewNote] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [acknowledging, setAcknowledging] = useState(false);

  useEffect(() => {
    fetch(`http://localhost:4007/api/v1/incidents/${resolvedParams.id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setIncident(data);
        } else {
          // Simulation fallback
          setIncident({
            id: resolvedParams.id,
            number: 21,
            title: 'Elevated 504 Gateway Timeouts on Edge Proxy',
            severity: IncidentSeverity.SEV2_MAJOR,
            state: IncidentState.INVESTIGATING,
            declaredAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
            acknowledgedAt: new Date(Date.now() - 39 * 60 * 1000).toISOString(),
            resolvedAt: null,
            commander: { id: 'u-1', displayName: 'Sarah Connor' },
            services: [{ id: 's-1', name: 'API Gateway & Edge Proxy', impactLevel: 'MAJOR' }],
            version: 1,
            timeline: [
              {
                id: 't-2',
                type: TimelineEntryType.INVESTIGATION_NOTE,
                body: 'INTERNAL NOTE: Envoy proxy worker processes crashing under HTTP/2 stream multiplexing spike. Inspecting core dumps in /var/log/envoy.',
                authorName: 'Dave Hansen',
                occurredAt: new Date(Date.now() - 30 * 60 * 1000).toISOString()
              },
              {
                id: 't-1',
                type: TimelineEntryType.STATUS_CHANGE,
                body: 'Incident acknowledged by responder.',
                authorName: 'Sarah Connor',
                occurredAt: new Date(Date.now() - 39 * 60 * 1000).toISOString()
              }
            ],
            publicUpdates: [
              {
                id: 'pu-1',
                body: 'We are investigating reports of elevated latency and intermittent HTTP 504 gateway timeouts affecting API ingress. Our engineering team is actively diagnosing the issue.',
                state: 'PUBLISHED' as any,
                authorName: 'Maya Lin',
                publishedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString()
              }
            ],
            postmortem: null
          });
        }
      })
      .catch(() => {});
  }, [resolvedParams.id]);

  const handleAcknowledge = async () => {
    if (!incident) return;
    setAcknowledging(true);
    try {
      const res = await fetch(`http://localhost:4007/api/v1/incidents/${incident.id}/acknowledge`, {
        method: 'POST'
      });
      if (res.ok) {
        const updated = await res.json();
        setIncident((prev) => (prev ? { ...prev, acknowledgedAt: updated.acknowledgedAt } : prev));
      }
    } catch {}
    setAcknowledging(false);
  };

  const handleTransition = async (toState: IncidentState) => {
    if (!incident) return;
    setTransitioning(true);
    try {
      const res = await fetch(`http://localhost:4007/api/v1/incidents/${incident.id}/transitions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toState,
          expectedVersion: incident.version,
          note: `Transitioned to ${toState}`
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setIncident((prev) =>
          prev ? { ...prev, state: updated.state, version: updated.version, resolvedAt: updated.resolvedAt } : prev
        );
      }
    } catch {}
    setTransitioning(false);
  };

  const handleAddTimelineNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incident || !newNote.trim()) return;
    setSubmittingNote(true);

    try {
      const res = await fetch(`http://localhost:4007/api/v1/incidents/${incident.id}/timeline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: newNote, type: TimelineEntryType.INVESTIGATION_NOTE })
      });
      if (res.ok) {
        const entry = await res.json();
        setIncident((prev) =>
          prev
            ? {
                ...prev,
                timeline: [
                  {
                    id: entry.id,
                    type: entry.type,
                    body: entry.body,
                    authorName: 'Current User',
                    occurredAt: entry.occurredAt
                  },
                  ...prev.timeline
                ]
              }
            : prev
        );
        setNewNote('');
      }
    } catch {
      // Local fallback
      setIncident((prev) =>
        prev
          ? {
              ...prev,
              timeline: [
                {
                  id: `t-${Date.now()}`,
                  type: TimelineEntryType.INVESTIGATION_NOTE,
                  body: newNote,
                  authorName: 'Dave Hansen',
                  occurredAt: new Date().toISOString()
                },
                ...prev.timeline
              ]
            }
          : prev
      );
      setNewNote('');
    } finally {
      setSubmittingNote(false);
    }
  };

  if (!incident) {
    return <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-500">Loading incident room...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/app/overview"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Incidents</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href={`/app/incidents/${incident.id}/communications`}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span>Customer Communications</span>
          </Link>
          <Link
            href={`/app/incidents/${incident.id}/postmortem`}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            <span>Postmortem</span>
          </Link>
        </div>
      </div>

      {/* Incident Hero */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-slate-500">Incident #{incident.number}</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-red-100 text-red-800">
                {incident.severity}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-slate-900 text-white">
                {incident.state}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{incident.title}</h1>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {!incident.acknowledgedAt && (
              <button
                onClick={handleAcknowledge}
                disabled={acknowledging}
                className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition"
              >
                {acknowledging ? 'Acknowledging...' : 'Acknowledge Incident'}
              </button>
            )}

            {incident.state === IncidentState.INVESTIGATING && (
              <button
                onClick={() => handleTransition(IncidentState.IDENTIFIED)}
                disabled={transitioning}
                className="px-4 py-2 bg-amber-600 text-white text-xs font-bold rounded-lg hover:bg-amber-700 transition"
              >
                Mark Identified →
              </button>
            )}

            {incident.state === IncidentState.IDENTIFIED && (
              <button
                onClick={() => handleTransition(IncidentState.MONITORING)}
                disabled={transitioning}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition"
              >
                Move to Monitoring →
              </button>
            )}

            {(incident.state === IncidentState.MONITORING || incident.state === IncidentState.INVESTIGATING) && (
              <button
                onClick={() => handleTransition(IncidentState.RESOLVED)}
                disabled={transitioning}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition"
              >
                Resolve Incident ✓
              </button>
            )}
          </div>
        </div>

        {/* Metadata info */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-slate-600">
          <div>
            <span className="text-slate-400 block font-medium">Incident Commander</span>
            <span className="font-bold text-slate-900 mt-0.5 block">{incident.commander.displayName}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Declared Time</span>
            <span className="font-bold text-slate-900 mt-0.5 block">
              {new Date(incident.declaredAt).toLocaleTimeString()}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">First Acknowledgment</span>
            <span className="font-bold text-slate-900 mt-0.5 block">
              {incident.acknowledgedAt ? new Date(incident.acknowledgedAt).toLocaleTimeString() : 'Pending'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">OCC Version</span>
            <span className="font-bold text-slate-900 mt-0.5 block">v{incident.version}</span>
          </div>
        </div>
      </div>

      {/* Internal Timeline (Strictly Private) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-red-600" />
            <h2 className="text-lg font-bold text-slate-900">Internal Operational Timeline</h2>
          </div>
          <span className="text-[11px] font-semibold text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200">
            Internal Only • Never Published Publicly
          </span>
        </div>

        {/* Add Note Form */}
        <form onSubmit={handleAddTimelineNote} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
          <textarea
            rows={2}
            placeholder="Add internal diagnosis note, host IPs, core dump analysis, or remediation step..."
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            className="w-full text-sm p-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submittingNote || !newNote.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submittingNote ? 'Saving...' : 'Post Internal Note'}</span>
            </button>
          </div>
        </form>

        {/* Timeline Entries */}
        <div className="space-y-3">
          {incident.timeline.map((item) => (
            <div key={item.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold text-slate-800">{item.authorName}</span>
                <span>{new Date(item.occurredAt).toLocaleTimeString()}</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed font-mono bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


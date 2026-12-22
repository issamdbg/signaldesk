'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { Globe, ArrowLeft, Send, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { PublicUpdateState } from '@signaldesk/contracts';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CommunicationsPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const [updates, setUpdates] = useState<any[]>([]);
  const [newUpdateBody, setNewUpdateBody] = useState('');
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`http://localhost:4007/api/v1/incidents/${resolvedParams.id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.publicUpdates) {
          setUpdates(data.publicUpdates);
        } else {
          // Fallback simulation
          setUpdates([
            {
              id: 'pu-1',
              body: 'We are investigating reports of elevated latency and intermittent HTTP 504 gateway timeouts affecting API ingress. Our engineering team is actively diagnosing the issue.',
              state: PublicUpdateState.PUBLISHED,
              authorName: 'Maya Lin',
              publishedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString()
            }
          ]);
        }
      })
      .catch(() => {});
  }, [resolvedParams.id]);

  const handlePostUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUpdateBody.trim()) return;
    setSubmitting(true);

    try {
      const res = await fetch(`http://localhost:4007/api/v1/incidents/${resolvedParams.id}/public-updates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: newUpdateBody, publishImmediately })
      });

      if (res.ok) {
        const item = await res.json();
        setUpdates((prev) => [
          {
            id: item.id,
            body: item.body,
            state: item.state,
            authorName: 'Communications Lead',
            publishedAt: item.publishedAt
          },
          ...prev
        ]);
        setNewUpdateBody('');
      }
    } catch {
      // Local fallback
      setUpdates((prev) => [
        {
          id: `pu-${Date.now()}`,
          body: newUpdateBody,
          state: publishImmediately ? PublicUpdateState.PUBLISHED : PublicUpdateState.DRAFT,
          authorName: 'Maya Lin',
          publishedAt: publishImmediately ? new Date().toISOString() : null
        },
        ...prev
      ]);
      setNewUpdateBody('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link
        href={`/app/incidents/${resolvedParams.id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Incident Command Room</span>
      </Link>

      <div className="border-b border-slate-200 pb-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 mb-2">
          <Globe className="w-3.5 h-3.5" />
          <span>Customer Communications Desk</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Public Status Broadcasts</h1>
        <p className="text-sm text-slate-500 mt-1">
          Draft customer-facing announcements. Public updates are published to your status page and delivered to verified subscribers.
        </p>
      </div>

      {/* Broadcast Form */}
      <form onSubmit={handlePostUpdate} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Author Customer Update</h2>
        <textarea
          rows={3}
          placeholder="e.g. We have identified the cause of elevated gateway timeouts and are rolling out traffic rerouting..."
          value={newUpdateBody}
          onChange={(e) => setNewUpdateBody(e.target.value)}
          className="w-full text-sm p-3.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={publishImmediately}
              onChange={(e) => setPublishImmediately(e.target.checked)}
              className="rounded text-blue-600"
            />
            <span>Publish immediately and dispatch subscriber notifications</span>
          </label>

          <button
            type="submit"
            disabled={submitting || !newUpdateBody.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white font-semibold text-xs hover:bg-blue-700 transition shadow-sm disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'Broadcasting...' : 'Broadcast Public Update'}</span>
          </button>
        </div>
      </form>

      {/* Broadcast History */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Broadcast History</h3>
        <div className="space-y-3">
          {updates.map((u) => (
            <div key={u.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">By {u.authorName}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700">
                  {u.state}
                </span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{u.body}</p>
              {u.publishedAt && (
                <span className="text-[11px] text-slate-400 block pt-1">
                  Published: {new Date(u.publishedAt).toLocaleTimeString()}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


'use client';

import { useState, use } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, MessageSquare, Plus, ShieldCheck } from 'lucide-react';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function PostmortemPage({ params }: PageProps) {
  const resolvedParams = use(params);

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
        <h1 className="text-2xl font-bold text-slate-900">Blameless Postmortem & Action Items</h1>
        <p className="text-sm text-slate-500 mt-1">
          Review systemic factors, timeline events, and track preventive engineering action items.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Executive Summary</h2>
          <p className="text-sm text-slate-700 leading-relaxed mt-2 bg-slate-50 p-4 rounded-xl border border-slate-100">
            During peak ingress traffic, Envoy proxy instances experienced intermittent worker process crashes caused by memory fragmentation under rapid HTTP/2 stream multiplexing. Automatic pod restarts temporarily surfaced as HTTP 504 Gateway Timeouts to end users before buffer sizes were increased and worker concurrency was rebalanced.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Contributing Factors</h2>
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5 mt-2">
            <li>Default buffer allocation in Envoy v1.28 helm chart was insufficient for high multiplexing.</li>
            <li>Synthetic health check probe timeouts were too aggressive during pod restart cycles.</li>
            <li>Lack of early alert threshold on Envoy worker restart rate.</li>
          </ul>
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Remediation Action Items</h2>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 bg-slate-50 flex items-center justify-between text-xs">
              <div>
                <span className="font-semibold text-slate-800">1. Adjust Envoy buffer allocation in production helm values</span>
                <span className="block text-slate-500 mt-0.5">Assigned to: Dave Hansen</span>
              </div>
              <span className="px-2.5 py-1 rounded-full font-bold uppercase text-[10px] bg-emerald-100 text-emerald-800">
                Completed
              </span>
            </div>
            <div className="p-4 bg-white flex items-center justify-between text-xs">
              <div>
                <span className="font-semibold text-slate-800">2. Introduce Prometheus alert for Envoy worker process restart rate &gt; 2 / 5m</span>
                <span className="block text-slate-500 mt-0.5">Assigned to: Sarah Connor</span>
              </div>
              <span className="px-2.5 py-1 rounded-full font-bold uppercase text-[10px] bg-blue-100 text-blue-800">
                In Progress
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


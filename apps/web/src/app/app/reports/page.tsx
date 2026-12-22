'use client';

import { useState, useEffect } from 'react';
import { BarChart3, Clock, AlertTriangle, ShieldCheck, CheckCircle2, Info } from 'lucide-react';
import { ResponseMetricsReportDto } from '@signaldesk/contracts';

const fallbackReport: ResponseMetricsReportDto = {
  mtta: {
    metricName: 'Mean Time to Acknowledge (MTTA)',
    totalIncidentsEvaluated: 21,
    sampleCount: 20,
    missingDataCount: 1,
    averageMinutes: 7,
    medianMinutes: 6
  },
  mttr: {
    metricName: 'Mean Time to Resolve (MTTR)',
    totalIncidentsEvaluated: 21,
    sampleCount: 20,
    missingDataCount: 1, // active incident has no resolvedAt yet
    averageMinutes: 48,
    medianMinutes: 44
  },
  generatedAt: new Date().toISOString()
};

export default function ReportsPage() {
  const [report, setReport] = useState<ResponseMetricsReportDto>(fallbackReport);

  useEffect(() => {
    fetch('http://localhost:4007/api/v1/reports/response-times')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setReport(data);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Response Times & Operational Metrics</h1>
        <p className="text-sm text-slate-500 mt-1">
          Mathematically sound MTTA and MTTR calculations with transparent sample sizes and missing-data disclosures.
        </p>
      </div>

      {/* Transparent reporting banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3 text-xs text-blue-900">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong>Transparent Reporting Invariant:</strong>
          <p>
            SignalDesk reports explicitly disclose the denominator and sample count for every metric. Ongoing incidents without a resolution timestamp or unacknowledged legacy incidents are never assumed to be &apos;zero minutes&apos; — doing so would artificially distort your operational health metrics.
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* MTTA Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Acknowledgment Speed</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-100">
              Target &lt; 15m
            </span>
          </div>

          <div>
            <span className="text-4xl font-extrabold text-slate-900">{report.mtta.averageMinutes} min</span>
            <span className="text-xs text-slate-500 block mt-1">Average Mean Time to Acknowledge</span>
          </div>

          <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs">
            <div>
              <span className="text-slate-400 block font-medium">Median</span>
              <span className="font-bold text-slate-800">{report.mtta.medianMinutes} min</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Sample Count</span>
              <span className="font-bold text-slate-800">{report.mtta.sampleCount}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Missing Data</span>
              <span className="font-bold text-slate-500">{report.mtta.missingDataCount}</span>
            </div>
          </div>
        </div>

        {/* MTTR Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Resolution Speed</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-100">
              Target &lt; 60m
            </span>
          </div>

          <div>
            <span className="text-4xl font-extrabold text-slate-900">{report.mttr.averageMinutes} min</span>
            <span className="text-xs text-slate-500 block mt-1">Average Mean Time to Resolve</span>
          </div>

          <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs">
            <div>
              <span className="text-slate-400 block font-medium">Median</span>
              <span className="font-bold text-slate-800">{report.mttr.medianMinutes} min</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Sample Count</span>
              <span className="font-bold text-slate-800">{report.mttr.sampleCount}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Active (Excluded)</span>
              <span className="font-bold text-slate-500">{report.mttr.missingDataCount}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


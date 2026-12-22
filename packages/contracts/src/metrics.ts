export interface IncidentMetricItem {
  declaredAt: Date | string;
  acknowledgedAt?: Date | string | null;
  resolvedAt?: Date | string | null;
}

export interface MetricSummary {
  metricName: string;
  totalIncidentsEvaluated: number;
  sampleCount: number;
  missingDataCount: number;
  averageMinutes: number | null;
  medianMinutes: number | null;
}

/**
 * Calculates MTTA (Mean Time to Acknowledge):
 * - Formula: (acknowledgedAt - declaredAt) in minutes.
 * - Invariant: If acknowledgedAt is missing or null, the incident is EXCLUDED from
 *   the average calculation rather than treated as 0 seconds!
 */
export function calculateMTTA(incidents: IncidentMetricItem[]): MetricSummary {
  const durations: number[] = [];
  let missing = 0;

  for (const inc of incidents) {
    if (!inc.acknowledgedAt) {
      missing++;
      continue;
    }

    const declaredMs = new Date(inc.declaredAt).getTime();
    const ackMs = new Date(inc.acknowledgedAt).getTime();
    const durationMinutes = Math.max(0, Math.round((ackMs - declaredMs) / (1000 * 60)));
    durations.push(durationMinutes);
  }

  const sampleCount = durations.length;
  let avg: number | null = null;
  let median: number | null = null;

  if (sampleCount > 0) {
    const sum = durations.reduce((a, b) => a + b, 0);
    avg = Math.round(sum / sampleCount);

    durations.sort((a, b) => a - b);
    const mid = Math.floor(sampleCount / 2);
    median = sampleCount % 2 !== 0 ? durations[mid] : Math.round((durations[mid - 1] + durations[mid]) / 2);
  }

  return {
    metricName: 'Mean Time to Acknowledge (MTTA)',
    totalIncidentsEvaluated: incidents.length,
    sampleCount,
    missingDataCount: missing,
    averageMinutes: avg,
    medianMinutes: median
  };
}

/**
 * Calculates MTTR (Mean Time to Resolve):
 * - Formula: (resolvedAt - declaredAt) in minutes.
 * - Invariant: Active or unresolved incidents are EXCLUDED from resolution averages
 *   and explicitly disclosed in missingDataCount.
 */
export function calculateMTTR(incidents: IncidentMetricItem[]): MetricSummary {
  const durations: number[] = [];
  let missing = 0;

  for (const inc of incidents) {
    if (!inc.resolvedAt) {
      missing++;
      continue;
    }

    const declaredMs = new Date(inc.declaredAt).getTime();
    const resolvedMs = new Date(inc.resolvedAt).getTime();
    const durationMinutes = Math.max(0, Math.round((resolvedMs - declaredMs) / (1000 * 60)));
    durations.push(durationMinutes);
  }

  const sampleCount = durations.length;
  let avg: number | null = null;
  let median: number | null = null;

  if (sampleCount > 0) {
    const sum = durations.reduce((a, b) => a + b, 0);
    avg = Math.round(sum / sampleCount);

    durations.sort((a, b) => a - b);
    const mid = Math.floor(sampleCount / 2);
    median = sampleCount % 2 !== 0 ? durations[mid] : Math.round((durations[mid - 1] + durations[mid]) / 2);
  }

  return {
    metricName: 'Mean Time to Resolve (MTTR)',
    totalIncidentsEvaluated: incidents.length,
    sampleCount,
    missingDataCount: missing,
    averageMinutes: avg,
    medianMinutes: median
  };
}


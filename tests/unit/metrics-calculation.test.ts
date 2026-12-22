import { describe, it, expect } from 'vitest';
import {
  calculateMTTA,
  calculateMTTR,
  IncidentMetricItem
} from '../../packages/contracts/src/index.js';

describe('Operational Metrics & Transparent Reporting Unit Tests', () => {
  it('calculates MTTA accurately and excludes incidents with missing acknowledgment', () => {
    const incidents: IncidentMetricItem[] = [
      // 1. Declared at 10:00, Ack at 10:05 -> 5 mins
      { declaredAt: '2025-01-01T10:00:00Z', acknowledgedAt: '2025-01-01T10:05:00Z' },
      // 2. Declared at 11:00, Ack at 11:15 -> 15 mins
      { declaredAt: '2025-01-01T11:00:00Z', acknowledgedAt: '2025-01-01T11:15:00Z' },
      // 3. Declared at 12:00, Ack at 12:10 -> 10 mins
      { declaredAt: '2025-01-01T12:00:00Z', acknowledgedAt: '2025-01-01T12:10:00Z' },
      // 4. Missing acknowledgment (unacknowledged or legacy)
      { declaredAt: '2025-01-01T13:00:00Z', acknowledgedAt: null }
    ];

    const report = calculateMTTA(incidents);

    // Invariant: Missing data is disclosed and excluded from average, NEVER treated as 0 seconds!
    expect(report.totalIncidentsEvaluated).toBe(4);
    expect(report.sampleCount).toBe(3);
    expect(report.missingDataCount).toBe(1);

    // Sum of samples: 5 + 15 + 10 = 30 mins / 3 samples = 10 mins average
    expect(report.averageMinutes).toBe(10);
    expect(report.medianMinutes).toBe(10);
  });

  it('calculates MTTR accurately and excludes ongoing active incidents', () => {
    const incidents: IncidentMetricItem[] = [
      // 1. Declared at 10:00, Resolved at 10:30 -> 30 mins
      { declaredAt: '2025-01-01T10:00:00Z', resolvedAt: '2025-01-01T10:30:00Z' },
      // 2. Declared at 12:00, Resolved at 13:00 -> 60 mins
      { declaredAt: '2025-01-01T12:00:00Z', resolvedAt: '2025-01-01T13:00:00Z' },
      // 3. Ongoing active incident (no resolvedAt yet!)
      { declaredAt: '2025-01-01T14:00:00Z', resolvedAt: null }
    ];

    const report = calculateMTTR(incidents);

    expect(report.totalIncidentsEvaluated).toBe(3);
    expect(report.sampleCount).toBe(2);
    expect(report.missingDataCount).toBe(1);

    // Average: (30 + 60) / 2 = 45 mins
    expect(report.averageMinutes).toBe(45);
    expect(report.medianMinutes).toBe(45);
  });

  it('handles empty dataset gracefully without division by zero', () => {
    const report = calculateMTTA([]);
    expect(report.totalIncidentsEvaluated).toBe(0);
    expect(report.sampleCount).toBe(0);
    expect(report.missingDataCount).toBe(0);
    expect(report.averageMinutes).toBeNull();
    expect(report.medianMinutes).toBeNull();
  });
});


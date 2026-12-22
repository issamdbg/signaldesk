import { describe, it, expect } from 'vitest';
import {
  IncidentSeverity,
  IncidentState,
  ServiceStatus,
  PublicUpdateState,
  canTransition,
  assertValidTransition,
  assertExpectedVersion,
  applyFirstAcknowledgment,
  toPublicServiceDto,
  toPublicIncidentDto,
  calculateMTTA,
  calculateMTTR
} from '../../packages/contracts/src/index.js';

describe('SignalDesk Critical Incident Lifecycle & Privacy Integration Suite', () => {
  it('executes the full incident lifecycle with first ack stability, OCC versioning, and zero public leakage', () => {
    // 1. Commander declares an incident affecting API Gateway (public) and Postgres (internal)
    const declaredAt = new Date('2025-01-10T09:00:00Z');
    let incidentState = IncidentState.INVESTIGATING;
    let incidentVersion = 1;
    let acknowledgedAt: Date | null = null;
    let resolvedAt: Date | null = null;

    // 2. First Acknowledgment
    const firstAckTime = new Date('2025-01-10T09:06:00Z');
    acknowledgedAt = applyFirstAcknowledgment(acknowledgedAt, firstAckTime);
    expect(acknowledgedAt).toEqual(firstAckTime);

    // Repeated/concurrent acknowledgment request 10 minutes later must NOT alter timestamp
    const duplicateAckAttempt = applyFirstAcknowledgment(acknowledgedAt, new Date('2025-01-10T09:16:00Z'));
    expect(duplicateAckAttempt).toEqual(firstAckTime); // Preserved!

    // 3. Responders append private internal diagnosis notes
    const privateTimeline = [
      {
        id: 't-1',
        type: 'STATUS_CHANGE',
        body: 'Incident declared by monitoring alert pager.',
        occurredAt: declaredAt
      },
      {
        id: 't-2',
        type: 'INVESTIGATION_NOTE',
        body: 'INTERNAL NOTE: Envoy proxy worker processes crashing under HTTP/2 stream multiplexing spike. Inspecting core dumps in /var/log/envoy on 10.0.4.15.',
        occurredAt: new Date('2025-01-10T09:15:00Z')
      }
    ];

    // 4. Communications manager writes and publishes a customer-facing status update
    const publicUpdates = [
      {
        id: 'pu-1',
        incidentId: 'inc-demo-1',
        body: 'We are investigating reports of elevated latency and intermittent HTTP 504 gateway timeouts affecting API ingress. Our engineering team is actively diagnosing the issue.',
        state: PublicUpdateState.PUBLISHED,
        publishedAt: new Date('2025-01-10T09:18:00Z')
      }
    ];

    // 5. Transition to IDENTIFIED with OCC check
    assertExpectedVersion(incidentVersion, 1);
    assertValidTransition(incidentState, IncidentState.IDENTIFIED);
    incidentState = IncidentState.IDENTIFIED;
    incidentVersion++; // version becomes 2

    // Stale transition attempt with old version 1 must fail
    expect(() => assertExpectedVersion(incidentVersion, 1)).toThrow(/Optimistic concurrency conflict/);

    // 6. Transition to MONITORING
    assertExpectedVersion(incidentVersion, 2);
    assertValidTransition(incidentState, IncidentState.MONITORING);
    incidentState = IncidentState.MONITORING;
    incidentVersion++; // version becomes 3

    // 7. Transition to RESOLVED
    assertExpectedVersion(incidentVersion, 3);
    assertValidTransition(incidentState, IncidentState.RESOLVED);
    incidentState = IncidentState.RESOLVED;
    resolvedAt = new Date('2025-01-10T09:45:00Z');
    incidentVersion++; // version becomes 4

    // 8. Reopening is strictly prohibited
    expect(() => assertValidTransition(incidentState, IncidentState.INVESTIGATING)).toThrow(
      /Invalid incident transition from 'RESOLVED' to 'INVESTIGATING'/
    );

    // 9. Verify Public Status Projection: Zero Leakage
    const publicIncident = toPublicIncidentDto(
      {
        id: 'inc-demo-1',
        number: 1,
        title: 'Elevated 504 Gateway Timeouts on Edge Proxy',
        severity: IncidentSeverity.SEV2_MAJOR,
        state: incidentState,
        declaredAt,
        resolvedAt,
        timelineEntries: privateTimeline // Should be completely redacted!
      },
      publicUpdates
    );

    // Assert internal timeline and sensitive notes are NOT in public projection
    expect((publicIncident as any).timelineEntries).toBeUndefined();
    expect(publicIncident.updates).toHaveLength(1);
    expect(publicIncident.updates[0].body).not.toContain('core dumps');
    expect(publicIncident.updates[0].body).not.toContain('10.0.4.15');
    expect(publicIncident.updates[0].body).toContain('We are investigating reports');

    // 10. Verify Metric Accuracy
    const mtta = calculateMTTA([{ declaredAt, acknowledgedAt }]);
    expect(mtta.averageMinutes).toBe(6); // 9:06 - 9:00 = 6 mins

    const mttr = calculateMTTR([{ declaredAt, resolvedAt }]);
    expect(mttr.averageMinutes).toBe(45); // 9:45 - 9:00 = 45 mins
  });
});


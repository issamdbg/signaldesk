import { describe, it, expect } from 'vitest';
import {
  canTransition,
  assertValidTransition,
  assertExpectedVersion,
  applyFirstAcknowledgment,
  IncidentState
} from '../../packages/contracts/src/index.js';

describe('SignalDesk Incident Lifecycle & State Machine Unit Tests', () => {
  it('validates permitted incident lifecycle state transitions', () => {
    // Valid transitions
    expect(canTransition(IncidentState.INVESTIGATING, IncidentState.IDENTIFIED)).toBe(true);
    expect(canTransition(IncidentState.INVESTIGATING, IncidentState.MONITORING)).toBe(true);
    expect(canTransition(IncidentState.INVESTIGATING, IncidentState.RESOLVED)).toBe(true);

    expect(canTransition(IncidentState.IDENTIFIED, IncidentState.MONITORING)).toBe(true);
    expect(canTransition(IncidentState.IDENTIFIED, IncidentState.RESOLVED)).toBe(true);
    expect(canTransition(IncidentState.IDENTIFIED, IncidentState.INVESTIGATING)).toBe(true);

    expect(canTransition(IncidentState.MONITORING, IncidentState.RESOLVED)).toBe(true);
    expect(canTransition(IncidentState.MONITORING, IncidentState.INVESTIGATING)).toBe(true);

    // Same state is idempotent
    expect(canTransition(IncidentState.INVESTIGATING, IncidentState.INVESTIGATING)).toBe(true);
  });

  it('prohibits reopening resolved incidents per state machine invariants', () => {
    // Terminal state: RESOLVED cannot transition to any active state
    expect(canTransition(IncidentState.RESOLVED, IncidentState.INVESTIGATING)).toBe(false);
    expect(canTransition(IncidentState.RESOLVED, IncidentState.IDENTIFIED)).toBe(false);
    expect(canTransition(IncidentState.RESOLVED, IncidentState.MONITORING)).toBe(false);

    expect(() =>
      assertValidTransition(IncidentState.RESOLVED, IncidentState.INVESTIGATING)
    ).toThrow(/Invalid incident transition from 'RESOLVED' to 'INVESTIGATING'/);
  });

  it('optimistic concurrency control detects and blocks stale expectedVersion updates', () => {
    // Current version matches expected version -> passes
    expect(() => assertExpectedVersion(3, 3)).not.toThrow();

    // Stale version (another responder transitioned it to version 4) -> throws conflict error
    expect(() => assertExpectedVersion(4, 3)).toThrow(
      /Optimistic concurrency conflict: Expected version 3, but incident is currently at version 4/
    );
  });

  it('first acknowledgment timestamp remains stable across retries and repeated clicks', () => {
    const initialAckTime = new Date('2025-01-10T14:05:00Z');

    // First call with null/undefined -> returns new timestamp
    const now = new Date('2025-01-10T14:05:00Z');
    const firstRecorded = applyFirstAcknowledgment(null, now);
    expect(firstRecorded).toEqual(initialAckTime);

    // Second call 10 minutes later (retry or duplicate click) -> must preserve initial timestamp!
    const laterTime = new Date('2025-01-10T14:15:00Z');
    const retryResult = applyFirstAcknowledgment(initialAckTime, laterTime);
    expect(retryResult).toEqual(initialAckTime);
    expect(retryResult).not.toEqual(laterTime);
  });
});


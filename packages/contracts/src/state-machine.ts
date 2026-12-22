import { IncidentState } from './enums.js';

export const VALID_INCIDENT_TRANSITIONS: Record<IncidentState, IncidentState[]> = {
  [IncidentState.INVESTIGATING]: [
    IncidentState.IDENTIFIED,
    IncidentState.MONITORING,
    IncidentState.RESOLVED
  ],
  [IncidentState.IDENTIFIED]: [
    IncidentState.MONITORING,
    IncidentState.RESOLVED,
    IncidentState.INVESTIGATING
  ],
  [IncidentState.MONITORING]: [
    IncidentState.RESOLVED,
    IncidentState.INVESTIGATING
  ],
  // RESOLVED is terminal: MVP prohibits reopening and requires a linked new incident.
  [IncidentState.RESOLVED]: []
};

export function canTransition(from: IncidentState, to: IncidentState): boolean {
  if (from === to) return true; // Idempotent same-state
  const allowed = VALID_INCIDENT_TRANSITIONS[from];
  return allowed ? allowed.includes(to) : false;
}

export function assertValidTransition(from: IncidentState, to: IncidentState): void {
  if (!canTransition(from, to)) {
    throw new Error(
      `Invalid incident transition from '${from}' to '${to}'. Reopening resolved incidents is prohibited; create a linked incident instead.`
    );
  }
}

export function assertExpectedVersion(currentVersion: number, expectedVersion: number): void {
  if (currentVersion !== expectedVersion) {
    throw new Error(
      `Optimistic concurrency conflict: Expected version ${expectedVersion}, but incident is currently at version ${currentVersion}.`
    );
  }
}

/**
 * First Acknowledgment Invariant:
 * Retries or repeated acknowledgment requests preserve the exact initial timestamp
 * and do not overwrite or artificially inflate acknowledgment duration.
 */
export function applyFirstAcknowledgment(
  currentAcknowledgedAt: Date | string | null | undefined,
  now: Date = new Date()
): Date {
  if (currentAcknowledgedAt) {
    return typeof currentAcknowledgedAt === 'string'
      ? new Date(currentAcknowledgedAt)
      : currentAcknowledgedAt;
  }
  return now;
}


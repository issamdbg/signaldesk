import {
  IncidentSeverity,
  IncidentState,
  ServiceStatus,
  PublicUpdateState
} from './enums.js';

export interface ServiceRaw {
  id: string;
  organizationId: string;
  name: string;
  description?: string | null;
  ownerTeam: string;
  publicVisible: boolean;
  manualStatus: ServiceStatus;
}

export interface PublicServiceDto {
  id: string;
  name: string;
  description?: string | null;
  status: ServiceStatus;
}

export interface PublicUpdateRaw {
  id: string;
  incidentId: string;
  body: string;
  state: PublicUpdateState;
  publishedAt?: Date | string | null;
}

export interface PublicUpdateDto {
  id: string;
  body: string;
  publishedAt: string;
}

export interface IncidentRaw {
  id: string;
  number: number;
  title: string;
  severity: IncidentSeverity;
  state: IncidentState;
  declaredAt: Date | string;
  resolvedAt?: Date | string | null;
  timelineEntries?: any[]; // Private!
  responders?: any[]; // Private!
  postmortem?: any; // Private!
}

export interface PublicIncidentDto {
  id: string;
  number: number;
  title: string;
  severity: IncidentSeverity;
  state: IncidentState;
  declaredAt: string;
  resolvedAt?: string | null;
  updates: PublicUpdateDto[];
}

export interface PublicStatusPageDto {
  organizationName: string;
  organizationSlug: string;
  overallStatus: ServiceStatus;
  services: PublicServiceDto[];
  activeIncidents: PublicIncidentDto[];
  recentResolvedIncidents: PublicIncidentDto[];
}

/**
 * Redacts private operational data and produces public status service projection.
 */
export function toPublicServiceDto(service: ServiceRaw): PublicServiceDto | null {
  if (!service.publicVisible) {
    return null; // Conceal internal service completely!
  }
  return {
    id: service.id,
    name: service.name,
    description: service.description,
    status: service.manualStatus
  };
}

/**
 * Strict Zero-Leakage Public Incident Projection:
 * Strips internal timeline notes, diagnostics, responder assignments, and postmortems.
 * Exposes ONLY explicitly published public updates.
 */
export function toPublicIncidentDto(
  incident: IncidentRaw,
  updates: PublicUpdateRaw[] = []
): PublicIncidentDto {
  const publishedUpdates = updates
    .filter((u) => u.state === PublicUpdateState.PUBLISHED && u.publishedAt)
    .sort((a, b) => new Date(b.publishedAt!).getTime() - new Date(a.publishedAt!).getTime())
    .map((u) => ({
      id: u.id,
      body: u.body,
      publishedAt:
        typeof u.publishedAt === 'string' ? u.publishedAt : u.publishedAt!.toISOString()
    }));

  return {
    id: incident.id,
    number: incident.number,
    title: incident.title,
    severity: incident.severity,
    state: incident.state,
    declaredAt:
      typeof incident.declaredAt === 'string'
        ? incident.declaredAt
        : incident.declaredAt.toISOString(),
    resolvedAt: incident.resolvedAt
      ? typeof incident.resolvedAt === 'string'
        ? incident.resolvedAt
        : incident.resolvedAt.toISOString()
      : null,
    updates: publishedUpdates
  };
}


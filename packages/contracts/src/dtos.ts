import {
  OrgRole,
  ServiceStatus,
  IncidentSeverity,
  IncidentState,
  TimelineEntryType,
  PublicUpdateState,
  MaintenanceState,
  SubscriptionState
} from './enums.js';
import { PublicServiceDto, PublicIncidentDto, PublicStatusPageDto } from './privacy.js';
import { MetricSummary } from './metrics.js';

export interface UserSummaryDto {
  id: string;
  email: string;
  displayName: string;
  role: OrgRole;
  organizationId: string;
}

export interface AuthSessionResponse {
  user: UserSummaryDto;
  csrfToken: string;
}

export interface ServiceDetailDto {
  id: string;
  organizationId: string;
  name: string;
  description?: string | null;
  ownerTeam: string;
  publicVisible: boolean;
  manualStatus: ServiceStatus;
  dependencies: {
    id: string;
    dependsOnId: string;
    dependsOnName: string;
  }[];
  activeIncidentsCount: number;
}

export interface CreateServiceDto {
  name: string;
  description?: string;
  ownerTeam: string;
  publicVisible?: boolean;
  manualStatus?: ServiceStatus;
  dependencyIds?: string[];
}

export interface IncidentSummaryDto {
  id: string;
  number: number;
  title: string;
  severity: IncidentSeverity;
  state: IncidentState;
  declaredAt: string;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
  commander: {
    id: string;
    displayName: string;
  };
  services: {
    id: string;
    name: string;
    impactLevel: string;
  }[];
  version: number;
}

export interface IncidentDetailDto extends IncidentSummaryDto {
  timeline: {
    id: string;
    type: TimelineEntryType;
    body: string;
    authorName: string;
    occurredAt: string;
  }[];
  publicUpdates: {
    id: string;
    body: string;
    state: PublicUpdateState;
    authorName: string;
    publishedAt?: string | null;
  }[];
  postmortem?: {
    id: string;
    summary: string;
    contributingFactors: string;
    publishedInternallyAt?: string | null;
    actionItems: {
      id: string;
      description: string;
      ownerName: string;
      state: string;
      dueAt?: string | null;
    }[];
  } | null;
}

export interface DeclareIncidentDto {
  title: string;
  severity: IncidentSeverity;
  serviceIds: string[];
  commanderId?: string;
  initialNote?: string;
}

export interface TransitionIncidentDto {
  toState: IncidentState;
  expectedVersion: number;
  note?: string;
}

export interface AddTimelineEntryDto {
  body: string;
  type?: TimelineEntryType;
}

export interface CreatePublicUpdateDto {
  body: string;
  publishImmediately?: boolean;
}

export interface CreateMaintenanceWindowDto {
  title: string;
  publicDescription?: string;
  serviceIds: string[];
  startsAt: string;
  endsAt: string;
}

export interface MaintenanceWindowDto {
  id: string;
  title: string;
  publicDescription?: string | null;
  state: MaintenanceState;
  startsAt: string;
  endsAt: string;
  affectedServices: {
    id: string;
    name: string;
  }[];
}

export interface SubscribeStatusDto {
  email: string;
}

export interface ResponseMetricsReportDto {
  mtta: MetricSummary;
  mttr: MetricSummary;
  generatedAt: string;
}


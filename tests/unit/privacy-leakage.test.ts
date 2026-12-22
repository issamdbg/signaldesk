import { describe, it, expect } from 'vitest';
import {
  toPublicServiceDto,
  toPublicIncidentDto,
  ServiceStatus,
  IncidentSeverity,
  IncidentState,
  PublicUpdateState,
  ServiceRaw,
  IncidentRaw,
  PublicUpdateRaw
} from '../../packages/contracts/src/index.js';

describe('Public Status Zero-Leakage Privacy Projection Unit Tests', () => {
  it('toPublicServiceDto conceals internal private services completely', () => {
    const publicGateway: ServiceRaw = {
      id: 'svc-public-1',
      organizationId: 'org-1',
      name: 'API Gateway & Ingress',
      description: 'Edge reverse proxy',
      ownerTeam: 'Traffic Team',
      publicVisible: true,
      manualStatus: ServiceStatus.OPERATIONAL
    };

    const privateDatabase: ServiceRaw = {
      id: 'svc-private-2',
      organizationId: 'org-1',
      name: 'Primary PostgreSQL Database',
      description: 'Internal transactional cluster',
      ownerTeam: 'Data Infrastructure',
      publicVisible: false, // Internal backend!
      manualStatus: ServiceStatus.OPERATIONAL
    };

    const publicDto = toPublicServiceDto(publicGateway);
    expect(publicDto).not.toBeNull();
    expect(publicDto?.name).toBe('API Gateway & Ingress');

    const privateDto = toPublicServiceDto(privateDatabase);
    expect(privateDto).toBeNull(); // Strictly concealed!
  });

  it('toPublicIncidentDto redacts internal timelines, diagnosis notes, responders, and host ips', () => {
    const rawIncident: IncidentRaw = {
      id: 'inc-99',
      number: 99,
      title: 'Elevated 504 Gateway Timeouts',
      severity: IncidentSeverity.SEV2_MAJOR,
      state: IncidentState.INVESTIGATING,
      declaredAt: new Date('2025-01-10T12:00:00Z'),
      resolvedAt: null,
      timelineEntries: [
        {
          id: 'te-1',
          body: 'SECRET NOTE: Host IP 10.0.1.4 crashed. Envoy process dumped core in /var/log/envoy. S3 credentials rotated.',
          type: 'INVESTIGATION_NOTE'
        }
      ],
      responders: [
        { id: 'resp-1', userId: 'user-dave', role: 'Lead Responder' }
      ],
      postmortem: {
        id: 'pm-1',
        summary: 'Sensitive internal root cause'
      }
    };

    const publicUpdates: PublicUpdateRaw[] = [
      {
        id: 'pu-1',
        incidentId: 'inc-99',
        body: 'We are investigating reports of elevated latency and intermittent errors affecting API ingress.',
        state: PublicUpdateState.PUBLISHED,
        publishedAt: new Date('2025-01-10T12:15:00Z')
      },
      {
        id: 'pu-2',
        incidentId: 'inc-99',
        body: 'Unpublished internal draft',
        state: PublicUpdateState.DRAFT,
        publishedAt: null
      }
    ];

    const publicDto = toPublicIncidentDto(rawIncident, publicUpdates);

    // Verify allowed fields
    expect(publicDto.id).toBe('inc-99');
    expect(publicDto.title).toBe('Elevated 504 Gateway Timeouts');
    expect(publicDto.state).toBe(IncidentState.INVESTIGATING);
    expect(publicDto.updates).toHaveLength(1);
    expect(publicDto.updates[0].body).toBe(
      'We are investigating reports of elevated latency and intermittent errors affecting API ingress.'
    );

    // Verify strict redaction of internal data
    expect((publicDto as any).timelineEntries).toBeUndefined();
    expect((publicDto as any).responders).toBeUndefined();
    expect((publicDto as any).postmortem).toBeUndefined();

    // Verify unpublished drafts are not included in public updates
    expect(publicDto.updates.some((u) => u.body.includes('Unpublished internal draft'))).toBe(false);
  });
});


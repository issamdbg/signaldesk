import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  DeclareIncidentDto,
  TransitionIncidentDto,
  AddTimelineEntryDto,
  CreatePublicUpdateDto,
  IncidentSummaryDto,
  IncidentDetailDto,
  IncidentState,
  IncidentSeverity,
  TimelineEntryType,
  PublicUpdateState,
  assertValidTransition,
  assertExpectedVersion,
  applyFirstAcknowledgment
} from '@signaldesk/contracts';

@Injectable()
export class IncidentsService {
  constructor(private prisma: PrismaService) {}

  async getIncidents(organizationId: string, stateFilter?: string): Promise<IncidentSummaryDto[]> {
    const whereClause: any = { organizationId };
    if (stateFilter === 'active') {
      whereClause.state = { not: IncidentState.RESOLVED };
    } else if (stateFilter === 'resolved') {
      whereClause.state = IncidentState.RESOLVED;
    }

    const incidents = await this.prisma.incident.findMany({
      where: whereClause,
      include: {
        commander: true,
        services: { include: { service: true } }
      },
      orderBy: { declaredAt: 'desc' }
    });

    return incidents.map((inc) => ({
      id: inc.id,
      number: inc.number,
      title: inc.title,
      severity: inc.severity as IncidentSeverity,
      state: inc.state as IncidentState,
      declaredAt: inc.declaredAt.toISOString(),
      acknowledgedAt: inc.acknowledgedAt?.toISOString() || null,
      resolvedAt: inc.resolvedAt?.toISOString() || null,
      commander: {
        id: inc.commander.id,
        displayName: inc.commander.displayName
      },
      services: inc.services.map((s) => ({
        id: s.service.id,
        name: s.service.name,
        impactLevel: s.impactLevel
      })),
      version: inc.version
    }));
  }

  async getIncident(incidentId: string, organizationId: string): Promise<IncidentDetailDto> {
    const inc = await this.prisma.incident.findUnique({
      where: { id: incidentId },
      include: {
        commander: true,
        services: { include: { service: true } },
        timelineEntries: {
          include: { author: true },
          orderBy: { occurredAt: 'desc' }
        },
        publicUpdates: {
          include: { author: true },
          orderBy: { createdAt: 'desc' }
        },
        postmortem: {
          include: { actionItems: true }
        }
      }
    });

    if (!inc || inc.organizationId !== organizationId) {
      throw new NotFoundException('Incident not found in this organization');
    }

    return {
      id: inc.id,
      number: inc.number,
      title: inc.title,
      severity: inc.severity as IncidentSeverity,
      state: inc.state as IncidentState,
      declaredAt: inc.declaredAt.toISOString(),
      acknowledgedAt: inc.acknowledgedAt?.toISOString() || null,
      resolvedAt: inc.resolvedAt?.toISOString() || null,
      commander: {
        id: inc.commander.id,
        displayName: inc.commander.displayName
      },
      services: inc.services.map((s) => ({
        id: s.service.id,
        name: s.service.name,
        impactLevel: s.impactLevel
      })),
      version: inc.version,
      timeline: inc.timelineEntries.map((t) => ({
        id: t.id,
        type: t.type as TimelineEntryType,
        body: t.body,
        authorName: t.author.displayName,
        occurredAt: t.occurredAt.toISOString()
      })),
      publicUpdates: inc.publicUpdates.map((u) => ({
        id: u.id,
        body: u.body,
        state: u.state as PublicUpdateState,
        authorName: u.author.displayName,
        publishedAt: u.publishedAt?.toISOString() || null
      })),
      postmortem: inc.postmortem
        ? {
            id: inc.postmortem.id,
            summary: inc.postmortem.summary,
            contributingFactors: inc.postmortem.contributingFactors,
            publishedInternallyAt: inc.postmortem.publishedInternallyAt?.toISOString() || null,
            actionItems: inc.postmortem.actionItems.map((a) => ({
              id: a.id,
              description: a.description,
              ownerName: a.ownerName,
              state: a.state,
              dueAt: a.dueAt?.toISOString() || null
            }))
          }
        : null
    };
  }

  async declareIncident(organizationId: string, authorId: string, dto: DeclareIncidentDto) {
    if (!dto.title || !dto.severity || !dto.serviceIds || dto.serviceIds.length === 0) {
      throw new BadRequestException('Incident title, severity, and at least one affected service are required');
    }

    return this.prisma.$transaction(async (tx) => {
      // Allocate next sequential incident number scoped to organization
      const count = await tx.incident.count({ where: { organizationId } });
      const nextNumber = count + 1;

      const incident = await tx.incident.create({
        data: {
          organizationId,
          number: nextNumber,
          title: dto.title,
          severity: dto.severity,
          state: IncidentState.INVESTIGATING,
          declaredAt: new Date(),
          commanderId: dto.commanderId || authorId,
          version: 1
        }
      });

      // Link affected services
      for (const serviceId of dto.serviceIds) {
        await tx.incidentService.create({
          data: {
            organizationId,
            incidentId: incident.id,
            serviceId,
            impactLevel: dto.severity === IncidentSeverity.SEV1_CRITICAL ? 'CRITICAL' : 'MAJOR'
          }
        });

        // Set service manual status to degraded/outage
        await tx.service.update({
          where: { id: serviceId },
          data: {
            manualStatus:
              dto.severity === IncidentSeverity.SEV1_CRITICAL
                ? 'MAJOR_OUTAGE'
                : 'DEGRADED_PERFORMANCE'
          }
        });
      }

      // Record initial status timeline entry
      await tx.timelineEntry.create({
        data: {
          organizationId,
          incidentId: incident.id,
          type: TimelineEntryType.STATUS_CHANGE,
          body: `Incident declared as ${dto.severity}. State set to INVESTIGATING.`,
          authorId
        }
      });

      if (dto.initialNote) {
        await tx.timelineEntry.create({
          data: {
            organizationId,
            incidentId: incident.id,
            type: TimelineEntryType.INVESTIGATION_NOTE,
            body: dto.initialNote,
            authorId
          }
        });
      }

      return incident;
    });
  }

  async acknowledgeIncident(incidentId: string, organizationId: string, userId: string) {
    const inc = await this.prisma.incident.findUnique({
      where: { id: incidentId }
    });

    if (!inc || inc.organizationId !== organizationId) {
      throw new NotFoundException('Incident not found');
    }

    // Invariant: First acknowledgment timestamp stability across retries
    if (inc.acknowledgedAt) {
      return inc; // Idempotent: initial timestamp preserved!
    }

    const firstAckTime = applyFirstAcknowledgment(inc.acknowledgedAt);

    const updated = await this.prisma.$transaction(async (tx) => {
      const acknowledged = await tx.incident.update({
        where: { id: incidentId },
        data: { acknowledgedAt: firstAckTime }
      });

      await tx.timelineEntry.create({
        data: {
          organizationId,
          incidentId,
          type: TimelineEntryType.STATUS_CHANGE,
          body: `Incident acknowledged by responder.`,
          authorId: userId,
          occurredAt: firstAckTime
        }
      });

      return acknowledged;
    });

    return updated;
  }

  async transitionState(
    incidentId: string,
    organizationId: string,
    userId: string,
    dto: TransitionIncidentDto
  ) {
    const inc = await this.prisma.incident.findUnique({
      where: { id: incidentId },
      include: { services: true }
    });

    if (!inc || inc.organizationId !== organizationId) {
      throw new NotFoundException('Incident not found');
    }

    // OCC Check
    assertExpectedVersion(inc.version, dto.expectedVersion);

    // State machine check
    assertValidTransition(inc.state as IncidentState, dto.toState);

    const isResolved = dto.toState === IncidentState.RESOLVED;

    const updated = await this.prisma.$transaction(async (tx) => {
      const nextIncident = await tx.incident.update({
        where: { id: incidentId },
        data: {
          state: dto.toState,
          version: inc.version + 1,
          resolvedAt: isResolved ? new Date() : inc.resolvedAt
        }
      });

      await tx.timelineEntry.create({
        data: {
          organizationId,
          incidentId,
          type: TimelineEntryType.STATUS_CHANGE,
          body: `Incident state changed from ${inc.state} to ${dto.toState}. ${dto.note || ''}`,
          authorId: userId
        }
      });

      // If resolved, restore affected services to OPERATIONAL
      if (isResolved) {
        for (const s of inc.services) {
          await tx.service.update({
            where: { id: s.serviceId },
            data: { manualStatus: 'OPERATIONAL' }
          });
        }
      }

      return nextIncident;
    });

    return updated;
  }

  async addTimelineEntry(
    incidentId: string,
    organizationId: string,
    userId: string,
    dto: AddTimelineEntryDto
  ) {
    const inc = await this.prisma.incident.findUnique({
      where: { id: incidentId }
    });

    if (!inc || inc.organizationId !== organizationId) {
      throw new NotFoundException('Incident not found');
    }

    return this.prisma.timelineEntry.create({
      data: {
        organizationId,
        incidentId,
        type: dto.type ?? TimelineEntryType.INVESTIGATION_NOTE,
        body: dto.body,
        authorId: userId
      }
    });
  }

  async createPublicUpdate(
    incidentId: string,
    organizationId: string,
    userId: string,
    dto: CreatePublicUpdateDto
  ) {
    const inc = await this.prisma.incident.findUnique({
      where: { id: incidentId }
    });

    if (!inc || inc.organizationId !== organizationId) {
      throw new NotFoundException('Incident not found');
    }

    const isPublished = Boolean(dto.publishImmediately);

    const update = await this.prisma.publicUpdate.create({
      data: {
        organizationId,
        incidentId,
        body: dto.body,
        state: isPublished ? PublicUpdateState.PUBLISHED : PublicUpdateState.DRAFT,
        publishedAt: isPublished ? new Date() : null,
        authorId: userId
      }
    });

    if (isPublished) {
      await this.prisma.outboxEvent.create({
        data: {
          aggregateType: 'PublicUpdate',
          aggregateId: update.id,
          eventType: 'PUBLIC_UPDATE_PUBLISHED',
          payload: JSON.stringify({
            organizationId,
            incidentId,
            publicUpdateId: update.id,
            body: update.body
          })
        }
      });
    }

    return update;
  }

  async publishPublicUpdate(updateId: string, organizationId: string, userId: string) {
    const update = await this.prisma.publicUpdate.findUnique({
      where: { id: updateId }
    });

    if (!update || update.organizationId !== organizationId) {
      throw new NotFoundException('Public update not found');
    }

    if (update.state === PublicUpdateState.PUBLISHED) {
      return update; // Idempotent publish
    }

    const published = await this.prisma.publicUpdate.update({
      where: { id: updateId },
      data: {
        state: PublicUpdateState.PUBLISHED,
        publishedAt: new Date()
      }
    });

    await this.prisma.outboxEvent.create({
      data: {
        aggregateType: 'PublicUpdate',
        aggregateId: update.id,
        eventType: 'PUBLIC_UPDATE_PUBLISHED',
        payload: JSON.stringify({
          organizationId,
          incidentId: update.incidentId,
          publicUpdateId: update.id,
          body: update.body
        })
      }
    });

    return published;
  }
}


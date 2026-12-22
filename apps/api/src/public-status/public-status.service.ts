import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  toPublicServiceDto,
  toPublicIncidentDto,
  PublicStatusPageDto,
  ServiceStatus,
  IncidentState,
  SubscriptionState,
  PublicUpdateState
} from '@signaldesk/contracts';
import * as crypto from 'crypto';

@Injectable()
export class PublicStatusService {
  constructor(private prisma: PrismaService) {}

  async getPublicStatusPage(orgSlug: string): Promise<PublicStatusPageDto> {
    const org = await this.prisma.organization.findUnique({
      where: { slug: orgSlug },
      include: {
        services: {
          where: { publicVisible: true },
          orderBy: { name: 'asc' }
        },
        incidents: {
          include: {
            publicUpdates: {
              where: { state: PublicUpdateState.PUBLISHED }
            }
          },
          orderBy: { declaredAt: 'desc' }
        }
      }
    });

    if (!org) {
      throw new NotFoundException(`Organization status page '${orgSlug}' not found`);
    }

    const publicServices = org.services
      .map((s) => toPublicServiceDto(s as any))
      .filter((s): s is NonNullable<typeof s> => s !== null);

    // Compute overall status
    let overallStatus: ServiceStatus = ServiceStatus.OPERATIONAL;
    if (publicServices.some((s) => s.status === ServiceStatus.MAJOR_OUTAGE)) {
      overallStatus = ServiceStatus.MAJOR_OUTAGE;
    } else if (publicServices.some((s) => s.status === ServiceStatus.PARTIAL_OUTAGE)) {
      overallStatus = ServiceStatus.PARTIAL_OUTAGE;
    } else if (publicServices.some((s) => s.status === ServiceStatus.DEGRADED_PERFORMANCE)) {
      overallStatus = ServiceStatus.DEGRADED_PERFORMANCE;
    } else if (publicServices.some((s) => s.status === ServiceStatus.UNDER_MAINTENANCE)) {
      overallStatus = ServiceStatus.UNDER_MAINTENANCE;
    }

    const activeIncidents = org.incidents
      .filter((i) => i.state !== IncidentState.RESOLVED)
      .map((i) => toPublicIncidentDto(i as any, i.publicUpdates as any));

    const recentResolvedIncidents = org.incidents
      .filter((i) => i.state === IncidentState.RESOLVED)
      .slice(0, 5)
      .map((i) => toPublicIncidentDto(i as any, i.publicUpdates as any));

    return {
      organizationName: org.name,
      organizationSlug: org.slug,
      overallStatus,
      services: publicServices,
      activeIncidents,
      recentResolvedIncidents
    };
  }

  async subscribe(orgSlug: string, email: string) {
    if (!email || !email.includes('@')) {
      throw new BadRequestException('A valid email address is required');
    }

    const org = await this.prisma.organization.findUnique({
      where: { slug: orgSlug }
    });

    if (!org) throw new NotFoundException('Organization not found');

    const emailNormalized = email.toLowerCase().trim();
    const tokenHash = crypto.createHash('sha256').update(emailNormalized + Date.now()).digest('hex');

    // Upsert subscription
    await this.prisma.statusSubscription.upsert({
      where: {
        organizationId_emailNormalized: {
          organizationId: org.id,
          emailNormalized
        }
      },
      create: {
        organizationId: org.id,
        emailNormalized,
        tokenHash,
        state: SubscriptionState.ACTIVE,
        verifiedAt: new Date()
      },
      update: {
        state: SubscriptionState.ACTIVE,
        verifiedAt: new Date(),
        unsubscribedAt: null
      }
    });

    // Uniform response to prevent address enumeration
    return {
      success: true,
      message: 'If the address is valid, you will receive notifications on service updates.'
    };
  }
}


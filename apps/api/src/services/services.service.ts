import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateServiceDto,
  ServiceDetailDto,
  ServiceStatus
} from '@signaldesk/contracts';

@Injectable()
export class ServicesService {
  constructor(private prisma: PrismaService) {}

  async getServices(organizationId: string): Promise<ServiceDetailDto[]> {
    const services = await this.prisma.service.findMany({
      where: { organizationId },
      include: {
        dependencies: {
          include: { dependsOn: true }
        },
        incidentServices: {
          where: {
            incident: {
              state: { not: 'RESOLVED' }
            }
          }
        }
      },
      orderBy: { name: 'asc' }
    });

    return services.map((s) => ({
      id: s.id,
      organizationId: s.organizationId,
      name: s.name,
      description: s.description,
      ownerTeam: s.ownerTeam,
      publicVisible: s.publicVisible,
      manualStatus: s.manualStatus as ServiceStatus,
      dependencies: s.dependencies.map((d) => ({
        id: d.id,
        dependsOnId: d.dependsOnId,
        dependsOnName: d.dependsOn.name
      })),
      activeIncidentsCount: s.incidentServices.length
    }));
  }

  async createService(organizationId: string, dto: CreateServiceDto) {
    if (!dto.name || !dto.ownerTeam) {
      throw new BadRequestException('Service name and ownerTeam are required');
    }

    const service = await this.prisma.service.create({
      data: {
        organizationId,
        name: dto.name,
        description: dto.description,
        ownerTeam: dto.ownerTeam,
        publicVisible: dto.publicVisible ?? true,
        manualStatus: dto.manualStatus ?? ServiceStatus.OPERATIONAL
      }
    });

    if (dto.dependencyIds && dto.dependencyIds.length > 0) {
      for (const depId of dto.dependencyIds) {
        if (depId !== service.id) {
          await this.prisma.serviceDependency.create({
            data: {
              organizationId,
              serviceId: service.id,
              dependsOnId: depId
            }
          });
        }
      }
    }

    return service;
  }

  async updateServiceStatus(serviceId: string, organizationId: string, status: ServiceStatus) {
    const service = await this.prisma.service.findUnique({
      where: { id: serviceId }
    });

    if (!service || service.organizationId !== organizationId) {
      throw new NotFoundException('Service not found in this organization');
    }

    return this.prisma.service.update({
      where: { id: serviceId },
      data: { manualStatus: status }
    });
  }
}


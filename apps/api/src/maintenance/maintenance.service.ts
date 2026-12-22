import {
  Injectable,
  NotFoundException,
  BadRequestException
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateMaintenanceWindowDto,
  MaintenanceWindowDto,
  MaintenanceState
} from '@signaldesk/contracts';

@Injectable()
export class MaintenanceService {
  constructor(private prisma: PrismaService) {}

  async getMaintenanceWindows(organizationId: string): Promise<MaintenanceWindowDto[]> {
    const windows = await this.prisma.maintenanceWindow.findMany({
      where: { organizationId },
      include: {
        affectedServices: {
          include: { service: true }
        }
      },
      orderBy: { startsAt: 'asc' }
    });

    return windows.map((w) => ({
      id: w.id,
      title: w.title,
      publicDescription: w.publicDescription,
      state: w.state as MaintenanceState,
      startsAt: w.startsAt.toISOString(),
      endsAt: w.endsAt.toISOString(),
      affectedServices: w.affectedServices.map((a) => ({
        id: a.service.id,
        name: a.service.name
      }))
    }));
  }

  async createMaintenanceWindow(organizationId: string, dto: CreateMaintenanceWindowDto) {
    const start = new Date(dto.startsAt);
    const end = new Date(dto.endsAt);

    if (end <= start) {
      throw new BadRequestException('Maintenance endsAt must be strictly after startsAt');
    }

    return this.prisma.$transaction(async (tx) => {
      const window = await tx.maintenanceWindow.create({
        data: {
          organizationId,
          title: dto.title,
          publicDescription: dto.publicDescription,
          state: MaintenanceState.SCHEDULED,
          startsAt: start,
          endsAt: end
        }
      });

      if (dto.serviceIds && dto.serviceIds.length > 0) {
        for (const serviceId of dto.serviceIds) {
          await tx.maintenanceService.create({
            data: {
              maintenanceWindowId: window.id,
              serviceId
            }
          });
        }
      }

      return window;
    });
  }
}


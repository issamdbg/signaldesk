import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  calculateMTTA,
  calculateMTTR,
  ResponseMetricsReportDto
} from '@signaldesk/contracts';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async getResponseTimesReport(organizationId: string): Promise<ResponseMetricsReportDto> {
    const incidents = await this.prisma.incident.findMany({
      where: { organizationId },
      select: {
        declaredAt: true,
        acknowledgedAt: true,
        resolvedAt: true
      }
    });

    const mtta = calculateMTTA(incidents);
    const mttr = calculateMTTR(incidents);

    return {
      mtta,
      mttr,
      generatedAt: new Date().toISOString()
    };
  }
}


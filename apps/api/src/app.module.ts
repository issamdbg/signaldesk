import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ServicesModule } from './services/services.module';
import { IncidentsModule } from './incidents/incidents.module';
import { PublicStatusModule } from './public-status/public-status.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { ReportsModule } from './reports/reports.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    ServicesModule,
    IncidentsModule,
    PublicStatusModule,
    MaintenanceModule,
    ReportsModule,
    HealthModule
  ]
})
export class AppModule {}


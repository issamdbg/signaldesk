import {
  Controller,
  Get,
  Post,
  Body,
  Headers,
  UnauthorizedException
} from '@nestjs/common';
import { MaintenanceService } from './maintenance.service';
import { AuthService } from '../auth/auth.service';
import { CreateMaintenanceWindowDto } from '@signaldesk/contracts';

@Controller('maintenance')
export class MaintenanceController {
  constructor(
    private maintenanceService: MaintenanceService,
    private authService: AuthService
  ) {}

  @Get()
  async getWindows(@Headers('authorization') authHeader?: string) {
    const user = await this.requireUser(authHeader);
    return this.maintenanceService.getMaintenanceWindows(user.organizationId);
  }

  @Post()
  async createWindow(
    @Body() dto: CreateMaintenanceWindowDto,
    @Headers('authorization') authHeader?: string
  ) {
    const user = await this.requireUser(authHeader);
    return this.maintenanceService.createMaintenanceWindow(user.organizationId, dto);
  }

  private async requireUser(authHeader?: string) {
    if (!authHeader) throw new UnauthorizedException('Authentication required');
    const token = authHeader.replace('Bearer ', '');
    const user = await this.authService.validateSession(token);
    if (!user) throw new UnauthorizedException('Session invalid or expired');
    return user;
  }
}


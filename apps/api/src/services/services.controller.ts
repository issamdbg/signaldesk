import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Headers,
  UnauthorizedException
} from '@nestjs/common';
import { ServicesService } from './services.service';
import { AuthService } from '../auth/auth.service';
import { CreateServiceDto, ServiceStatus } from '@signaldesk/contracts';

@Controller('services')
export class ServicesController {
  constructor(
    private servicesService: ServicesService,
    private authService: AuthService
  ) {}

  @Get()
  async getServices(@Headers('authorization') authHeader?: string) {
    const user = await this.requireUser(authHeader);
    return this.servicesService.getServices(user.organizationId);
  }

  @Post()
  async createService(
    @Body() dto: CreateServiceDto,
    @Headers('authorization') authHeader?: string
  ) {
    const user = await this.requireUser(authHeader);
    return this.servicesService.createService(user.organizationId, dto);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: ServiceStatus },
    @Headers('authorization') authHeader?: string
  ) {
    const user = await this.requireUser(authHeader);
    return this.servicesService.updateServiceStatus(id, user.organizationId, body.status);
  }

  private async requireUser(authHeader?: string) {
    if (!authHeader) throw new UnauthorizedException('Authentication required');
    const token = authHeader.replace('Bearer ', '');
    const user = await this.authService.validateSession(token);
    if (!user) throw new UnauthorizedException('Session invalid or expired');
    return user;
  }
}


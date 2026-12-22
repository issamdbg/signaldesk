import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  Headers,
  UnauthorizedException
} from '@nestjs/common';
import { IncidentsService } from './incidents.service';
import { AuthService } from '../auth/auth.service';
import {
  DeclareIncidentDto,
  TransitionIncidentDto,
  AddTimelineEntryDto,
  CreatePublicUpdateDto
} from '@signaldesk/contracts';

@Controller('incidents')
export class IncidentsController {
  constructor(
    private incidentsService: IncidentsService,
    private authService: AuthService
  ) {}

  @Get()
  async getIncidents(
    @Query('state') stateFilter?: string,
    @Headers('authorization') authHeader?: string
  ) {
    const user = await this.requireUser(authHeader);
    return this.incidentsService.getIncidents(user.organizationId, stateFilter);
  }

  @Get(':id')
  async getIncident(
    @Param('id') id: string,
    @Headers('authorization') authHeader?: string
  ) {
    const user = await this.requireUser(authHeader);
    return this.incidentsService.getIncident(id, user.organizationId);
  }

  @Post()
  async declareIncident(
    @Body() dto: DeclareIncidentDto,
    @Headers('authorization') authHeader?: string
  ) {
    const user = await this.requireUser(authHeader);
    return this.incidentsService.declareIncident(user.organizationId, user.id, dto);
  }

  @Post(':id/acknowledge')
  async acknowledgeIncident(
    @Param('id') id: string,
    @Headers('authorization') authHeader?: string
  ) {
    const user = await this.requireUser(authHeader);
    return this.incidentsService.acknowledgeIncident(id, user.organizationId, user.id);
  }

  @Post(':id/transitions')
  async transitionState(
    @Param('id') id: string,
    @Body() dto: TransitionIncidentDto,
    @Headers('authorization') authHeader?: string
  ) {
    const user = await this.requireUser(authHeader);
    return this.incidentsService.transitionState(id, user.organizationId, user.id, dto);
  }

  @Post(':id/timeline')
  async addTimelineEntry(
    @Param('id') id: string,
    @Body() dto: AddTimelineEntryDto,
    @Headers('authorization') authHeader?: string
  ) {
    const user = await this.requireUser(authHeader);
    return this.incidentsService.addTimelineEntry(id, user.organizationId, user.id, dto);
  }

  @Post(':id/public-updates')
  async createPublicUpdate(
    @Param('id') id: string,
    @Body() dto: CreatePublicUpdateDto,
    @Headers('authorization') authHeader?: string
  ) {
    const user = await this.requireUser(authHeader);
    return this.incidentsService.createPublicUpdate(id, user.organizationId, user.id, dto);
  }

  @Post('public-updates/:id/publish')
  async publishPublicUpdate(
    @Param('id') id: string,
    @Headers('authorization') authHeader?: string
  ) {
    const user = await this.requireUser(authHeader);
    return this.incidentsService.publishPublicUpdate(id, user.organizationId, user.id);
  }

  private async requireUser(authHeader?: string) {
    if (!authHeader) throw new UnauthorizedException('Authentication required');
    const token = authHeader.replace('Bearer ', '');
    const user = await this.authService.validateSession(token);
    if (!user) throw new UnauthorizedException('Session invalid or expired');
    return user;
  }
}


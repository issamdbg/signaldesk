import { Controller, Get, Headers, UnauthorizedException } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { AuthService } from '../auth/auth.service';

@Controller('reports')
export class ReportsController {
  constructor(
    private reportsService: ReportsService,
    private authService: AuthService
  ) {}

  @Get('response-times')
  async getResponseTimes(@Headers('authorization') authHeader?: string) {
    const user = await this.requireUser(authHeader);
    return this.reportsService.getResponseTimesReport(user.organizationId);
  }

  private async requireUser(authHeader?: string) {
    if (!authHeader) throw new UnauthorizedException('Authentication required');
    const token = authHeader.replace('Bearer ', '');
    const user = await this.authService.validateSession(token);
    if (!user) throw new UnauthorizedException('Session invalid or expired');
    return user;
  }
}


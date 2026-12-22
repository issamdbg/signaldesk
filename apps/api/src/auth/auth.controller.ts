import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  UnauthorizedException
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { OrgRole } from '@signaldesk/contracts';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: { email?: string; password?: string; role?: OrgRole }) {
    if (body.role) {
      const user = await this.authService.getDemoUserByRole(body.role);
      if (!user) throw new UnauthorizedException(`No demo user found for role ${body.role}`);
      return this.authService.login(user.email, 'SignaldeskPass123!');
    }

    if (!body.email || !body.password) {
      throw new UnauthorizedException('Email and password required');
    }

    return this.authService.login(body.email, body.password);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Headers('authorization') authHeader?: string) {
    const token = authHeader?.replace('Bearer ', '');
    if (token) {
      await this.authService.logout(token);
    }
  }

  @Get('session')
  async getSession(@Headers('authorization') authHeader?: string) {
    const token = authHeader?.replace('Bearer ', '');
    if (!token) throw new UnauthorizedException('No session token provided');

    const user = await this.authService.validateSession(token);
    if (!user) throw new UnauthorizedException('Session expired or invalid');

    return {
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        organizationId: user.organizationId,
        organizationSlug: user.organization.slug,
        organizationName: user.organization.name
      },
      csrfToken: this.authService.generateCsrfToken()
    };
  }

  @Get('csrf')
  getCsrf() {
    return { csrfToken: this.authService.generateCsrfToken() };
  }
}


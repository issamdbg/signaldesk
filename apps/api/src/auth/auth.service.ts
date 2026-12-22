import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrgRole } from '@signaldesk/contracts';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) {}

  private hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password + '_signaldesk_salt').digest('hex');
  }

  generateCsrfToken(): string {
    return crypto.randomBytes(24).toString('hex');
  }

  async login(email: string, pass: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { organization: true }
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const hashedInput = this.hashPassword(pass);
    if (user.passwordHash !== hashedInput) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.session.create({
      data: {
        token,
        userId: user.id,
        expiresAt
      }
    });

    return {
      token,
      csrfToken: this.generateCsrfToken(),
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        organizationId: user.organizationId,
        organizationSlug: user.organization.slug,
        organizationName: user.organization.name
      }
    };
  }

  async validateSession(token: string) {
    if (!token) return null;

    const session = await this.prisma.session.findUnique({
      where: { token },
      include: { user: { include: { organization: true } } }
    });

    if (!session || session.expiresAt < new Date()) {
      return null;
    }

    return session.user;
  }

  async logout(token: string) {
    if (!token) return;
    try {
      await this.prisma.session.delete({ where: { token } });
    } catch {}
  }

  async getDemoUserByRole(role: OrgRole) {
    return this.prisma.user.findFirst({
      where: { role },
      include: { organization: true }
    });
  }
}


import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { PublicStatusService } from './public-status.service';
import { SubscribeStatusDto } from '@signaldesk/contracts';

@Controller('public/status')
export class PublicStatusController {
  constructor(private publicStatusService: PublicStatusService) {}

  @Get(':slug')
  async getStatus(@Param('slug') slug: string) {
    return this.publicStatusService.getPublicStatusPage(slug);
  }

  @Post(':slug/subscriptions')
  async subscribe(@Param('slug') slug: string, @Body() body: SubscribeStatusDto) {
    return this.publicStatusService.subscribe(slug, body.email);
  }
}


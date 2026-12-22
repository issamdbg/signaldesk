import { Module } from '@nestjs/common';
import { PublicStatusService } from './public-status.service';
import { PublicStatusController } from './public-status.controller';

@Module({
  providers: [PublicStatusService],
  controllers: [PublicStatusController],
  exports: [PublicStatusService]
})
export class PublicStatusModule {}


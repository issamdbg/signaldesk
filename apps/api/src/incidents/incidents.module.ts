import { Module } from '@nestjs/common';
import { IncidentsService } from './incidents.service';
import { IncidentsController } from './incidents.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  providers: [IncidentsService],
  controllers: [IncidentsController],
  exports: [IncidentsService]
})
export class IncidentsModule {}


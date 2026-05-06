import { Module } from '@nestjs/common';
import { VersionTaskController } from './version-task.controller';
import { VersionTaskService } from './version-task.service';
import { PrismaModule } from '../prisma/prisma.module';
import { DispatcherModule } from '../dispatcher/dispatcher.module';

@Module({
  imports: [PrismaModule, DispatcherModule],
  controllers: [VersionTaskController],
  providers: [VersionTaskService],
  exports: [VersionTaskService],
})
export class VersionTaskModule {}

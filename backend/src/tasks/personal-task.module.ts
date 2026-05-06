import { Module } from '@nestjs/common';
import { PersonalTaskController } from './personal-task.controller';
import { PersonalTaskService } from './personal-task.service';
import { LogReaderService } from './log-reader.service';
import { PrismaModule } from '../prisma/prisma.module';
import { DispatcherModule } from '../dispatcher/dispatcher.module';

@Module({
  imports: [PrismaModule, DispatcherModule],
  controllers: [PersonalTaskController],
  providers: [PersonalTaskService, LogReaderService],
  exports: [PersonalTaskService, LogReaderService],
})
export class PersonalTaskModule {}

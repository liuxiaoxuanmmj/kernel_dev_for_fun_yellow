import { Module } from '@nestjs/common';
import { DispatcherController } from './dispatcher.controller';
import { TestcasePrefixController } from './testcase-prefix.controller';
import { DispatcherService } from './dispatcher.service';
import { TestcaseService } from './testcase.service';
import { TaskService } from './task.service';
import { ForwarderService } from './forwarder.service';
import { DeviceService } from './device.service';
import { CallbackService } from './callback.service';
import { DeviceStatusService } from './device-status.service';
import { TaskStatusService } from './task-status.service';
import { CustomTaskSenderService } from './custom-task-sender.service';
import { CidaService } from './cida.service';
import { StatisticsService } from './statistics.service';
import { PrismaModule } from '../prisma/prisma.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [PrismaModule, RedisModule],
  controllers: [DispatcherController, TestcasePrefixController],
  providers: [
    DispatcherService,
    TestcaseService,
    TaskService,
    ForwarderService,
    DeviceService,
    CallbackService,
    DeviceStatusService,
    TaskStatusService,
    CustomTaskSenderService,
    CidaService,
    StatisticsService,
  ],
  exports: [
    TestcaseService,
    TaskService,
    ForwarderService,
    DeviceService,
    CallbackService,
    DeviceStatusService,
    TaskStatusService,
    CustomTaskSenderService,
    CidaService,
    StatisticsService,
  ],
})
export class DispatcherModule {}

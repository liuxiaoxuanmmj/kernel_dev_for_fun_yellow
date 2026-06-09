import { Module } from '@nestjs/common';
import { DispatcherController } from './dispatcher.controller';
import { TestcasePrefixController } from './testcase-prefix.controller';
import { DispatcherService } from './dispatcher.service';
import { TestcaseService } from './testcase.service';
import { TaskService } from './task.service';
import { DeviceService } from './device.service';
import { CallbackService } from './callback.service';
import { DeviceStatusService } from './device-status.service';
import { TaskStatusService } from './task-status.service';
import { CustomTaskSenderService } from './custom-task-sender.service';
import { CidaService } from './cida.service';
import { StatisticsService } from './statistics.service';
import { DevicePoolService } from './device-pool.service';
import { ExternalServiceClient } from './external-service.client';
import { DeviceSyncService } from './device-sync.service';
import { DataSyncService } from './data-sync.service';
import { DevicesService } from '../devices/devices.service';
import { DevicesModule } from '../devices/devices.module';
import { LogReaderService } from '../tasks/log-reader.service';
import { PrismaModule } from '../prisma/prisma.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [PrismaModule, RedisModule, DevicesModule],
  controllers: [DispatcherController, TestcasePrefixController],
  providers: [
    DispatcherService,
    TestcaseService,
    TaskService,
    DeviceService,
    CallbackService,
    DeviceStatusService,
    TaskStatusService,
    CustomTaskSenderService,
    CidaService,
    StatisticsService,
    DevicePoolService,
    ExternalServiceClient,
    DeviceSyncService,
    DataSyncService,
    LogReaderService,
  ],
  exports: [
    TestcaseService,
    TaskService,
    DeviceService,
    CallbackService,
    DeviceStatusService,
    TaskStatusService,
    CustomTaskSenderService,
    CidaService,
    StatisticsService,
    DevicePoolService,
    ExternalServiceClient,
    DeviceSyncService,
    DataSyncService,
  ],
})
export class DispatcherModule {}

import { Module } from '@nestjs/common';
import { RobotController } from './robot.controller.js';
import { RobotService } from './robot.service.js';
import { DispatcherModule } from '../dispatcher/dispatcher.module.js';

@Module({
  imports: [DispatcherModule],
  controllers: [RobotController],
  providers: [RobotService],
  exports: [RobotService],
})
export class RobotModule {}

import { Module } from '@nestjs/common';
import { DTSController } from './dts.controller.js';
import { DTSService } from './dts.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [DTSController],
  providers: [DTSService],
  exports: [DTSService],
})
export class DTSModule {}

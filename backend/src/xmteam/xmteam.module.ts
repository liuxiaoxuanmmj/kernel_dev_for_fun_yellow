import { Module } from '@nestjs/common';
import { XmTeamService } from './xmteam.service.js';
import { XmTeamController } from './xmteam.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [XmTeamController],
  providers: [XmTeamService],
  exports: [XmTeamService],
})
export class XmTeamModule {}

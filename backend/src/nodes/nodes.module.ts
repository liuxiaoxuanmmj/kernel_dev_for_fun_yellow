import { Module } from '@nestjs/common';
import { NodesController } from './nodes.controller.js';
import { NodesService } from './nodes.service.js';
import { SshService } from './ssh.service.js';
import { WsshGateway } from './wssh.gateway.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [NodesController],
  providers: [NodesService, SshService, WsshGateway],
  exports: [NodesService, SshService],
})
export class NodesModule {}

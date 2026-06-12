import { Module } from '@nestjs/common';
import { SecurityController } from './security.controller.js';
import { SecurityService } from './security.service.js';
import { NodesModule } from '../nodes/nodes.module.js';

@Module({
  imports: [NodesModule],
  controllers: [SecurityController],
  providers: [SecurityService],
})
export class SecurityModule {}
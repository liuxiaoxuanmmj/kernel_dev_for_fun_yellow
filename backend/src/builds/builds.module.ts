import { Module } from '@nestjs/common';
import { BuildsController } from './builds.controller.js';
import { BuildsService } from './builds.service.js';
import { JenkinsModule } from '../jenkins/jenkins.module.js';
import { ExportVersionModule } from '../export-version/export-version.module.js';

@Module({
  imports: [JenkinsModule, ExportVersionModule],
  controllers: [BuildsController],
  providers: [BuildsService],
  exports: [BuildsService],
})
export class BuildsModule {}

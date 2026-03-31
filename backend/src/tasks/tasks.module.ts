import { Module } from '@nestjs/common';
import { PersonalTaskModule } from './personal-task.module';
import { VersionTaskModule } from './version-task.module';

@Module({
  imports: [PersonalTaskModule, VersionTaskModule],
  exports: [PersonalTaskModule, VersionTaskModule],
})
export class TasksModule {}

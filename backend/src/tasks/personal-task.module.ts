import { Module } from '@nestjs/common';
import { PersonalTaskController } from './personal-task.controller';
import { PersonalTaskService } from './personal-task.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [PersonalTaskController],
  providers: [PersonalTaskService],
  exports: [PersonalTaskService],
})
export class PersonalTaskModule {}

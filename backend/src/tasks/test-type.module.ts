import { Module } from '@nestjs/common';
import { TestTypeController } from './test-type.controller';
import { TestTypeService } from './test-type.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [TestTypeController],
  providers: [TestTypeService],
  exports: [TestTypeService],
})
export class TestTypeModule {}

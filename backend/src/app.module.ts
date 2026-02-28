import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RedisModule } from './redis/redis.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { BranchesModule } from './branches/branches.module.js';
import { MRModule } from './mr/mr.module.js';
import { MRTypeModule } from './mr-type/mr-type.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { ApprovalsModule } from './approvals/approvals.module.js';
import { BuildsModule } from './builds/builds.module.js';
import { TestsModule } from './tests/tests.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    RedisModule,
    AuthModule,
    UsersModule,
    ProjectsModule,
    BranchesModule,
    MRModule,
    MRTypeModule,
    ReviewsModule,
    ApprovalsModule,
    BuildsModule,
    TestsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

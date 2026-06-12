import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DispatcherModule } from './dispatcher/dispatcher.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RedisModule } from './redis/redis.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { BranchesModule } from './branches/branches.module.js';
import { MRModule } from './mr/mr.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { ApprovalsModule } from './approvals/approvals.module.js';
import { BuildsModule } from './builds/builds.module.js';
import { TestsModule } from './tests/tests.module.js';
import { XmTeamModule } from './xmteam/xmteam.module.js';
import { GroupModule } from './group/group.module.js';
import { ProblemTagsModule } from './problem-tags/problem-tags.module.js';
import { UploadModule } from './upload/upload.module.js';
import { ReviewScheduleModule } from './review-schedule/review-schedule.module.js';
import { DevicesModule } from './devices/devices.module.js';
import { AIAgentModule } from './ai-agent/ai-agent.module.js';
import { CompatTestModule } from './compat-test/compat-test.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { SystemInfoModule } from './system-info/system-info.module.js';
import { DTSModule } from './dts/dts.module.js';
import { FeedbackModule } from './feedback/feedback.module.js';
import { FeedbackModuleConfigModule } from './feedback-module-config/feedback-module-config.module.js';
import { ExportVersionModule } from './export-version/export-version.module.js';
import { IssuesModule } from './issues/issues.module.js';
import { FileAnalysisModule } from './file-analysis/file-analysis.module.js';
import { DataComparisonModule } from './data-comparison/data-comparison.module.js';
import { VersionsModule } from './versions/versions.module.js';
import { RobotModule } from './robot/robot.module.js';
import { UserPermissionsModule } from './user-permissions/user-permissions.module.js';
import { FeaturesModule } from './features/features.module.js';
import { UserFeaturesModule } from './user-features/user-features.module.js';
import { PaperModule } from './paper/paper.module.js';
import { PaperTagModule } from './paper-tag/paper-tag.module.js';
import { JenkinsModule } from './jenkins/jenkins.module.js';
import { IssueGroupModule } from './issue-group/issue-group.module.js';
import { IssueTrackingModule } from './issue-tracking/issue-tracking.module.js';
import { InnerIssueModule } from './inner-issue/inner-issue.module.js';
import { NodesModule } from './nodes/nodes.module.js';
import { SecurityModule } from './security/security.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DispatcherModule,
    PrismaModule,
    RedisModule,
    AuthModule,
    UsersModule,
    ProjectsModule,
    BranchesModule,
    MRModule,
    ReviewsModule,
    ApprovalsModule,
    BuildsModule,
    TestsModule,
    XmTeamModule,
    GroupModule,
    ProblemTagsModule,
    UploadModule,
    ReviewScheduleModule,
    DevicesModule,
    AIAgentModule,
    CompatTestModule,
    TasksModule,
    SystemInfoModule,
    DTSModule,
    TasksModule,
    SystemInfoModule,
    FeedbackModule,
    FeedbackModuleConfigModule,
    ExportVersionModule,
    IssuesModule,
    FileAnalysisModule,
    DataComparisonModule,
    VersionsModule,
    RobotModule,
    UserPermissionsModule,
    FeaturesModule,
    UserFeaturesModule,
    PaperModule,
    PaperTagModule,
    JenkinsModule,
    IssueGroupModule,
    IssueTrackingModule,
    InnerIssueModule,
    NodesModule,
    SecurityModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

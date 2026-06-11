import { PrismaClient, User, Project, ReviewBranch, MRRecord, ReviewRecord, ApprovalRecord, BuildTask, TestResult, AuditLog, PatchsetCheckRecord, Node } from '../generated/prisma';
import { Role, BranchType, BranchStatus, ProjectStatus, ApprovalStatus, BuildStatus, ReviewStatus, TestStatus, TestType, DeviceStatus, TestResultType, SupportLevel } from '../generated/prisma';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const surnames = '王李张刘陈杨黄赵周吴徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾肖田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤';
const nameChars = '子梓宇雨涵轩萱欣昕怡辰晨昊浩皓豪明铭鸣佳嘉家俊君钧思诗文雯博柏瑞睿若诺语羽钰煜泽哲者晓小筱雪学勋寻安然冉苒妍言彦岩婷廷悦越月乐依伊艺奕逸毅彤桐童菲飞妃凡帆梵宁凝琳霖麟灵玲凌希曦熙溪惜夕汐泓鸿虹弘';

function randomChineseName(length: 1 | 2 = 2): string {
  const surname = surnames[Math.floor(Math.random() * surnames.length)];
  const name1 = nameChars[Math.floor(Math.random() * nameChars.length)];
  const name2 = length === 2 ? nameChars[Math.floor(Math.random() * nameChars.length)] : '';
  return surname + name1 + name2;
}

// 生成随机ID
const generateId = (prefix: string) => `${prefix}_${Math.random().toString(36).substring(2, 15)}`;

// 生成随机字符串
const generateRandomString = (length: number) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// 生成随机数组
const generateRandomArray = <T>(array: T[], min: number = 1, max: number = 3): T[] => {
  const count = Math.floor(Math.random() * (max - min + 1)) + min;
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

// 生成随机日期
const generateRandomDate = (start: Date, end: Date) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

// 生成随机枚举值
const generateRandomEnum = <T>(enumObj: any): T => {
  const values = Object.values(enumObj);
  return values[Math.floor(Math.random() * values.length)] as T;
};

// 【新增】生成41位数字字母混合字符串（用于change_id，符合前后端校验规则 /^[a-zA-Z0-9]{41}$/）
const generateChangeId = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 41; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// 【新增】生成纯数字随机字符串（用于groupNum）
const generateRandomNumericString = (length: number): string => {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += Math.floor(Math.random() * 10).toString();
  }
  return result;
};

// 【新增】计算排班日期范围：前前一个月的15号 到 后后一个月的15号
// 例如：今天是2026-04-29，则返回 2026-02-15 ~ 2026-06-15
const getScheduleDateRange = (): { start: Date; end: Date } => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 2, 15);
  const end = new Date(now.getFullYear(), now.getMonth() + 2, 15);
  return { start, end };
};

// 【新增】计算以baseDate为基准的前一个月到后一个月闭区间
// 处理31号边界：若前/后一个月无对应日期，取该月最后一天
const getMonthRange = (baseDate: Date): { start: Date; end: Date } => {
  const start = new Date(baseDate.getFullYear(), baseDate.getMonth() - 1, baseDate.getDate());
  // 如果日期跳转了，说明前一个月没有这么多天，设为前一个月最后一天
  if (start.getDate() !== baseDate.getDate()) {
    start.setDate(0);
  }
  const end = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, baseDate.getDate());
  // 如果日期跳转了，说明后一个月没有这么多天，设为后一个月最后一天
  if (end.getDate() !== baseDate.getDate()) {
    end.setDate(0);
  }
  return { start, end };
};

// 生成64位十六进制数字
const generate64HexDigits = (): string => {
  const hexChars = '0123456789abcdef';
  let result = '';
  for (let i = 0; i < 64; i++) {
    result += hexChars.charAt(Math.floor(Math.random() * hexChars.length));
  }
  return result;
};

// 【新增】生成版本归档URL中的时间戳文件名（格式：YYYYMMDDHHMMSS.txt）
const generateBuildArchiveUrl = (baseDate?: Date): string => {
  const d = baseDate || new Date();
  const ts = [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
    String(d.getHours()).padStart(2, '0'),
    String(d.getMinutes()).padStart(2, '0'),
    String(d.getSeconds()).padStart(2, '0'),
  ].join('');
  return `https://build.example.com/archive/${ts}.txt`;
};

/**
 * 主函数：生成完整的测试数据
 *
 * 数据生成流程：
 * 1. 用户数据（包含可登录的测试用户：testuser、xmuser、developuser、architect、branchowner）
 * 2. XM团队和项目成员关联
 * 3. 项目数据
 * 4. 分支数据（包含PM Owner关联，branchowner用户被添加到75%的分支）
 * 5. 问题标签数据
 * 6. MR记录数据（包含分支关联）
 * 7. 评审记录数据（主干评审 + 商分评审）
 * 8. 审批记录数据（只为商分评审通过的记录生成，模拟多级审批场景）
 * 9. 构建任务数据
 * 10. 测试结果数据
 * 11. 审计日志数据
 * 12. 评审排班数据
 * 13. 系统调用覆盖率数据
 * 14. proc/sys覆盖率数据
 * 15. ldk覆盖率数据
 * 16. 设备数据
 * 17. 个人任务数据
 * 18. 版本任务数据
 * 19. 基础测试结果数据 (BaseTestResult)
 * 20. 性能测试结果数据 (PerformanceTestResult)
 *
 * 注意：AIAgentTask 表数据不再由 seed 生成，运行 reset-db.sh 时会保留原有数据
 */
async function main() {
  console.log('🌱 开始生成测试数据...');

  // 1. 创建用户数据 (50条)
  console.log('📝 生成用户数据...');
  const users: User[] = [];
  const roles = Object.values(Role);

  // 生成符合格式的用户ID
  const generateUserId = (index: number): string => {
    const letter = 'A'; // 使用字母A作为前缀
    const type = index % 3; // 0: 00格式, 1: 30格式, 2: wx格式

    if (type === 0) {
      // 格式1: 字母+00+六位整数
      const number = String(index + 1).padStart(6, '0');
      return `${letter}00${number}`;
    } else if (type === 1) {
      // 格式2: 字母+30+六位整数
      const number = String(index + 1).padStart(6, '0');
      return `${letter}30${number}`;
    } else {
      // 格式3: 字母+wx+7位整数
      const number = String(index + 1).padStart(7, '0');
      return `${letter}wx${number}`;
    }
  };

  for (let i = 0; i < 1000; i++) {
    const role = roles[i % roles.length];
    const email = `user${i + 1}@example.com`;
    // 使用email作为主键进行upsert
    const user = await prisma.user.upsert({
      where: { email: email },
      update: {
        // 不更新id字段,保持原有的id
        username: randomChineseName(),
        role: role,
      },
      create: {
        email: email, // email是主键
        id: `user_${i + 1}`,   // 使用更简单的ID格式避免冲突
        domainAccount: `user_${i + 1}`,
        username: randomChineseName(),
        password: `password_${generateRandomString(10)}`,
        role: role,
      },
    });
    users.push(user);
  }

  const hashedPassword = await bcrypt.hash('test123456', 12);
  // 使用email作为主键进行upsert
  const testUser = await prisma.user.upsert({
    where: { email: 'testuser@example.com' },
    update: {
      // 不更新id字段,保持原有的id
      username: 'TEST001',
      password: hashedPassword,
      role: Role.ADMINISTRATOR,
    },
    create: {
      email: 'testuser@example.com', // email是主键
      id: 'testuser',                 // id是普通唯一字段
      domainAccount: 'testuser',
      username: 'TEST001',
      password: hashedPassword,
      role: Role.ADMINISTRATOR,
    },
  });
  users.push(testUser);

  console.log(`✓ 已生成 ${users.length} 条用户数据`);
  console.log('📋 测试用户信息：');
  console.log('   用户名: testuser');
  console.log('   密码: test123456');
  console.log('   角色: ADMINISTRATOR');

  // 2. 创建XM角色用户和XM团队数据
  console.log('📝 生成XM用户和团队数据...');

  // 2.1 生成5个XM角色用户
  const xmUsers: User[] = [];
  for (let i = 0; i < 5; i++) {
    const userId = `xm_user_${i + 1}`;
    const xmUser = await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
        domainAccount: userId,
        username: randomChineseName(),
        password: `password_${generateRandomString(10)}`,
        email: `manage_user${i + 1}@example.com`,
        role: Role.XM,
      },
    });
    xmUsers.push(xmUser);
  }

  // 2.2 生成1个可登录的XM用户
  const hashedPasswordForXM = await bcrypt.hash('test123456', 12);
  const loginXMUser = await prisma.user.upsert({
    where: { id: 'XMUSER001' },
    update: {
      password: hashedPasswordForXM,
    },
    create: {
      id: 'XMUSER001',
      domainAccount: 'XMUSER001',
      username: 'xmuser',
      password: hashedPasswordForXM,
      email: 'xmuser@example.com',
      role: Role.XM,
    },
  });
  xmUsers.push(loginXMUser);

  console.log(`✓ 已生成 ${xmUsers.length} 个XM角色用户`);
  console.log('📋 可登录XM用户信息：');
  console.log('   用户名: xmuser');
  console.log('   密码: test123456');
  console.log('   角色: XM');

  // 2.4 生成1个可登录的DEVELOPER用户
  const hashedPasswordForDeveloper = await bcrypt.hash('test123456', 12);
  const developerUser = await prisma.user.upsert({
    where: { id: 'DEVELOPER001' },
    update: {
      password: hashedPasswordForDeveloper,
    },
    create: {
      id: 'DEVELOPER001',
      domainAccount: 'DEVELOPER001',
      username: 'developuser',
      password: hashedPasswordForDeveloper,
      email: 'developer@example.com',
      role: Role.DEVELOPER,
    },
  });

  console.log('✓ 已生成可登录DEVELOPER用户');
  console.log('📋 可登录DEVELOPER用户信息：');
  console.log('   用户名: developuser');
  console.log('   密码: test123456');
  console.log('   角色: DEVELOPER');

  // 2.5 生成1个可登录的首席架构师用户（用于审批管理）
  const hashedPasswordForArchitect = await bcrypt.hash('test123456', 12);
  const chiefArchitectUser = await prisma.user.upsert({
    where: { id: 'CHIEF_ARCHITECT001' },
    update: {
      password: hashedPasswordForArchitect,
    },
    create: {
      id: 'CHIEF_ARCHITECT001',
      domainAccount: 'CHIEF_ARCHITECT001',
      username: '首席架构师',
      password: hashedPasswordForArchitect,
      email: 'architect@example.com',
      role: Role.CHIEF_ARCHITECT,
    },
  });
  users.push(chiefArchitectUser);

  console.log('✓ 已生成可登录CHIEF_ARCHITECT用户');
  console.log('📋 可登录CHIEF_ARCHITECT用户信息：');
  console.log('   用户名: architect');
  console.log('   密码: test123456');
  console.log('   角色: CHIEF_ARCHITECT');

  // 2.6 生成1个可登录的分支Owner用户（用于审批管理，将被添加到大部分分支）
  const hashedPasswordForBranchOwner = await bcrypt.hash('test123456', 12);
  const branchOwnerUser = await prisma.user.upsert({
    where: { id: 'BRANCH_OWNER001' },
    update: {
      password: hashedPasswordForBranchOwner,
    },
    create: {
      id: 'BRANCH_OWNER001',
      domainAccount: 'BRANCH_OWNER001',
      username: '分支Owner',
      password: hashedPasswordForBranchOwner,
      email: 'branchowner@example.com',
      role: Role.PRODUCT_PM,  // 使用PRODUCT_PM角色作为分支Owner
    },
  });
  users.push(branchOwnerUser);

  console.log('✓ 已生成可登录分支Owner用户');
  console.log('📋 可登录分支Owner用户信息：');
  console.log('   用户名: branchowner');
  console.log('   密码: test123456');
  console.log('   角色: PRODUCT_PM');

  // 2.3 生成10个XM团队
  const xmTeams: any[] = [];
  const teamNames = [
    '重明集验团队', '鸿蒙终端团队', '解决方案团队', '性能优化团队', '安全架构团队',
    '网络通信团队', '存储系统团队', '驱动开发团队', '测试验证团队', '质量保障团队'
  ];

  for (let i = 0; i < 10; i++) {
    const xmTeam = await prisma.xMTeam.upsert({
      where: { name: teamNames[i] },
      update: {
        xmId: xmUsers[i % xmUsers.length].email,
        description: `${teamNames[i]}的描述信息`,
      },
      create: {
        name: teamNames[i],
        xmId: xmUsers[i % xmUsers.length].email,
        description: `${teamNames[i]}的描述信息`,
      },
    });
    xmTeams.push(xmTeam);
  }

  console.log(`✓ 已生成 ${xmTeams.length} 个XM团队`);

  // 2.4.1 生成1个可登录的PRODUCT_PM用户
  const hashedPasswordForProductPM = await bcrypt.hash('test123456', 12);
  const productPMUser = await prisma.user.upsert({
    where: { id: 'PRODUCTPM001' },
    update: {
      password: hashedPasswordForProductPM,
    },
    create: {
      id: 'PRODUCTPM001',
      domainAccount: 'PRODUCTPM001',
      username: 'productpm',
      password: hashedPasswordForProductPM,
      email: 'productpm@example.com',
      role: Role.PRODUCT_PM,
    },
  });

  console.log('✓ 已生成可登录PRODUCT_PM用户');
  console.log('📋 可登录PRODUCT_PM用户信息：');
  console.log('   用户名: productpm');
  console.log('   密码: test123456');
  console.log('   角色: PRODUCT_PM');

  // 2.4.2 生成1个可登录的PROJECT_MANAGER用户
  const hashedPasswordForProjectManager = await bcrypt.hash('test123456', 12);
  const projectManagerUser = await prisma.user.upsert({
    where: { id: 'PROJECTMANAGER001' },
    update: { password: hashedPasswordForProjectManager },
    create: {
      id: 'PROJECTMANAGER001',
      domainAccount: 'PROJECTMANAGER001',
      username: 'projectmanager',
      password: hashedPasswordForProjectManager,
      email: 'projectmanager@example.com',
      role: Role.PROJECT_MANAGER,
    },
  });

  console.log('✓ 已生成可登录PROJECT_MANAGER用户');
  console.log('📋 可登录PROJECT_MANAGER用户信息：');
  console.log('   用户名: projectmanager');
  console.log('   密码: test123456');
  console.log('   角色: PROJECT_MANAGER');

  // 2.4.3 生成1个可登录的COMMERCIAL_REVIEW_SE用户
  // 【说明】该用户用于商分评审，30% 的商分评审记录会将该用户设为评审人
  const hashedPasswordForCommercialReviewSE = await bcrypt.hash('test123456', 12);
  const commercialReviewSEUser = await prisma.user.upsert({
    where: { id: 'COMMERCIALREVIEWSE001' },
    update: { password: hashedPasswordForCommercialReviewSE },
    create: {
      id: 'COMMERCIALREVIEWSE001',
      domainAccount: 'COMMERCIALREVIEWSE001',
      username: 'commercialreviewse',
      password: hashedPasswordForCommercialReviewSE,
      email: 'commercialreviewse@example.com',
      role: Role.COMMERCIAL_REVIEW_SE,
    },
  });

  console.log('✓ 已生成可登录COMMERCIAL_REVIEW_SE用户');
  console.log('📋 可登录COMMERCIAL_REVIEW_SE用户信息：');
  console.log('   用户名: commercialreviewse');
  console.log('   密码: test123456');
  console.log('   角色: COMMERCIAL_REVIEW_SE');
  console.log('   【用途】30% 的商分评审记录将该用户设为评审人');

  // 2.4.4 生成1个可登录的PLATFORM_PM用户
  const hashedPasswordForPlatformPM = await bcrypt.hash('test123456', 12);
  const platformPMUser = await prisma.user.upsert({
    where: { id: 'PLATFORMPM001' },
    update: { password: hashedPasswordForPlatformPM },
    create: {
      id: 'PLATFORMPM001',
      domainAccount: 'PLATFORMPM001',
      username: 'platformpm',
      password: hashedPasswordForPlatformPM,
      email: 'platformpm@example.com',
      role: Role.PLATFORM_PM,
    },
  });

  console.log('✓ 已生成可登录PLATFORM_PM用户');
  console.log('📋 可登录PLATFORM_PM用户信息：');
  console.log('   用户名: platformpm');
  console.log('   密码: test123456');
  console.log('   角色: PLATFORM_PM');

  // 2.4.5 生成1个可登录的SECURITY_SE用户
  const hashedPasswordForSecuritySE = await bcrypt.hash('test123456', 12);
  const securitySEUser = await prisma.user.upsert({
    where: { id: 'SECURITYSE001' },
    update: { password: hashedPasswordForSecuritySE },
    create: {
      id: 'SECURITYSE001',
      domainAccount: 'SECURITYSE001',
      username: 'securityse',
      password: hashedPasswordForSecuritySE,
      email: 'securityse@example.com',
      role: Role.SECURITY_SE,
    },
  });

  console.log('✓ 已生成可登录SECURITY_SE用户');
  console.log('📋 可登录SECURITY_SE用户信息：');
  console.log('   用户名: securityse');
  console.log('   密码: test123456');
  console.log('   角色: SECURITY_SE');

  // 2.4.6 生成1个可登录的TSE用户
  const hashedPasswordForTSE = await bcrypt.hash('test123456', 12);
  const tseUser = await prisma.user.upsert({
    where: { id: 'TSE001' },
    update: { password: hashedPasswordForTSE },
    create: {
      id: 'TSE001',
      domainAccount: 'TSE001',
      username: 'tse',
      password: hashedPasswordForTSE,
      email: 'tse@example.com',
      role: Role.TSE,
    },
  });

  console.log('✓ 已生成可登录TSE用户');
  console.log('📋 可登录TSE用户信息：');
  console.log('   用户名: tse');
  console.log('   密码: test123456');
  console.log('   角色: TSE');

  // 2.4.7 生成1个可登录的SE用户
  const hashedPasswordForSE = await bcrypt.hash('test123456', 12);
  const seUser = await prisma.user.upsert({
    where: { id: 'SEUSER001' },
    update: { password: hashedPasswordForSE },
    create: {
      id: 'SEUSER001',
      domainAccount: 'SEUSER001',
      username: 'seuser',
      password: hashedPasswordForSE,
      email: 'seuser@example.com',
      role: Role.SE,
    },
  });
  console.log('✓ 已生成可登录SE用户');
  console.log('📋 可登录SE用户信息：');
  console.log('   用户名: seuser');
  console.log('   密码: test123456');
  console.log('   角色: SE');

  // 2.4.8 生成可登录的属地SE（LOCAL_CHIEF_SE）用户
  console.log('📝 生成属地SE用户数据...');
  const localChiefSeUsers: User[] = [];
  
  // 生成1个可登录的LOCAL_CHIEF_SE用户
  const hashedPasswordForLocalChiefSE = await bcrypt.hash('test123456', 12);
  const loginLocalChiefSEUser = await prisma.user.upsert({
    where: { id: 'LOCALCHIEFSE001' },
    update: { password: hashedPasswordForLocalChiefSE },
    create: {
      id: 'LOCALCHIEFSE001',
      domainAccount: 'LOCALCHIEFSE001',
      username: 'localchiefse',
      password: hashedPasswordForLocalChiefSE,
      email: 'localchiefse@example.com',
      role: Role.LOCAL_CHIEF_SE,
    },
  });
  localChiefSeUsers.push(loginLocalChiefSEUser);

  console.log('✓ 已生成可登录属地SE用户');
  console.log('📋 可登录属地SE用户信息：');
  console.log('   用户名: localchiefse');
  console.log('   密码: test123456');
  console.log('   角色: LOCAL_CHIEF_SE');

  // 再生成几个LOCAL_CHIEF_SE角色用户作为候选
  for (let i = 0; i < 5; i++) {
    const userId = `local_chief_se_${i + 1}`;
    const localChiefSEUser = await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
        domainAccount: userId,
        username: randomChineseName(),
        password: `password_${generateRandomString(10)}`,
        email: `localchiefse${i + 1}@example.com`,
        role: Role.LOCAL_CHIEF_SE,
      },
    });
    localChiefSeUsers.push(localChiefSEUser);
  }
  console.log(`✓ 已生成 ${localChiefSeUsers.length} 个属地SE角色用户（包含可登录的localchiefse）`);

  // 2.4.9 生成测试专用用户（用于导入导出测试）
  const hashedPasswordForTest = await bcrypt.hash('test123456', 12);

  // PLATFORMPM002 - PLATFORM_PM角色（避免与上面重复）
  await prisma.user.upsert({
    where: { id: 'PLATFORMPM002' },
    update: { password: hashedPasswordForTest },
    create: {
      id: 'PLATFORMPM002',
      domainAccount: 'PLATFORMPM002',
      username: 'platformpm2',
      password: hashedPasswordForTest,
      email: 'platformpm002@example.com',
      role: Role.PLATFORM_PM,
    },
  });

  // SECURITYSE002 - SECURITY_SE角色（避免与上面重复）
  await prisma.user.upsert({
    where: { id: 'SECURITYSE002' },
    update: { password: hashedPasswordForTest },
    create: {
      id: 'SECURITYSE002',
      domainAccount: 'SECURITYSE002',
      username: 'securityse2',
      password: hashedPasswordForTest,
      email: 'securityse002@example.com',
      role: Role.SECURITY_SE,
    },
  });

  console.log('✓ 已生成测试专用用户');

  // 2.5 生成12个PL用户
  console.log('📝 生成PL用户数据...');
  const plUsers: User[] = [];
  for (let i = 0; i < 12; i++) {
    const userId = `pl_user_${i + 1}`;
    const plUser = await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
        domainAccount: userId,
        username: randomChineseName(),
        password: `password_${generateRandomString(10)}`,
        email: `pluser${i + 1}@example.com`,
        role: Role.PL,
      },
    });
    plUsers.push(plUser);
  }

  // 生成1个可登录的PL用户
  const hashedPasswordForPL = await bcrypt.hash('test123456', 12);
  const loginPLUser = await prisma.user.upsert({
    where: { id: 'PLUSER001' },
    update: {
      password: hashedPasswordForPL,
    },
    create: {
      id: 'PLUSER001',
      domainAccount: 'PLUSER001',
      username: 'pluser',
      password: hashedPasswordForPL,
      email: 'pluser@example.com',
      role: Role.PL,
    },
  });
  plUsers.push(loginPLUser);

  console.log(`✓ 已生成 ${plUsers.length} 个PL角色用户`);
  console.log('📋 可登录PL用户信息：');
  console.log('   用户名: pluser');
  console.log('   密码: test123456');
  console.log('   角色: PL');

  // 2.6 生成12个SE用户
  console.log('📝 生成SE用户数据...');
  const seUsers: User[] = [];
  for (let i = 0; i < 12; i++) {
    const userId = `se_user_${i + 1}`;
    const seUserItem = await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
        domainAccount: userId,
        username: randomChineseName(),
        password: `password_${generateRandomString(10)}`,
        email: `seuser${i + 1}@example.com`,
        role: Role.SE,
      },
    });
    seUsers.push(seUserItem);
  }

  // 将可登录的seuser添加到seUsers数组开头，确保创建group时优先使用
  seUsers.unshift(seUser);

  console.log(`✓ 已生成 ${seUsers.length} 个SE角色用户（包含可登录的seuser）`);

  // 2.7 生成责任组（每个XM团队下至少3个责任组，确保所有XMTeam都有Group）
  console.log('📝 生成责任组数据...');
  const groups: any[] = [];

  const groupNamesPerTeam = [
    ['性能优化组', '维护保障组', '架构设计组'],
    ['安全审计组', '网络通信组', '存储系统组'],
    ['驱动开发组', '测试验证组', '质量保障组'],
    ['内核开发组', '系统优化组', '兼容性测试组'],
    ['功耗优化组', '内存管理组', '文件系统组'],
    ['虚拟化组', '容器化组', '分布式系统组'],
    ['物联网组', '嵌入式组', '实时系统组'],
    ['代码评审组', '持续集成组', '发布管理组'],
    ['用户体验组', '性能监控组', '自动化测试组'],
    ['安全合规组', '数据保护组', '隐私计算组'],
  ];

  for (let teamIndex = 0; teamIndex < xmTeams.length; teamIndex++) {
    const teamGroupNames = groupNamesPerTeam[teamIndex];
    const teamName = teamNames[teamIndex];

    for (let groupIndex = 0; groupIndex < teamGroupNames.length; groupIndex++) {
      const groupName = `${teamName}-${teamGroupNames[groupIndex]}`;
      const plIndex = (teamIndex * 3 + groupIndex) % plUsers.length;
      const seIndex = (teamIndex * 3 + groupIndex) % seUsers.length;
      // 为每个责任组分配一个属地SE（使用可登录的localchiefse作为第一个组的属地SE，确保testuser能分配到）
      const localChiefSEIndex = (teamIndex * 3 + groupIndex) % localChiefSeUsers.length;

      const group = await prisma.group.upsert({
        where: { name: groupName },
        update: {
          plId: plUsers[plIndex].email,
          seId: seUsers[seIndex].email,
          localChiefSeId: localChiefSeUsers[localChiefSEIndex].email,
          xmteamId: xmTeams[teamIndex].id,
          // 【新增】随机生成纯数字群号
          groupNum: generateRandomNumericString(8),
          description: `${teamName}下的${teamGroupNames[groupIndex]}`,
          // 【修改】将PL、SE加入members关系表；属地SE是组属性，不自动加入groupmember
          members: {
            connect: [
              { email: plUsers[plIndex].email },
              { email: seUsers[seIndex].email },
            ],
          },
        },
        create: {
          name: groupName,
          plId: plUsers[plIndex].email,
          seId: seUsers[seIndex].email,
          localChiefSeId: localChiefSeUsers[localChiefSEIndex].email,
          xmteamId: xmTeams[teamIndex].id,
          // 【新增】随机生成纯数字群号
          groupNum: generateRandomNumericString(8),
          description: `${teamName}下的${teamGroupNames[groupIndex]}`,
          // 【修改】将PL、SE加入members关系表；属地SE是组属性，不自动加入groupmember
          members: {
            connect: [
              { email: plUsers[plIndex].email },
              { email: seUsers[seIndex].email },
            ],
          },
        },
      });
      groups.push(group);
    }
  }

  console.log(`✓ 已生成 ${groups.length} 个责任组`);
  console.log(`✓ 每个XM团队都有对应的责任组`);

  // 2.8 将所有用户分配到责任组中
  console.log('📝 将用户分配到责任组...');

  const allUsers = await prisma.user.findMany();
  const allGroups = await prisma.group.findMany();

  // 找到seuser（可登录SE用户）所在的组
  const seUserEmail = 'seuser@example.com';
  const seUserGroup = allGroups.find(g => g.seId === seUserEmail);

  // 找到可登录的属地SE用户（localchiefse）所在的组
  const localChiefSEUserEmail = 'localchiefse@example.com';
  const localChiefSEGroup = allGroups.find(g => g.localChiefSeId === localChiefSEUserEmail);

  // 找到testuser
  const testUserForGroup = allUsers.find(u => u.email === 'testuser@example.com');

  for (let i = 0; i < allUsers.length; i++) {
    const user = allUsers[i];

    // 如果是testuser，优先分配到属地SE为localchiefse所在的组（确保testuser所在的组有可登录的属地SE）
    let targetGroup;
    if (user.email === 'testuser@example.com' && localChiefSEGroup) {
      targetGroup = localChiefSEGroup;
    } else if (user.email === 'testuser@example.com' && seUserGroup) {
      targetGroup = seUserGroup;
    } else if (user.email === 'developer@example.com' && localChiefSEGroup) {
      targetGroup = localChiefSEGroup;
    } else if (user.email === 'developer@example.com' && seUserGroup) {
      targetGroup = seUserGroup;
    } else {
      const groupIndex = i % allGroups.length;
      targetGroup = allGroups[groupIndex];
    }

    await prisma.group.update({
      where: { id: targetGroup.id },
      data: {
        members: {
          connect: { email: user.email }
        }
      }
    });
  }

  if (testUserForGroup && localChiefSEGroup) {
    console.log(`✓ 已将 testuser 分配到 属地SE为localchiefse 的责任组: ${localChiefSEGroup.name}`);
  } else if (testUserForGroup && seUserGroup) {
    console.log(`✓ 已将 testuser 分配到 SE为seuser 的责任组: ${seUserGroup.name}`);
  }
  const developUserForGroup = allUsers.find(u => u.email === 'developer@example.com');
  if (developUserForGroup && localChiefSEGroup) {
    console.log(`✓ 已将 developuser 分配到 属地SE为localchiefse 的责任组: ${localChiefSEGroup.name}`);
  }
  console.log(`✓ 已将 ${allUsers.length} 个用户分配到责任组中`);

  // 2.9 构建用户到属地SE的映射，确保后续MR创建人都有属地SE
  const userLocalChiefSEMap = new Map<string, string[]>();
  for (const group of allGroups) {
    const groupWithMembers = await prisma.group.findUnique({
      where: { id: group.id },
      include: { members: true },
    });
    if (groupWithMembers && group.localChiefSeId) {
      for (const member of groupWithMembers.members) {
        const existing = userLocalChiefSEMap.get(member.email) || [];
        if (!existing.includes(group.localChiefSeId)) {
          existing.push(group.localChiefSeId);
        }
        userLocalChiefSEMap.set(member.email, existing);
      }
    }
  }
  const eligibleCreatorUsers = allUsers.filter(u => userLocalChiefSEMap.has(u.email));
  console.log(`✓ 已筛选出 ${eligibleCreatorUsers.length} 个有属地SE的用户作为MR创建人`);

  // 3. 创建项目数据 (50条)
  console.log('📝 生成项目数据...');
  const projects: Project[] = [];
  const projectNames = [
    '内核质量保障项目', '驱动开发项目', '系统优化项目', '性能测试项目',
    '安全审计项目', '兼容性测试项目', '稳定性测试项目', '功耗优化项目',
    '内存管理项目', '文件系统项目', '网络协议项目', '设备驱动项目',
    '虚拟化项目', '容器化项目', '大云山项目', '穿戴内存优化项目',
    '物联网项目', '嵌入式项目', '8G内存哟话项目', '分布式文件项目',
  ];

  for (let i = 0; i < 20; i++) {
    const projectName = `${projectNames[i % projectNames.length]}`;
    const owner = users[Math.floor(Math.random() * users.length)];
    const project = await prisma.project.upsert({
      where: { name: projectName },
      update: {
        ownerId: owner.email, // User主键已改为email
      },
      create: {
        name: projectName,
        description: `这是${projectName}的描述信息，用于内核质量服务平台测试`,
        ownerId: owner.email, // User主键已改为email
      },
    });
    projects.push(project);
  }
  console.log(`✓ 已生成 ${projects.length} 条项目数据`);

  // 4. 创建User和Project之间的关联关系 (每个项目5-10个成员)
  console.log('📝 生成用户和项目关联数据...');
  let projectMemberCount = 0;

  for (const project of projects) {
    const memberCount = Math.floor(Math.random() * 6) + 5; // 5-10个成员
    const shuffledUsers = [...users].sort(() => 0.5 - Math.random());
    const selectedUsers = shuffledUsers.slice(0, memberCount);

    // 使用Prisma的update方法建立多对多关系
    // User主键已改为email，使用email关联
    await prisma.project.update({
      where: { id: project.id },
      data: {
        members: {
          connect: selectedUsers.map(user => ({ email: user.email }))
        }
      }
    });
    projectMemberCount += selectedUsers.length;
  }
  console.log(`✓ 已生成 ${projectMemberCount} 条用户和项目关联数据`);

  // 5. 创建分支数据 (7条: hione_dev, hione_main, 4个商用分支, 1个内部分支)
  console.log('📝 生成分支数据...');
  const branches: ReviewBranch[] = [];

  // 找到产品经理角色的用户作为PM Owner候选人
  const productManagers = users.filter(user => user.role === Role.PRODUCT_PM);

  // 分支配置（包含新字段branchName和repoUrl）
  const branchConfigs = [
    { 
      name: 'hione_dev', 
      branchName: 'develop',
      type: BranchType.HIONE_DEV, 
      description: 'HIONE开发分支，用于日常开发和功能迭代', 
      wikiUrl: 'https://wiki.huawei.com/hione/dev',
      repoUrl: 'git@github.com:openeuler/hione.git'
    },
    { 
      name: 'hione_main', 
      branchName: 'master',
      type: BranchType.HIONE_MAIN, 
      description: 'HIONE主线分支，用于代码合并和版本发布', 
      wikiUrl: 'https://wiki.huawei.com/hione/main',
      repoUrl: 'git@github.com:openeuler/hione.git'
    },
    { 
      name: '0903_commercial', 
      branchName: 'release/v0903',
      type: BranchType.COMMERCIAL, 
      description: '0903商用分支，用于9月3日商用版本', 
      wikiUrl: 'https://wiki.huawei.com/commercial/0903',
      repoUrl: 'git@github.com:openeuler/commercial.git'
    },
    { 
      name: '0510_commercial', 
      branchName: 'release/v0510',
      type: BranchType.COMMERCIAL, 
      description: '0510商用分支，用于5月10日商用版本', 
      wikiUrl: 'https://wiki.huawei.com/commercial/0510',
      repoUrl: 'git@github.com:openeuler/commercial.git'
    },
    { 
      name: '0830_commercial', 
      branchName: 'release/v0830',
      type: BranchType.COMMERCIAL, 
      description: '0830商用分支，用于8月30日商用版本', 
      wikiUrl: 'https://wiki.huawei.com/commercial/0830',
      repoUrl: 'git@github.com:openeuler/commercial.git'
    },
    { 
      name: '1214_commercial', 
      branchName: 'release/v1214',
      type: BranchType.COMMERCIAL, 
      description: '1214商用分支，用于12月14日商用版本', 
      wikiUrl: 'https://wiki.huawei.com/commercial/1214',
      repoUrl: 'git@github.com:openeuler/commercial.git'
    },
    { 
      name: 'hmcc', 
      branchName: 'internal/hmcc',
      type: BranchType.INTERNAL, 
      description: 'HMCC内部分支，用于内部功能开发和测试', 
      wikiUrl: 'https://wiki.huawei.com/internal/hmcc',
      repoUrl: 'git@github.com:openeuler/internal.git'
    },
  ];

  for (let i = 0; i < branchConfigs.length; i++) {
    const config = branchConfigs[i];
    // 为每个分支分配1-2个产品经理作为PM Owner（测试多对多关系）
    const pmCount = Math.min(1 + (i % 2), productManagers.length); // 1或2个PM
    const selectedPMs = productManagers.slice(0, pmCount);

    // 【关键】所有分支都必须包含可登录的分支Owner用户
    // 确保测试用户branchowner可以审批所有分支的审批记录
    if (!selectedPMs.find(pm => pm.email === branchOwnerUser.email)) {
      selectedPMs.push(branchOwnerUser);
    }

    const branch = await prisma.reviewBranch.upsert({
      where: { name: config.name },
      update: {
        description: config.description,
        wikiUrl: config.wikiUrl,
        branchName: config.branchName,
        repoUrl: config.repoUrl,
        // 【修复】更新时同步pmOwners，确保分支Owner关联正确
        pmOwners: {
          deleteMany: {},
          create: selectedPMs.map(pm => ({
            pmOwnerId: pm.email,
          })),
        },
      },
      create: {
        name: config.name,
        branchName: config.branchName,
        type: config.type,
        status: BranchStatus.ACTIVE,
        description: config.description,
        wikiUrl: config.wikiUrl,
        repoUrl: config.repoUrl,
        // 创建PM Owner关联（通过中间表）
        pmOwners: selectedPMs.length > 0 ? {
          create: selectedPMs.map(pm => ({
            pmOwnerId: pm.email,
          })),
        } : undefined,
      },
      include: {
        pmOwners: {
          include: {
            pmOwner: {
              select: {
                email: true,
                username: true,
              },
            },
          },
        },
      },
    });
    branches.push(branch);
  }
  console.log(`✓ 已生成 ${branches.length} 条分支数据（支持多PM Owner）`);

  // 6.5 创建问题标签数据 (5条)
  console.log('📝 生成问题标签数据...');
  const problemTags: any[] = [];
  const problemTagConfigs = [
    { name: '内存泄漏', description: '与内存管理相关的问题，如内存溢出、内存未释放等' },
    { name: '死锁', description: '多线程/并发相关的问题，如资源竞争、线程死锁等' },
    { name: '网络超时', description: '网络通信相关的问题，如连接超时、请求失败等' },
    { name: '配置错误', description: '配置文件或参数相关的问题，如配置项错误、缺失等' },
    { name: '接口变更', description: 'API接口相关的问题，如接口不兼容、参数变更等' },
  ];

  for (const config of problemTagConfigs) {
    const problemTag = await prisma.problemTag.upsert({
      where: { name: config.name },
      update: {
        description: config.description,
      },
      create: {
        name: config.name,
        description: config.description,
      },
    });
    problemTags.push(problemTag);
  }
  console.log(`✓ 已生成 ${problemTags.length} 条问题标签数据`);

  // 7. 创建MR记录数据 (1000条 = 980条随机 + 20条developuser)
  console.log('📝 生成MR记录数据...');
  const mrRecords: MRRecord[] = [];
  const problemTypeOptions = ['2Cbeta', 'weekly必解', '主干', '其他'];

  // 【修改】计算MR日期范围：前一个月到后一个月
  const mrDateRange = getMonthRange(new Date());

  for (let i = 0; i < 980; i++) {
    const project = projects[i % projects.length];
    const user = eligibleCreatorUsers[i % eligibleCreatorUsers.length];
    const arNumbers = [`AR${String(i + 1).padStart(6, '0')}`];
    const dtsNumbers = [`DTS${String(i + 1).padStart(6, '0')}`];

    // 随机选择1-3个活跃分支ID
    const activeBranches = branches.filter(b => b.status === BranchStatus.ACTIVE);
    const branchCount = Math.floor(Math.random() * 3) + 1; // 1-3个分支
    const shuffledBranches = [...activeBranches].sort(() => 0.5 - Math.random());
    const selectedBranchIds = shuffledBranches.slice(0, branchCount).map(b => b.id);

    // 确保第一个分支是hione_dev（如果有的话）
    const hioneDevBranch = activeBranches.find(b => b.name === 'hione_dev');
    if (hioneDevBranch && !selectedBranchIds.includes(hioneDevBranch.id)) {
      selectedBranchIds.unshift(hioneDevBranch.id);
    }

    // 随机生成MR类型
    const mrTypeOptions = ['PERFORMANCE_OPTIMIZATION', 'POWER_OPTIMIZATION', 'FEATURE_COMPLETION', 'BUGFIX', 'OTHER'];
    const mrTypeCount = Math.floor(Math.random() * 2) + 1;
    const selectedMrTypes = generateRandomArray(mrTypeOptions, 1, 2) as any[];

    // 【修改】生成创建时间，分布在前一个月到后一个月之内
    const createdAt = generateRandomDate(mrDateRange.start, mrDateRange.end);

    // 【修改】生成规划主干评审日期：必须晚于创建时间，且在日期范围内
    const mainReviewDateMin = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000); // 至少晚1天
    const plannedMainReviewDate = generateRandomDate(mainReviewDateMin, mrDateRange.end);

    // 【修改】生成规划商评日期：必须晚于规划主干评审日期，且在日期范围内
    const commercialReviewDateMin = new Date(plannedMainReviewDate.getTime() + 24 * 60 * 60 * 1000); // 至少晚1天
    const plannedCommercialReviewDate = generateRandomDate(commercialReviewDateMin, mrDateRange.end);
    // 随机生成影响因素（包含新增的兼容性和一致性）
    const impactFactorOptions = ['POWER', 'PERFORMANCE', 'SECURITY', 'COMPATIBILITY', 'CONSISTENCY'];
    const selectedImpactFactors = generateRandomArray(impactFactorOptions, 1, 3) as any[];

    // ============================================
    // 随机生成其他MR URLs（80%概率生成1-3个），格式为 { [branchId: string]: string }
    // 
    // 业务规则：
    // - HIONE_DEV 类型的分支：MR URL 必须填写在主 mrUrl 字段中，不会出现在 otherMrUrls
    // - HIONE_MAIN 类型的分支：不会出现在 otherMrUrls（主干分支单独处理）
    // - 只有 COMMERCIAL 类型和 INTERNAL 类型的分支可以出现在 otherMrUrls
    // 
    // URL格式规则：
    // - INTERNAL 类型（包括hmcc）：使用 codehub-y 前缀
    // - COMMERCIAL 类型：使用 kirin-ci 格式
    // ============================================
    const otherMrUrlsCount = Math.random() < 0.8 ? Math.floor(Math.random() * 3) + 1 : 0;
    const otherMrUrls: Record<string, string> = {};
    const usedBranchIds: string[] = [];

    // 
    // 获取可用于其他分支MR的分支列表
    // 排除规则：
    // 1. 排除 HIONE_DEV 类型（必须在主 mrUrl 字段中填写）
    // 2. 排除 HIONE_MAIN 类型（主干分支）
    // 3. 只保留 COMMERCIAL 和 INTERNAL 类型
    //
    const availableBranchesForOtherMr = shuffledBranches.filter(b => 
      b.type === BranchType.COMMERCIAL || b.type === BranchType.INTERNAL
    );

    // 辅助函数：根据分支类型生成对应的MR URL
    const generateMrUrlByBranchType = (branch: ReviewBranch): string => {
      // INTERNAL 类型的分支（包括hmcc）使用 codehub-y 前缀
      if (branch.type === BranchType.INTERNAL) {
        return `https://codehub-y.huawei.com/HongMengOS/${branch.name}/-/merge_requests/${Math.floor(Math.random() * 9000) + 1000}`;
      }
      // COMMERCIAL 等其他类型使用 kirin-ci 格式
      // 【修改】change_id改为41位数字字母混合，符合校验规则
      return `https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${generateChangeId()}`;
    };

    for (let j = 0; j < otherMrUrlsCount && j < availableBranchesForOtherMr.length; j++) {
      const branch = availableBranchesForOtherMr[j];
      const branchId = branch.id.toString();
      otherMrUrls[branchId] = generateMrUrlByBranchType(branch);
      usedBranchIds.push(branchId);
    }
    
    // ===================================================================
    // 【关键修改】确保所有MRRecord都有 hmcc 分支的MR URL
    // 如果 otherMrUrls 中还没有 hmcc 分支，则随机决定是否添加（70%概率）
    // ===================================================================
    const hmccBranch = branches.find(b => b.name === 'hmcc');
    if (hmccBranch) {
      const hmccBranchId = hmccBranch.id.toString();
      // 如果还没有添加 hmcc 分支的URL，则以70%概率添加
      if (!otherMrUrls[hmccBranchId] && Math.random() < 0.7) {
        otherMrUrls[hmccBranchId] = `https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/${Math.floor(Math.random() * 9000) + 1000}`;
      }
    }

    // 【修改】规划主干评审日期和规划商评日期已在上面生成，确保 main < commercial

    const mrRecord = await prisma.mRRecord.upsert({
      where: { id: i + 1 },
      update: {
        arOrDtsNumbers: [...arNumbers, ...dtsNumbers],
        branchIds: selectedBranchIds,
        problemTagIds: generateRandomArray(problemTags.map(t => t.id), 0, 3),
        impactFactors: selectedImpactFactors,
        mrTypes: selectedMrTypes,
        performanceImpact: selectedImpactFactors.includes('PERFORMANCE') ? '无明显性能影响' : undefined,
        powerImpact: selectedImpactFactors.includes('POWER') ? '无明显功耗影响' : undefined,
        securityImpact: selectedImpactFactors.includes('SECURITY') ? '无明显安全影响' : undefined,
        compatibilityImpact: selectedImpactFactors.includes('COMPATIBILITY') ? '无明显兼容性影响' : undefined,
        consistencyImpact: selectedImpactFactors.includes('CONSISTENCY') ? '无明显一致性影响' : undefined,
        plannedCommercialReviewDate: plannedCommercialReviewDate,
        plannedMainReviewDate: plannedMainReviewDate,
      },
      create: {
        arOrDtsNumbers: [...arNumbers, ...dtsNumbers],
        projectId: project.id,
        description: `MR记录${i + 1}的描述信息，包含代码变更和功能说明`,
        // 【修改】change_id改为41位数字字母混合，符合校验规则
        mrUrl: `https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${generateChangeId()}`,
        otherMrUrls: otherMrUrls,
        branchIds: selectedBranchIds,
        selfTestResult: '自测通过',
        problemTagIds: generateRandomArray(problemTags.map(t => t.id), 0, 3),
        createdBy: user.email, // User主键已改为email，使用email关联
        impactFactors: selectedImpactFactors,
        mrTypes: selectedMrTypes,
        performanceImpact: selectedImpactFactors.includes('PERFORMANCE') ? '无明显性能影响' : undefined,
        powerImpact: selectedImpactFactors.includes('POWER') ? '无明显功耗影响' : undefined,
        securityImpact: selectedImpactFactors.includes('SECURITY') ? '无明显安全影响' : undefined,
        compatibilityImpact: selectedImpactFactors.includes('COMPATIBILITY') ? '无明显兼容性影响' : undefined,
        consistencyImpact: selectedImpactFactors.includes('CONSISTENCY') ? '无明显一致性影响' : undefined,
        plannedCommercialReviewDate: plannedCommercialReviewDate,
        plannedMainReviewDate: plannedMainReviewDate,
        reviewStatus: ReviewStatus.PENDING,
      },
    });

    mrRecords.push(mrRecord);
  }
  console.log(`✓ 已生成 ${mrRecords.length} 条MR记录数据`);

  // ============================================================
  // 8. 创建评审结果数据（主干评审 + 商分评审流程）
  // ============================================================
  //
  // 【整体流程说明】
  // 1. 主干评审（HIONE_MAIN 分支）：
  //    - 每个 MR 必须先完成主干评审
  //    - 评审状态：PENDING、MOUSE_REVIEW_APPROVED、MOUSE_REVIEW_REJECTED、REVIEW_WITH_MOUSE_ONLY
  //    - 评审人：MR 创建人所在组的属地 SE
  //
  // 2. 商分评审（COMMERCIAL 分支）：
  //    - 前提：主干评审已通过（MOUSE_REVIEW_APPROVED）
  //    - 评审状态：COMMERCIAL_PENDING、COMMERCIAL_REVIEW_APPROVED、COMMERCIAL_REVIEW_REJECTED
  //    - 部分 MR 会进入商分评审阶段（约 40% 的已通过的 MR）
  //
  // 【状态流转关系】
  // MRRecord.reviewStatus 始终与其关联的 ReviewRecord 状态保持一致
  // ============================================================

  console.log('📝 生成评审结果数据...');
  const reviewRecords: ReviewRecord[] = [];

  // ---------------------------------------------------------
  // 【阶段一】主干评审（HIONE_MAIN 分支）
  // ---------------------------------------------------------
  console.log('  → 阶段一：生成主干评审记录（HIONE_MAIN）...');

  // 主干评审可能的状态
  // 【调整】为了让构建任务关联的 MR 大部分都满足准出条件，
  // 主干评审状态采用加权随机：
  // - 70% 概率：MOUSE_REVIEW_APPROVED（主干评审通过）
  // - 15% 概率：REVIEW_WITH_MOUSE_ONLY（评审仅带小白鼠）
  // - 15% 概率：其他状态（PENDING、REJECTED、WAIT_RELEASE 等）
  const mainReviewPassStatuses = [
    ReviewStatus.MOUSE_REVIEW_APPROVED,
    ReviewStatus.REVIEW_WITH_MOUSE_ONLY,
  ];
  const mainReviewOtherStatuses = [
    ReviewStatus.PENDING,
    ReviewStatus.MOUSE_REVIEW_REJECTED,
    ReviewStatus.MOUSE_WAIT_RELEASE,
    ReviewStatus.MOUSE_RELEASE_REJECTED,
    ReviewStatus.MOUSE_RELEASE_APPROVED,
    ReviewStatus.MOUSE_RELEASE_PARTIAL_APPROVED,
  ];

  /**
   * 加权随机选择主干评审状态
   * 确保大部分 MR 的主干评审结论为"通过"或"仅带小白鼠"，
   * 以便构建任务准出功能有足够的可用 MR。
   */
  const pickMainReviewStatus = (): ReviewStatus => {
    const rand = Math.random();
    if (rand < 0.70) {
      // 70% 概率：主干评审通过
      return ReviewStatus.MOUSE_REVIEW_APPROVED;
    } else if (rand < 0.85) {
      // 15% 概率：评审仅带小白鼠
      return ReviewStatus.REVIEW_WITH_MOUSE_ONLY;
    } else {
      // 15% 概率：其他状态（用于测试非通过场景）
      return mainReviewOtherStatuses[Math.floor(Math.random() * mainReviewOtherStatuses.length)];
    }
  };

  // 获取 hione_main 分支
  const hioneMainBranch = branches.find(b => b.type === BranchType.HIONE_MAIN);
  if (!hioneMainBranch) {
    throw new Error('未找到 HIONE_MAIN 分支，无法生成主干评审记录');
  }

  for (const mrRecord of mrRecords) {
    // HIONE_MAIN 分支的评审人：MR 创建人所在组的属地 SE
    const localChiefSeEmails = userLocalChiefSEMap.get(mrRecord.createdBy) || [];
    if (localChiefSeEmails.length === 0) {
      throw new Error(
        `MR ${mrRecord.id} 的创建人 ${mrRecord.createdBy} 没有配置属地SE，无法生成HIONE_MAIN评审记录。请检查责任组配置`,
      );
    }
    const selectedReviewers = localChiefSeEmails.map(email => ({ email }));

    // 【场景判断】是否为"打回后重新评审"场景（10% 概率，降低比例以提升通过 MR 数量）
    // 该场景会生成 2 条 HIONE_MAIN ReviewRecord：
    // - 历史记录：MOUSE_REVIEW_REJECTED（之前的评审被打回）
    // - 当前记录：PENDING（重新提交后待评审）
    const isRejectedAndResubmitted = Math.random() < 0.1;

    // 确定当前（最新的）ReviewRecord 状态
    const currentStatus = isRejectedAndResubmitted
      ? ReviewStatus.PENDING // 打回后重新提交，新记录状态为待评审
      : pickMainReviewStatus();

    // 【子场景：打回后重新评审】生成历史拒绝记录
    if (isRejectedAndResubmitted) {
      // 【修改】历史评审时间必须 >= 规划主干评审日期
      const plannedMainDate = mrRecord.plannedMainReviewDate || new Date();
      const historyDate = generateRandomDate(plannedMainDate, mrDateRange.end);

      // 【2026-04-29 修复】历史记录与当前记录的 createdAt 必须满足：
      //   mrRecord.createdAt < historyCreatedAt < currentCreatedAt
      // 这样 getLatestCommercialReviewPerBranch 和 validateIsLatestReview
      // 才能正确识别当前 PENDING 记录为最新，而不是历史 REJECTED 记录。
      const mrCreatedAt = mrRecord.createdAt || new Date();
      const baseTime = Math.max(mrCreatedAt.getTime() + 1000, Date.now());
      const historyCreatedAt = new Date(baseTime);
      const currentCreatedAt = new Date(baseTime + 1000);

      // 创建被打回的历史评审记录
      const historyRecord = await prisma.reviewRecord.create({
        data: {
          mrRecordId: mrRecord.id,
          branchId: hioneMainBranch.id,
          branchType: hioneMainBranch.type,
          status: ReviewStatus.MOUSE_REVIEW_REJECTED, // 历史记录状态为已拒绝
          reviewTime: historyDate,
          content: `历史评审意见（打回）：代码存在问题，不符合合入标准，建议修改后重新提交评审`,
          reviewers: {
            create: selectedReviewers.map(user => ({
              reviewerId: user.email,
            })),
          },
          createdAt: historyCreatedAt,
        },
      });
      reviewRecords.push(historyRecord);

      // 【关键】打回场景直接创建新的评审记录（PENDING），不查询和更新已有记录
      // 因为上面已经创建了历史记录，如果这里查询会找到历史记录并更新它
      const currentReviewRecord = await prisma.reviewRecord.create({
        data: {
          mrRecordId: mrRecord.id,
          branchId: hioneMainBranch.id,
          branchType: hioneMainBranch.type,
          status: currentStatus, // PENDING
          reviewTime: undefined, // 待评审，无评审时间
          content: `重新评审：代码已修改，待重新进行主干评审`,
          reviewers: {
            create: selectedReviewers.map(user => ({
              reviewerId: user.email,
            })),
          },
          createdAt: currentCreatedAt,
        },
      });
      reviewRecords.push(currentReviewRecord);
    } else {
      // 【正常场景】查询是否已存在记录，存在则更新，不存在则创建
      const existingRecord = await prisma.reviewRecord.findFirst({
        where: {
          mrRecordId: mrRecord.id,
          branchId: hioneMainBranch.id,
        },
      });

      let currentReviewRecord: ReviewRecord;
      if (existingRecord) {
        // 更新已有记录
        currentReviewRecord = await prisma.reviewRecord.update({
          where: { id: existingRecord.id },
          data: {
            status: currentStatus,
            // 【修改】评审时间必须 >= 规划主干评审日期
            reviewTime: currentStatus !== ReviewStatus.PENDING ? generateRandomDate(mrRecord.plannedMainReviewDate || new Date(), mrDateRange.end) : undefined,
            content: currentStatus === ReviewStatus.MOUSE_REVIEW_APPROVED
              ? `评审意见：代码质量符合要求，主干评审通过`
              : currentStatus === ReviewStatus.MOUSE_REVIEW_REJECTED
                ? `评审意见：代码存在问题，主干评审拒绝`
                : `评审意见：代码评审中`,
          },
        });
      } else {
        // 创建新的主干评审记录
        currentReviewRecord = await prisma.reviewRecord.create({
          data: {
            mrRecordId: mrRecord.id,
            branchId: hioneMainBranch.id,
            branchType: hioneMainBranch.type,
            status: currentStatus,
            // 【修改】评审时间必须 >= 规划主干评审日期
            reviewTime: currentStatus !== ReviewStatus.PENDING ? generateRandomDate(mrRecord.plannedMainReviewDate || new Date(), mrDateRange.end) : undefined,
            content: currentStatus === ReviewStatus.MOUSE_REVIEW_APPROVED
              ? `评审意见：代码质量符合要求，主干评审通过`
              : currentStatus === ReviewStatus.MOUSE_REVIEW_REJECTED
                ? `评审意见：代码存在问题，主干评审拒绝`
                : `评审意见：代码评审中`,
            reviewers: {
              create: selectedReviewers.map(user => ({
                reviewerId: user.email,
              })),
            },
          },
        });
      }
      reviewRecords.push(currentReviewRecord);
    }

    // 【关键】更新 MRRecord 的状态，使其与当前 HIONE_MAIN ReviewRecord 的状态保持一致
    // 注意：对于"打回后重新评审"场景，历史记录是 REJECTED，但 MRRecord 状态应为 PENDING（新的评审）
    const mrStatus = isRejectedAndResubmitted
      ? ReviewStatus.PENDING // 打回后重新提交，MR 状态为待评审
      : currentStatus; // 正常场景，MR 状态与当前评审记录一致

    // 【关键修复】同时更新内存中的 mrRecord 对象，否则后续阶段二筛选时会用到旧值
    const updatedMRRecord = await prisma.mRRecord.update({
      where: { id: mrRecord.id },
      data: {
        reviewStatus: mrStatus,
      },
    });
    // 更新数组中的对象，保持数据一致性
    const mrIndex = mrRecords.findIndex(mr => mr.id === mrRecord.id);
    if (mrIndex !== -1) {
      mrRecords[mrIndex] = updatedMRRecord;
    }

    if (isRejectedAndResubmitted) {
      console.log(`    ↳ MR ${mrRecord.id}: 主干评审打回后重新提交，生成 2 条记录（历史REJECTED + 当前PENDING），MR状态=${mrStatus}`);
    }
  }
  console.log(`  ✓ 主干评审记录生成完成，共 ${reviewRecords.length} 条`);

  // ---------------------------------------------------------
  // 【阶段二】商分评审（COMMERCIAL 分支）
  // ---------------------------------------------------------
  // 规则：
  // 1. 只有主干评审通过（MOUSE_REVIEW_APPROVED）的 MR 才能进入商分评审
  // 2. 为每个 MR 关联的所有 COMMERCIAL 分支创建对应的 ReviewRecord
  // 3. MRRecord 状态由其所有商分评审记录的状态聚合决定：
  //    - 全部 APPROVED → COMMERCIAL_REVIEW_APPROVED
  //    - 全部 REJECTED → COMMERCIAL_REVIEW_REJECTED
  //    - 其他情况（混合状态或有 PENDING）→ COMMERCIAL_REVIEW_PARTIAL_APPROVED
  // 4. 支持"重新评审"场景：某些分支可能有历史 REJECTED 记录 + 新的 PENDING 记录
  // ---------------------------------------------------------
  console.log('  → 阶段二：生成商分评审记录（COMMERCIAL）...');

  // 获取所有 COMMERCIAL 分支
  const commercialBranches = branches.filter(b => b.type === BranchType.COMMERCIAL);
  if (commercialBranches.length === 0) {
    console.warn('  ⚠ 未找到 COMMERCIAL 分支，跳过商分评审记录生成');
  } else {
    // 【关键】重新从数据库查询 MRRecords，获取最新的 reviewStatus
    // 因为阶段一更新了数据库，但内存中的 mrRecords 数组可能没有被完全更新
    const updatedMRRecords = await prisma.mRRecord.findMany({
      where: {
        id: {
          in: mrRecords.map(mr => mr.id),
        },
      },
    });

    // 筛选出主干评审已通过（MOUSE_REVIEW_APPROVED）且包含 COMMERCIAL 分支的 MR
    const mainReviewApprovedMRs = updatedMRRecords.filter(mr => {
      const hasCommercialBranch = mr.branchIds.some(branchId => {
        const branch = branches.find(b => b.id === branchId);
        return branch?.type === BranchType.COMMERCIAL;
      });
      return mr.reviewStatus === ReviewStatus.MOUSE_REVIEW_APPROVED && hasCommercialBranch;
    });

    // 约 40% 的已通过的 MR 进入商分评审
    const commercialReviewRatio = 0.4;
    const mrsForCommercialReview = mainReviewApprovedMRs.filter(() => Math.random() < commercialReviewRatio);

    // 定义 4 种测试场景，用于随机分配
    // 场景 1: 全部 PENDING
    // 场景 2: 全部 APPROVED
    // 场景 3: 混合状态（部分 APPROVED + 部分 REJECTED）→ PARTIAL_APPROVED
    // 场景 4: 有历史 REJECTED + 当前 PENDING → PARTIAL_APPROVED
    const commercialScenarios = [1, 2, 3, 4];

    for (const mrRecord of mrsForCommercialReview) {
      // 获取该 MR 关联的所有 COMMERCIAL 分支
      const mrCommercialBranches = mrRecord.branchIds
        .map(branchId => branches.find(b => b.id === branchId))
        .filter(b => b?.type === BranchType.COMMERCIAL) as ReviewBranch[];

      if (mrCommercialBranches.length === 0) continue;

      // 随机选择一个测试场景
      const scenario = commercialScenarios[Math.floor(Math.random() * commercialScenarios.length)];

      // 存储该 MR 所有商分评审记录的状态，用于计算最终 MR 状态
      const commercialStatuses: ReviewStatus[] = [];

      // 是否为"重新评审"场景（场景 4）
      const isResubmitScenario = scenario === 4;

      for (const commercialBranch of mrCommercialBranches) {
        // 【关键】评审人选择逻辑：
        // 30% 概率使用 commercialreviewse 用户（可登录的商分评审SE）
        // 70% 概率随机选择 1-3 个评审人
        const useCommercialReviewSE = Math.random() < 0.3;
        let selectedReviewers: User[];
        
        if (useCommercialReviewSE) {
          // 使用 commercialreviewse 作为评审人
          selectedReviewers = [commercialReviewSEUser];
        } else {
          // 随机选择 1-3 个评审人
          const reviewerCount = Math.floor(Math.random() * 3) + 1;
          const shuffledUsers = [...users].sort(() => 0.5 - Math.random());
          selectedReviewers = shuffledUsers.slice(0, reviewerCount);
        }

        // 根据场景确定分支的评审状态
        let branchStatus: ReviewStatus;
        let historyRecord: ReviewRecord | null = null;
        // 【2026-04-29】currentCreatedAt 在场景4中设置，确保晚于历史记录
        let currentCreatedAt: Date | undefined = undefined;

        if (scenario === 1) {
          // 场景 1: 全部 PENDING
          branchStatus = ReviewStatus.COMMERCIAL_PENDING;
        } else if (scenario === 2) {
          // 场景 2: 全部 APPROVED
          branchStatus = ReviewStatus.COMMERCIAL_REVIEW_APPROVED;
        } else if (scenario === 3) {
          // 场景 3: 混合状态（随机 APPROVED 或 REJECTED）
          branchStatus = Math.random() < 0.5 
            ? ReviewStatus.COMMERCIAL_REVIEW_APPROVED 
            : ReviewStatus.COMMERCIAL_REVIEW_REJECTED;
        } else {
          // 场景 4: 重新评审场景
          // 为该分支生成历史拒绝记录 + 新的 PENDING 记录
          // 【修改】历史评审时间必须 >= 规划商评日期
          const plannedCommercialDate = mrRecord.plannedCommercialReviewDate || new Date();
          const historyDate = generateRandomDate(plannedCommercialDate, mrDateRange.end);

          // 【历史记录】使用随机评审人（与当前记录区分开）
          const historyReviewerCount = Math.floor(Math.random() * 3) + 1;
          const historyShuffledUsers = [...users].sort(() => 0.5 - Math.random());
          const historyReviewers = historyShuffledUsers.slice(0, historyReviewerCount);

          // 【2026-04-29 修复】历史记录与当前记录的 createdAt 必须满足：
          //   mrRecord.createdAt < historyCreatedAt < currentCreatedAt
          // 这样 getLatestCommercialReviewPerBranch 和 validateIsLatestReview
          // 才能正确识别当前 PENDING 记录为最新，而不是历史 REJECTED 记录。
          const mrCreatedAt = mrRecord.createdAt || new Date();
          const baseTime = Math.max(mrCreatedAt.getTime() + 1000, Date.now());
          const historyCreatedAt = new Date(baseTime);
          currentCreatedAt = new Date(baseTime + 1000);

          // 创建历史拒绝记录
          historyRecord = await prisma.reviewRecord.create({
            data: {
              mrRecordId: mrRecord.id,
              branchId: commercialBranch.id,
              branchType: commercialBranch.type,
              status: ReviewStatus.COMMERCIAL_REVIEW_REJECTED,
              reviewTime: historyDate,
              content: `商分评审历史意见（打回）：不符合商用要求，建议修改后重新提交评审`,
              reviewers: {
                create: historyReviewers.map(user => ({
                  reviewerId: user.email,
                })),
              },
              createdAt: historyCreatedAt,
            },
          });
          reviewRecords.push(historyRecord);

          // 当前记录状态为 PENDING（重新提交后待评审）
          branchStatus = ReviewStatus.COMMERCIAL_PENDING;
        }

        // 创建当前商分评审记录
        const commercialReviewRecord = await prisma.reviewRecord.create({
          data: {
            mrRecordId: mrRecord.id,
            branchId: commercialBranch.id,
            branchType: commercialBranch.type,
            status: branchStatus,
            // 【修改】评审时间必须 >= 规划商评日期
            reviewTime: branchStatus !== ReviewStatus.COMMERCIAL_PENDING
              ? generateRandomDate(mrRecord.plannedCommercialReviewDate || new Date(), mrDateRange.end)
              : undefined,
            content: branchStatus === ReviewStatus.COMMERCIAL_REVIEW_APPROVED
              ? `商分评审意见：符合商用标准，评审通过`
              : branchStatus === ReviewStatus.COMMERCIAL_REVIEW_REJECTED
                ? `商分评审意见：不符合商用要求，评审拒绝`
                : isResubmitScenario
                  ? `重新评审：代码已修改，待重新进行商分评审`
                  : `商分评审意见：待评审`,
            reviewers: {
              create: selectedReviewers.map(user => ({
                reviewerId: user.email,
              })),
            },
            createdAt: isResubmitScenario && historyRecord ? currentCreatedAt : undefined,
          },
        });
        reviewRecords.push(commercialReviewRecord);

        // 收集该分支的当前状态（如果是重新评审场景，历史 REJECTED + 当前 PENDING 也算混合状态）
        commercialStatuses.push(branchStatus);
        if (isResubmitScenario && historyRecord) {
          commercialStatuses.push(ReviewStatus.COMMERCIAL_REVIEW_REJECTED);
        }
      }

      // 【关键】根据所有商分评审记录的状态计算 MRRecord 的最终状态
      const uniqueStatuses = Array.from(new Set(commercialStatuses));
      let finalMRStatus: ReviewStatus;

      // 获取所有有效的"终态"（排除 PENDING）
      const nonPendingStatuses = uniqueStatuses.filter(
        s => s !== ReviewStatus.COMMERCIAL_PENDING
      );

      if (uniqueStatuses.length === 1 && uniqueStatuses[0] === ReviewStatus.COMMERCIAL_REVIEW_APPROVED) {
        // 全部通过
        finalMRStatus = ReviewStatus.COMMERCIAL_REVIEW_APPROVED;
      } else if (uniqueStatuses.length === 1 && uniqueStatuses[0] === ReviewStatus.COMMERCIAL_REVIEW_REJECTED) {
        // 全部拒绝
        finalMRStatus = ReviewStatus.COMMERCIAL_REVIEW_REJECTED;
      } else if (uniqueStatuses.every(s => s === ReviewStatus.COMMERCIAL_PENDING)) {
        // 全部待评审
        finalMRStatus = ReviewStatus.COMMERCIAL_PENDING;
      } else {
        // 混合状态（有通过也有拒绝，或有待评审也有终态）→ 部分通过
        finalMRStatus = ReviewStatus.COMMERCIAL_REVIEW_PARTIAL_APPROVED;
      }

      // 更新 MRRecord 的状态
      await prisma.mRRecord.update({
        where: { id: mrRecord.id },
        data: {
          reviewStatus: finalMRStatus,
        },
      });

      // 日志输出，方便调试
      const statusSummary = mrCommercialBranches.map(b => {
        const records = reviewRecords.filter(
          r => r.mrRecordId === mrRecord.id && r.branchId === b.id
        );
        return `${b.name}(${records.map(r => r.status).join('->')})`;
      }).join(', ');

      if (scenario === 4) {
        console.log(`    ↳ MR ${mrRecord.id}: 重新评审场景，${statusSummary}，MR状态=${finalMRStatus}`);
      }
    }

    console.log(`  ✓ 商分评审记录生成完成，${mrsForCommercialReview.length} 个 MR 进入商分评审阶段`);
  }

  console.log(`✓ 评审结果数据生成完成，总计 ${reviewRecords.length} 条 ReviewRecord`);

  // ============================================================
  // 8.x 创建补丁集校验记录（PatchsetCheckRecord）
  // ============================================================
  // 业务规则：
  // - 主干评审通过（MOUSE_REVIEW_APPROVED）或仅带小白鼠（REVIEW_WITH_MOUSE_ONLY）的 MR
  //   会触发 Jenkins 补丁集校验
  // - 每次校验产生一条记录，success=true/false
  // - 为模拟真实场景，约 60% 的符合条件的 MR 生成校验记录
  // - 部分 MR 生成多条记录（模拟重跑场景）
  // ============================================================
  console.log('📝 生成补丁集校验记录数据...');
  const patchsetCheckRecords: PatchsetCheckRecord[] = [];

  // 获取所有主干评审通过或仅带小白鼠的 MR
  const mrRecordsForPatchsetCheck = await prisma.mRRecord.findMany({
    where: {
      reviewStatus: {
        in: [ReviewStatus.MOUSE_REVIEW_APPROVED, ReviewStatus.REVIEW_WITH_MOUSE_ONLY],
      },
    },
  });

  // 校验失败原因池（用于模拟 fail 场景）
  const failReasons = [
    '编译错误：缺少头文件 kernel.h',
    '编译错误：未定义的引用 symbol_xyz',
    '回归测试失败：test_memory_leak 用例超时',
    '回归测试失败：test_scheduling 断言失败',
    '静态检查失败：Coccinelle 检测到潜在空指针解引用',
    '代码格式检查失败：不符合项目编码规范',
    '构建产物校验失败：ko 文件大小异常',
    '依赖检查失败：引用了已废弃的 API 接口',
  ];

  for (const mrRecord of mrRecordsForPatchsetCheck) {
    // 70% 概率生成至少一条校验记录
    if (Math.random() > 0.3) {
      // 随机生成 1-3 条记录（模拟首次跑、重跑等场景）
      const recordCount = Math.floor(Math.random() * 3) + 1;

      for (let i = 0; i < recordCount; i++) {
        // 80% 概率通过，20% 概率失败（整体偏向通过）
        const success = Math.random() > 0.2;
        const reason = success ? null : failReasons[Math.floor(Math.random() * failReasons.length)];

        // 生成时间：在 MR 创建时间之后，最近 7 天内
        const mrCreatedAt = mrRecord.createdAt || new Date();
        const now = new Date();
        const checkTime = generateRandomDate(mrCreatedAt, now);

        const patchsetCheckRecord = await prisma.patchsetCheckRecord.create({
          data: {
            mrRecordId: mrRecord.id,
            success,
            reason,
            createdAt: checkTime,
          },
        });

        patchsetCheckRecords.push(patchsetCheckRecord);
      }
    }
  }

  console.log(`✓ 已生成 ${patchsetCheckRecords.length} 条补丁集校验记录数据`);

  // ===================================================================
  // 8.1 为 developuser 创建20条主干待评审的 MRRecord 和 ReviewRecord
  // ===================================================================
  // 【业务规则说明】
  // 1. 这20条MRRecord由 developer@example.com (developuser) 创建
  // 2. 必须包含 hione_dev 和 hione_main 分支在 branchIds 中
  // 3. otherMrUrls 中必须包含：
  //    - 至少1个商分分支（COMMERCIAL类型）的MR URL
  //    - hmcc内部分支的MR URL
  // 4. hmcc分支使用 codehub-y.huawei.com 格式的URL
  // 5. 商分分支使用 kirin-ci.hisi.huawei.com 格式的URL
  // ===================================================================
  console.log('📝 为 developuser 生成20条主干待评审的MR和评审记录...');
  const developerEmail = 'developer@example.com';
  const localChiefSEEmail = 'localchiefse@example.com';
  const hioneDevBranchForDev = branches.find(b => b.name === 'hione_dev');
  const hioneMainBranchForDev = branches.find(b => b.type === BranchType.HIONE_MAIN);
  
  // 【新增】获取 hmcc 内部分支（用于 hmcc MR URL）
  const hmccBranchForDev = branches.find(b => b.name === 'hmcc');
  // 【新增】获取所有商用分支（用于其他分支MR中的商分分支）
  const commercialBranchesForDev = branches.filter(b => b.type === BranchType.COMMERCIAL);

  if (!hioneDevBranchForDev || !hioneMainBranchForDev) {
    console.error('  ⚠ 未找到 hione_dev 或 hione_main 分支，跳过 developuser MR 生成');
  } else {
    // branchIds 仍只包含 hione_dev 和 hione_main（业务要求）
    const devBranchIds = [hioneDevBranchForDev.id, hioneMainBranchForDev.id];

    for (let i = 0; i < 20; i++) {
      const project = projects[i % projects.length];
      const arNumbers = [`AR_DEV_${String(i + 1).padStart(6, '0')}`];
      const dtsNumbers = [`DTS_DEV_${String(i + 1).padStart(6, '0')}`];
      const impactFactorOptions = ['POWER', 'PERFORMANCE', 'SECURITY', 'COMPATIBILITY', 'CONSISTENCY'];
      const selectedImpactFactors = generateRandomArray(impactFactorOptions, 1, 3) as any[];
      const mrTypeOptions = ['PERFORMANCE_OPTIMIZATION', 'POWER_OPTIMIZATION', 'FEATURE_COMPLETION', 'BUGFIX', 'OTHER'];
      const selectedMrTypes = generateRandomArray(mrTypeOptions, 1, 2) as any[];

      // 【修改】创建时间和规划日期使用与前一个月到后一个月相同的范围
      const createdAt = generateRandomDate(mrDateRange.start, mrDateRange.end);

      // 【修改】先生成规划主干评审日期（必须晚于创建时间），再生成规划商评日期（必须晚于主干评审日期）
      const mainReviewDateMin = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000);
      const plannedMainReviewDate = generateRandomDate(mainReviewDateMin, mrDateRange.end);

      const commercialReviewDateMin = new Date(plannedMainReviewDate.getTime() + 24 * 60 * 60 * 1000);
      const plannedCommercialReviewDate = generateRandomDate(commercialReviewDateMin, mrDateRange.end);

      // ===================================================================
      // 【关键修改】构建 otherMrUrls，必须包含商分分支和 hmcc 分支
      // ===================================================================
      const otherMrUrls: Record<string, string> = {};
      
      // 【新增】添加1-2个随机商分分支的MR URL到 otherMrUrls
      // 商分分支URL格式: https://kirin-ci.hisi.huawei.com/#/report/report?change_id={41位数字字母混合}
      if (commercialBranchesForDev.length > 0) {
        const commercialCount = Math.min(Math.floor(Math.random() * 2) + 1, commercialBranchesForDev.length);
        const shuffledCommercialBranches = [...commercialBranchesForDev].sort(() => 0.5 - Math.random());
        for (let j = 0; j < commercialCount; j++) {
          const commercialBranch = shuffledCommercialBranches[j];
          // 【修改】change_id改为41位数字字母混合，符合校验规则
          otherMrUrls[commercialBranch.id.toString()] = `https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${generateChangeId()}`;
        }
      }
      
      // 【新增】添加 hmcc 分支的MR URL到 otherMrUrls（如果存在hmcc分支）
      // hmcc分支URL格式: https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/{随机编号}
      if (hmccBranchForDev) {
        otherMrUrls[hmccBranchForDev.id.toString()] = `https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/${Math.floor(Math.random() * 9000) + 1000}`;
      }

      const devMrRecord = await prisma.mRRecord.create({
        data: {
          arOrDtsNumbers: [...arNumbers, ...dtsNumbers],
          projectId: project.id,
          description: `developuser主干待评审MR记录${i + 1}，由开发人员提交的代码变更`,
          // 【修改】change_id改为41位数字字母混合，符合校验规则
          mrUrl: `https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${generateChangeId()}`,
          // 【关键】otherMrUrls 现在包含商分分支和 hmcc 分支的MR链接
          otherMrUrls: Object.keys(otherMrUrls).length > 0 ? otherMrUrls : undefined,
          branchIds: devBranchIds,
          selfTestResult: '自测通过',
          problemTagIds: generateRandomArray(problemTags.map(t => t.id), 0, 3),
          createdBy: developerEmail,
          impactFactors: selectedImpactFactors,
          mrTypes: selectedMrTypes,
          performanceImpact: selectedImpactFactors.includes('PERFORMANCE') ? '无明显性能影响' : undefined,
          powerImpact: selectedImpactFactors.includes('POWER') ? '无明显功耗影响' : undefined,
          securityImpact: selectedImpactFactors.includes('SECURITY') ? '无明显安全影响' : undefined,
          compatibilityImpact: selectedImpactFactors.includes('COMPATIBILITY') ? '无明显兼容性影响' : undefined,
          consistencyImpact: selectedImpactFactors.includes('CONSISTENCY') ? '无明显一致性影响' : undefined,
          plannedCommercialReviewDate: plannedCommercialReviewDate,
          plannedMainReviewDate: plannedMainReviewDate,
          reviewStatus: ReviewStatus.PENDING,
        },
      });
      mrRecords.push(devMrRecord);

      const devReviewRecord = await prisma.reviewRecord.create({
        data: {
          mrRecordId: devMrRecord.id,
          branchId: hioneMainBranchForDev.id,
          branchType: hioneMainBranchForDev.type,
          status: ReviewStatus.PENDING,
          reviewTime: undefined,
          content: `主干评审意见：待评审（developuser提交的MR，审核人为localchiefse）`,
          reviewers: {
            create: [{ reviewerId: localChiefSEEmail }],
          },
        },
      });
      reviewRecords.push(devReviewRecord);
    }

    console.log(`✓ 已为 developuser 生成 20 条主干待评审的 MRRecord 和 ReviewRecord`);
    console.log(`  - 创建人: developer@example.com (developuser)`);
    console.log(`  - 评审状态: PENDING (主干待评审)`);
    console.log(`  - 审核人: localchiefse@example.com`);
    console.log(`  - 所属组: 与 testuser 同组（属地SE为localchiefse的责任组）`);
  }

  // 9. 创建审批记录数据（多级审批流程）
  // 【关键】只为商分评审通过的 ReviewRecord 生成 ApprovalRecord
  // 模拟多级审批场景：一次通过、先拒后过、始终拒绝、多次失败最后通过
  console.log('📝 生成审批记录数据（多级审批流程）...');
  const approvalRecords: ApprovalRecord[] = [];
  let approvalIdCounter = 1;

  // 筛选出商分评审通过的 ReviewRecord
  const approvedCommercialReviews = reviewRecords.filter(
    r => r.status === ReviewStatus.COMMERCIAL_REVIEW_APPROVED
  );

  console.log(`  → 找到 ${approvedCommercialReviews.length} 条商分评审通过的记录，准备生成审批记录`);

  // 为每个通过的商分评审记录生成 1-3 条 ApprovalRecord（模拟历史记录）
  for (const reviewRecord of approvedCommercialReviews) {
    // 查询分支及其PM Owners
    const branchWithOwners = await prisma.reviewBranch.findUnique({
      where: { id: reviewRecord.branchId },
      include: {
        pmOwners: {
          select: {
            pmOwnerId: true,
          },
        },
      },
    });
    
    const branchOwnerIds = branchWithOwners?.pmOwners?.map((pmo: any) => pmo.pmOwnerId) || [];

    // 【修改】确定生成场景（随机分配）
    // 40% 一次通过：生成1条 APPROVED
    // 20% 先拒后过：生成1条 REJECTED + 1条 APPROVED
    // 10% 始终拒绝：生成1-2条 REJECTED（没有APPROVED）
    // 5% 多次失败最后通过：生成2条 REJECTED + 1条 APPROVED
    // 25% 待审批：生成1条 PENDING（用于测试审批功能）
    const scenarioRoll = Math.random();
    let recordCount: number;
    let finalStatus: ApprovalStatus;

    if (scenarioRoll < 0.4) {
      // 场景1：一次通过（40%概率）
      recordCount = 1;
      finalStatus = ApprovalStatus.APPROVED;
    } else if (scenarioRoll < 0.6) {
      // 场景2：先拒后过（20%概率）
      recordCount = 2;
      finalStatus = ApprovalStatus.APPROVED;
    } else if (scenarioRoll < 0.7) {
      // 场景3：始终拒绝（10%概率）
      recordCount = Math.floor(Math.random() * 2) + 1; // 1-2条
      finalStatus = ApprovalStatus.REJECTED;
    } else if (scenarioRoll < 0.75) {
      // 场景4：多次失败最后通过（5%概率）
      recordCount = 3;
      finalStatus = ApprovalStatus.APPROVED;
    } else {
      // 【新增】场景5：待审批（25%概率）
      // 生成1条 PENDING 记录，用于测试审批功能
      recordCount = 1;
      finalStatus = ApprovalStatus.PENDING;
    }

    // 生成审批记录（按时间顺序，先创建的在前面）
    for (let i = 0; i < recordCount; i++) {
      const isLastRecord = i === recordCount - 1;

      // 【修改1】确定本条记录的状态
      // 历史记录（非最后一条）只能是 REJECTED，因为已通过的就直接完结了不会成为历史
      let recordStatus: ApprovalStatus;
      if (finalStatus === ApprovalStatus.REJECTED) {
        // 始终拒绝场景：所有记录都是 REJECTED（包括最后一条）
        recordStatus = ApprovalStatus.REJECTED;
      } else if (finalStatus === ApprovalStatus.PENDING) {
        // 【新增】PENDING 场景：记录保持 PENDING 状态
        recordStatus = ApprovalStatus.PENDING;
      } else {
        // 先拒后过/多次失败最后通过场景：历史记录是 REJECTED，最后一条是 APPROVED
        recordStatus = isLastRecord ? ApprovalStatus.APPROVED : ApprovalStatus.REJECTED;
      }

      // 生成审批时间（越后面的记录时间越晚）
      const baseDate = new Date();
      baseDate.setDate(baseDate.getDate() - (recordCount - i - 1) * 2); // 每条间隔2天
      const reviewTime = generateRandomDate(
        new Date(baseDate.getTime() - 86400000),
        baseDate
      );

      // 【修改2】根据记录状态决定审批人逻辑
      // 审批通过需要双方都通过，拒绝只需一方拒绝，PENDING 状态无人审批
      let architectAction: boolean;
      let ownerAction: boolean;

      if (recordStatus === ApprovalStatus.APPROVED) {
        // 【修改3】APPROVED 状态必须两个审批人都审批通过
        architectAction = true;
        ownerAction = true;
      } else if (recordStatus === ApprovalStatus.REJECTED) {
        // 【修改4】REJECTED 状态：随机决定是架构师拒绝、Owner拒绝，还是两人都拒绝
        const rejectType = Math.random();
        if (rejectType < 0.33) {
          // 只有架构师拒绝（Owner未审批）
          architectAction = true;
          ownerAction = false;
        } else if (rejectType < 0.66) {
          // 只有Owner拒绝（架构师未审批）
          architectAction = false;
          ownerAction = true;
        } else {
          // 两人都拒绝
          architectAction = true;
          ownerAction = true;
        }
      } else {
        // 【新增】PENDING 状态：无人审批，用于测试审批功能
        architectAction = false;
        ownerAction = false;
      }

      // 架构师审批信息
      let architectApproverId: string | undefined;
      let architectApproved: boolean | undefined;
      let architectComments: string | undefined;
      let architectReviewedAt: Date | undefined;

      if (architectAction) {
        architectApproverId = chiefArchitectUser.email;
        // 【修改5】根据记录状态确定审批结果
        if (recordStatus === ApprovalStatus.APPROVED) {
          // 通过状态：架构师必须通过
          architectApproved = true;
          architectComments = '架构师审批：代码质量符合要求';
        } else {
          // 拒绝状态：架构师拒绝
          architectApproved = false;
          architectComments = '架构师审批：代码存在问题，需要修改';
        }
        architectReviewedAt = reviewTime;
      }

      // Owner审批信息
      let ownerApproverId: string | undefined;
      let ownerApproved: boolean | undefined;
      let ownerComments: string | undefined;
      let ownerReviewedAt: Date | undefined;

      if (ownerAction) {
        // 优先使用我们创建的分支Owner用户
        ownerApproverId = branchOwnerIds.includes(branchOwnerUser.email)
          ? branchOwnerUser.email
          : (branchOwnerIds.length > 0 ? branchOwnerIds[0] : undefined);

        if (ownerApproverId) {
          // 【修改6】根据记录状态确定审批结果
          if (recordStatus === ApprovalStatus.APPROVED) {
            // 通过状态：Owner必须通过
            ownerApproved = true;
            ownerComments = 'Owner审批：同意合并';
          } else {
            // 拒绝状态：Owner拒绝
            ownerApproved = false;
            ownerComments = 'Owner审批：不符合合并条件';
          }
          ownerReviewedAt = reviewTime;
        }
      }

      // 【修改7】双重校验：APPROVED 状态必须确保两个审批人都已审批通过
      // 这是数据一致性的保险措施
      if (recordStatus === ApprovalStatus.APPROVED) {
        if (!architectApproved || !ownerApproved) {
          // 如果逻辑有漏洞导致不一致，强制修正
          console.warn(`    ⚠ 审批记录状态校验：APPROVED 状态需要双方都通过，自动修正`);
          architectApproverId = chiefArchitectUser.email;
          architectApproved = true;
          architectComments = '架构师审批：代码质量符合要求';
          architectReviewedAt = reviewTime;
          
          ownerApproverId = branchOwnerIds.includes(branchOwnerUser.email)
            ? branchOwnerUser.email
            : (branchOwnerIds.length > 0 ? branchOwnerIds[0] : undefined);
          if (ownerApproverId) {
            ownerApproved = true;
            ownerComments = 'Owner审批：同意合并';
            ownerReviewedAt = reviewTime;
          }
        }
      }

      // 创建审批记录
      const approvalRecord = await prisma.approvalRecord.create({
        data: {
          mrRecordId: reviewRecord.mrRecordId,
          reviewRecordId: reviewRecord.id,
          status: recordStatus,
          branchOwnerIds,
          // 架构师审批信息
          architectApproverId,
          architectApproved,
          architectComments,
          architectReviewedAt,
          // Owner审批信息
          ownerApproverId,
          ownerApproved,
          ownerComments,
          ownerReviewedAt,
          createdAt: reviewTime,
          updatedAt: reviewTime,
        },
      });
      approvalRecords.push(approvalRecord);
      approvalIdCounter++;
    }
  }

  console.log(`✓ 已生成 ${approvalRecords.length} 条审批记录数据`);
  console.log('  📊 审批场景分布：');
  console.log('     - 商分评审通过记录数:', approvedCommercialReviews.length);
  console.log('     - 生成的审批记录总数:', approvalRecords.length);

  // 10. 创建构建任务数据
  // 【修改】构建任务固定使用 hione_main 分支，关联 MR 数量提升至 5-30 个，
  // 且只关联主干评审结论为 MOUSE_REVIEW_APPROVED 或 REVIEW_WITH_MOUSE_ONLY 的 MR。
  console.log('📝 生成构建任务数据...');
  const buildTasks: BuildTask[] = [];
  const buildStatuses = Object.values(BuildStatus);
  let buildIdCounter = 1;

  // 【关键】先筛选出主干评审通过或仅带小白鼠的 MR（满足构建准出条件）
  const eligibleMRsForBuild = mrRecords.filter(mr =>
    mr.reviewStatus === ReviewStatus.MOUSE_REVIEW_APPROVED ||
    mr.reviewStatus === ReviewStatus.REVIEW_WITH_MOUSE_ONLY
  );
  console.log(`  → 符合构建准出条件的 MR 共 ${eligibleMRsForBuild.length} 个`);

  // 计算构建任务数量：每 5 个符合条件的 MR 生成 1 条构建任务
  const buildTaskCount = Math.max(20, Math.floor(eligibleMRsForBuild.length / 5));

  for (let i = 0; i < buildTaskCount; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const status = buildStatuses[Math.floor(Math.random() * buildStatuses.length)];

    const buildTask = await prisma.buildTask.upsert({
      where: { id: buildIdCounter },
      update: {},
      create: {
        branchId: hioneMainBranch.id,
        status: status,
        buildUrl: status === BuildStatus.SUCCESS ? generateBuildArchiveUrl() : undefined,
        createdBy: user.email,
      },
    });
    buildTasks.push(buildTask);
    buildIdCounter++;
  }
  console.log(`✓ 已生成 ${buildTasks.length} 条构建任务数据（均为 hione_main 分支）`);

  // 10.1 创建BuildTask和MRRecord的多对多关联
  console.log('📝 生成构建任务-MR关联数据...');
  let buildTaskMRCount = 0;

  // 先查询数据库中已存在的关联
  const existingBuildTaskMRRelations = await prisma.buildTaskMRRecord.findMany({
    select: { buildTaskId: true, mrRecordId: true }
  });
  const existingRelations = new Set(
    existingBuildTaskMRRelations.map(r => `${r.buildTaskId}-${r.mrRecordId}`)
  );

  for (let i = 0; i < buildTasks.length; i++) {
    const buildTask = buildTasks[i];
    // 【修改】每个构建任务关联 5-30 个 MR
    const mrCount = Math.floor(Math.random() * 26) + 5;

    // 从符合条件的 MR 池中随机选取（允许重复出现在不同构建任务中）
    const shuffledEligibleMRs = [...eligibleMRsForBuild].sort(() => 0.5 - Math.random());
    const selectedMRs = shuffledEligibleMRs.slice(0, Math.min(mrCount, shuffledEligibleMRs.length));

    for (const mrRecord of selectedMRs) {
      const relationKey = `${buildTask.id}-${mrRecord.id}`;

      // 检查是否已存在该关联
      if (!existingRelations.has(relationKey)) {
        await prisma.buildTaskMRRecord.create({
          data: {
            buildTaskId: buildTask.id,
            mrRecordId: mrRecord.id,
          },
        });
        existingRelations.add(relationKey);
        buildTaskMRCount++;
      }
    }
  }
  console.log(`✓ 已生成 ${buildTaskMRCount} 条构建任务-MR关联数据（每个构建任务 5-30 个 MR）`);

  // 11. 创建测试结果数据 (每10个MR生成1条测试结果，共200条)
  console.log('📝 生成测试结果数据...');
  const testResults: TestResult[] = [];
  const testStatuses = Object.values(TestStatus);
  const testTypes = ['KERNEL_FUNC', 'KERNEL_STABILITY', 'KERNEL_STABILITY', 'MICRO_PERF', 'SYSTEM_FUNC', 'SYSTEM_STABILITY', 'SYSTEM_PERF', 'COMPATIBILITY', 'SECURITY', 'COMPATIBILITY'];
  const deviceTypes = ['Phone', 'Tablet', 'PC', 'Other'];
  let testIdCounter = 1;

  for (let i = 0; i < mrRecords.length; i += 10) {
    const user = users[Math.floor(Math.random() * users.length)];
    const status = testStatuses[Math.floor(Math.random() * testStatuses.length)];
    const testType = generateRandomEnum<TestType>(TestType);
    const versionType = generateRandomEnum<BranchType>(BranchType);
    const mrRecord = mrRecords[i];

    const testResult = await prisma.testResult.upsert({
      where: { id: testIdCounter },
      update: {},
      create: {
        mrRecordId: mrRecord.id,
        testType: testType,
        versionType: versionType,
        status: status,
        testUrl: status === TestStatus.PASSED ? `https://test.example.com/test/${generateRandomString(10)}` : undefined,
        summary: `测试结果摘要：所有测试用例通过`,
        createdBy: user.email,
      },
    });
    testResults.push(testResult);
    testIdCounter++;
  }
  console.log(`✓ 已生成 ${testResults.length} 条测试结果数据`);

  // 12. 创建审计日志数据 (只生成10条)
  console.log('📝 生成审计日志数据...');
  const auditLogs: AuditLog[] = [];
  const actions = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'APPROVE', 'REJECT', 'REVIEW'];
  let auditIdCounter = 1;

  for (let i = 0; i < 10; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const action = actions[Math.floor(Math.random() * actions.length)];

    const auditLog = await prisma.auditLog.upsert({
      where: { id: auditIdCounter },
      update: {},
      create: {
        userId: user.email,
        action: action,
        details: `用户${user.username}执行了${action}操作`,
        ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    auditLogs.push(auditLog);
    auditIdCounter++;
  }
  console.log(`✓ 已生成 ${auditLogs.length} 条审计日志数据`);

  // 13. 创建评审排班数据
  console.log('📝 生成评审排班数据...');
  const reviewSchedules: any[] = [];

  // 【2026-04-09】只选择商分类型(COMMERCIAL)的活跃分支用于排班
  const scheduleCommercialBranches = branches.filter(b => b.status === BranchStatus.ACTIVE && b.type === BranchType.COMMERCIAL);
  console.log(`  → 商分分支库：${scheduleCommercialBranches.length} 个`);

  // 【关键】按角色分类获取用户，确保每个排班都有各类人员
  const schedulePmUsers = users.filter(u => u.role === Role.PROJECT_MANAGER || u.role === Role.PL);
  const schedulePlatformUsers = users.filter(u => u.role === Role.PLATFORM_PM || u.role === Role.PRODUCT_PM);
  const scheduleSeUsers = users.filter(u => u.role === Role.SE || u.role === Role.LOCAL_CHIEF_SE);
  const scheduleSecuritySeUsers = users.filter(u => u.role === Role.SECURITY_SE || u.role === Role.SE);
  const scheduleTseUsers = users.filter(u => u.role === Role.TSE || u.role === Role.TESTER);

  console.log(`  → 人员库：项目经理(${schedulePmUsers.length}), 基础平台(${schedulePlatformUsers.length}), SE(${scheduleSeUsers.length}), 安全SE(${scheduleSecuritySeUsers.length}), TSE(${scheduleTseUsers.length})`);

  // 【修改】排班日期范围：前前一个月15号 到 后后一个月15号
  const scheduleRange = getScheduleDateRange();
  const totalScheduleDays = Math.floor((scheduleRange.end.getTime() - scheduleRange.start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  console.log(`  → 排班日期范围：${scheduleRange.start.toISOString().split('T')[0]} ~ ${scheduleRange.end.toISOString().split('T')[0]}（共${totalScheduleDays}天）`);

  for (let i = 0; i < totalScheduleDays; i++) {
    const scheduleDate = new Date(scheduleRange.start);
    scheduleDate.setDate(scheduleDate.getDate() + i);
    scheduleDate.setHours(0, 0, 0, 0); // 设置为当天的开始时间

    // 检查该日期是否已存在排班记录
    const existingSchedule = await prisma.reviewSchedule.findFirst({
      where: { scheduleDate },
    });

    if (existingSchedule) {
      reviewSchedules.push(existingSchedule);
      continue; // 跳过已存在的日期
    }

    // 【2026-04-09】随机选择1-3个商分分支
    const branchCount = Math.min(Math.floor(Math.random() * 3) + 1, scheduleCommercialBranches.length);
    const shuffledBranches = [...scheduleCommercialBranches].sort(() => 0.5 - Math.random());
    const selectedBranches = shuffledBranches.slice(0, branchCount);

    // 【关键】确保每个排班都有5类人员（项目经理、基础平台、SE、安全SE、TSE）
    // 每类随机选择1-2人
    const participantsData: any[] = [];

    // 1. 项目经理（1-2人）
    const pmCount = Math.floor(Math.random() * 2) + 1;
    const selectedPMs = schedulePmUsers
      .sort(() => 0.5 - Math.random())
      .slice(0, pmCount);
    selectedPMs.forEach(user => {
      participantsData.push({ userEmail: user.email, participantType: Role.PROJECT_MANAGER });
    });

    // 2. 基础平台（1-2人）
    const platformCount = Math.floor(Math.random() * 2) + 1;
    const selectedPlatformPms = schedulePlatformUsers
      .sort(() => 0.5 - Math.random())
      .slice(0, platformCount);
    selectedPlatformPms.forEach(user => {
      participantsData.push({ userEmail: user.email, participantType: Role.PLATFORM_PM });
    });

    // 3. SE（1-2人）
    const seCount = Math.floor(Math.random() * 2) + 1;
    const selectedSEs = scheduleSeUsers
      .sort(() => 0.5 - Math.random())
      .slice(0, seCount);
    selectedSEs.forEach(user => {
      participantsData.push({ userEmail: user.email, participantType: Role.SE });
    });

    // 4. 安全SE（1-2人）
    const securitySeCount = Math.floor(Math.random() * 2) + 1;
    const selectedSecuritySEs = scheduleSecuritySeUsers
      .sort(() => 0.5 - Math.random())
      .slice(0, securitySeCount);
    selectedSecuritySEs.forEach(user => {
      participantsData.push({ userEmail: user.email, participantType: Role.SECURITY_SE });
    });

    // 5. TSE（1-2人）
    const tesCount = Math.floor(Math.random() * 2) + 1;
    const selectedTSEs = scheduleTseUsers
      .sort(() => 0.5 - Math.random())
      .slice(0, tesCount);
    selectedTSEs.forEach(user => {
      participantsData.push({ userEmail: user.email, participantType: Role.TSE });
    });

    // 6. 【新增】将 localchiefse@example.com 添加到所有排班的 SE 列中
    // 检查是否已存在，避免重复添加
    const localChiefSEEmail = 'localchiefse@example.com';
    const alreadyExists = participantsData.some(p => p.userEmail === localChiefSEEmail);
    if (!alreadyExists) {
      // participantType 使用 SE，确保显示在 SE 列，用户本身角色保持 LOCAL_CHIEF_SE 不变
      participantsData.push({ userEmail: localChiefSEEmail, participantType: Role.SE });
    }

    // 【2026-04-29 修复】同一个 email 可能在多个角色类别中被选中（如 SE 同时也在 securitySE 列表中），
    // 导致 participantsData 中出现重复 email。后端 export-version.service.ts 在创建商分评审记录时
    // 会直接将所有 participant 的 email 作为 reviewer，未去重会导致 Prisma unique constraint 冲突。
    // 因此在创建排班前去重，确保每个 email 只出现一次。
    const uniqueParticipantsMap = new Map<string, typeof participantsData[0]>();
    for (const p of participantsData) {
      if (!uniqueParticipantsMap.has(p.userEmail)) {
        uniqueParticipantsMap.set(p.userEmail, p);
      }
    }
    const uniqueParticipantsData = Array.from(uniqueParticipantsMap.values());

    // 创建排班记录
    const reviewSchedule = await prisma.reviewSchedule.create({
      data: {
        scheduleDate: scheduleDate,
        branchIds: selectedBranches.map(branch => branch.id),
        participants: {
          create: uniqueParticipantsData
        }
      },
    });

    reviewSchedules.push(reviewSchedule);
  }

  console.log(`✓ 已生成 ${reviewSchedules.length} 条评审排班数据（每条包含5类人员）`);

  // 14. 创建系统调用覆盖率数据
  console.log('📝 生成系统调用覆盖率数据...');
  const syscallCoverages: any[] = [];
  const syscallNames = ['open', 'close', 'read', 'write', 'ioctl', 'mmap', 'munmap', 'fork', 'execve', 'waitpid', 
    'socket', 'bind', 'listen', 'accept', 'connect', 'send', 'recv', 'select', 'poll', 'epoll_wait'];
  const syscallBatchId = `syscall_batch_${Date.now()}`;
  
  for (let i = 0; i < 100; i++) {
    const coverage = await prisma.compatCoverage.create({
      data: {
        coverageType: 'SYSCALL',
        syscallName: syscallNames[i % syscallNames.length],
        parameter: `param_${i % 10}`,
        parameterOption: i % 3 === 0 ? `option_${i}` : null,
        isCovered: Math.random() > 0.3,
        importBatchId: syscallBatchId,
        importedBy: users[i % users.length].email,
      },
    });
    syscallCoverages.push(coverage);
  }
  console.log(`✓ 已生成 ${syscallCoverages.length} 条系统调用覆盖率数据`);

  // 16. 创建proc/sys覆盖率数据
  console.log('📝 生成proc/sys覆盖率数据...');
  const procSysCoverages: any[] = [];
  const procSysPaths = ['/proc/cpuinfo', '/proc/meminfo', '/proc/version', '/proc/stat', '/proc/loadavg',
    '/sys/kernel/version', '/sys/devices/system/cpu', '/sys/block/sda', '/sys/class/net', '/sys/fs'];
  const procSysBatchId = `procsys_batch_${Date.now()}`;
  
  for (let i = 0; i < 50; i++) {
    const coverage = await prisma.compatCoverage.create({
      data: {
        coverageType: 'PROCSYS',
        path: procSysPaths[i % procSysPaths.length] + (i >= 10 ? `_${Math.floor(i/10)}` : ''),
        isCovered: Math.random() > 0.3,
        importBatchId: procSysBatchId,
        importedBy: users[i % users.length].email,
      },
    });
    procSysCoverages.push(coverage);
  }
  console.log(`✓ 已生成 ${procSysCoverages.length} 条proc/sys覆盖率数据`);

  // 17. 创建ldk覆盖率数据
  console.log('📝 生成ldk覆盖率数据...');
  const ldkCoverages: any[] = [];
  const ldkKapis = ['kapi_memory', 'kapi_thread', 'kapi_timer', 'kapi_mutex', 'kapi_semaphore',
    'kapi_queue', 'kapi_event', 'kapi_mailbox', 'kapi_task', 'kapi_signal'];
  const ldkBatchId = `ldk_batch_${Date.now()}`;
  
  for (let i = 0; i < 50; i++) {
    const coverage = await prisma.compatCoverage.create({
      data: {
        coverageType: 'LDK',
        kapi: ldkKapis[i % ldkKapis.length] + (i >= 10 ? `_${Math.floor(i/10)}` : ''),
        isCovered: Math.random() > 0.3,
        importBatchId: ldkBatchId,
        importedBy: users[i % users.length].email,
      },
    });
    ldkCoverages.push(coverage);
  }
  console.log(`✓ 已生成 ${ldkCoverages.length} 条ldk覆盖率数据`);

  // 生成 SyscallDetail 和 SyscallSupport 数据（CompatTestResult 的前置依赖）
  console.log('📝 生成系统调用详情和支持度数据...');
  const syscallModules = ['memory', 'storage', 'network', 'driver', 'schedule', 'power', 'dfx', 'security', 'microkernel'];
  const syscallDetailData: any[] = [];
  for (let i = 0; i < 20; i++) {
    const detail = await prisma.syscallDetail.upsert({
      where: { id: BigInt(i + 1) },
      update: {},
      create: {
        module: syscallModules[i % syscallModules.length],
        syscallName: `syscall_${syscallModules[i % syscallModules.length]}_${i + 1}`,
        parameter: `param_${i + 1}`,
        parameterDesc: `参数描述_${i + 1}`,
        parameterOption: i % 2 === 0 ? 'option_a' : 'option_b',
        moduleOwner: users[i % users.length].email,
        testCases: [`test_case_${i + 1}`],
      },
    });
    syscallDetailData.push(detail);
  }
  console.log(`✓ 已生成 ${syscallDetailData.length} 条系统调用详情数据`);

  const versions = ['5.0.0.71', '5.1.0.51', '5.2.0.31'];
  const architectures = ['arm64', 'x86_64', 'riscv64'];
  const syscallSupportData: any[] = [];
  let supportIdx = 1;
  for (const detail of syscallDetailData) {
    for (const version of versions) {
      for (const arch of architectures) {
        const support = await prisma.syscallSupport.upsert({
          where: { id: BigInt(supportIdx) },
          update: {},
          create: {
            syscallDetailId: detail.id,
            version,
            architecture: arch,
            isSupported: Math.random() > 0.2,
            supportLevel: Math.random() > 0.5 ? SupportLevel.CONSISTENT : (Math.random() > 0.5 ? SupportLevel.DIFFERENT : SupportLevel.UNSUPPORTED),
            differenceDesc: Math.random() > 0.7 ? `差异描述_${supportIdx}` : null,
            remark: Math.random() > 0.8 ? `备注_${supportIdx}` : null,
            updatedBy: users[supportIdx % users.length].email,
          },
        });
        syscallSupportData.push(support);
        supportIdx++;
      }
    }
  }
  console.log(`✓ 已生成 ${syscallSupportData.length} 条系统调用支持度数据`);

  console.log('');
  console.log('========================================');
  console.log('🎉 测试数据生成完成！');
  console.log('========================================');
  console.log('');
  console.log('数据统计：');
  console.log(`  - 用户: ${users.length} 条`);
  console.log(`  - XM用户: ${xmUsers.length} 条`);
  console.log(`  - PL用户: ${plUsers.length} 条`);
  console.log(`  - SE用户: ${seUsers.length} 条`);
  console.log(`  - 属地SE用户: ${localChiefSeUsers.length} 条`);
  console.log(`  - DEVELOPER用户: 1 条`);
  console.log(`  - PRODUCT_PM用户: 1 条`);
  console.log(`  - XM团队: ${xmTeams.length} 条`);
  console.log(`  - 责任组: ${groups.length} 条 (每个XM团队都有对应的责任组，每个责任组都有属地SE)`);
  console.log(`  - 用户-责任组关联: ${users.length} 条 (所有用户都已分配到责任组)`);
  console.log(`  - 项目: ${projects.length} 条`);
  console.log(`  - 项目成员关系: ${projectMemberCount} 条`);
  console.log(`  - 分支: ${branches.length} 条`);
  console.log(`  - 问题标签: ${problemTags.length} 条`);
  console.log(`  - MR记录: ${mrRecords.length} 条`);
  console.log(`  - 评审结果: ${reviewRecords.length} 条`);
  console.log(`  - 审批记录: ${approvalRecords.length} 条`);

  // 【新增】统计商分评审数据
  console.log('');
  console.log('📊 商分评审数据统计：');
  
  // 统计 MRRecord 中商分评审相关状态
  const commercialMRStats = await prisma.mRRecord.groupBy({
    by: ['reviewStatus'],
    where: {
      reviewStatus: {
        in: [
          ReviewStatus.COMMERCIAL_PENDING,
          ReviewStatus.COMMERCIAL_REVIEW_APPROVED,
          ReviewStatus.COMMERCIAL_REVIEW_REJECTED,
          ReviewStatus.COMMERCIAL_REVIEW_PARTIAL_APPROVED,
        ],
      },
    },
    _count: true,
  });
  
  const commercialStatuses = {
    [ReviewStatus.COMMERCIAL_PENDING]: '商分待评审',
    [ReviewStatus.COMMERCIAL_REVIEW_APPROVED]: '商分全部通过',
    [ReviewStatus.COMMERCIAL_REVIEW_REJECTED]: '商分全部拒绝',
    [ReviewStatus.COMMERCIAL_REVIEW_PARTIAL_APPROVED]: '商分部分通过',
  };
  
  let totalCommercialMRs = 0;
  for (const stat of commercialMRStats) {
    const statusName = commercialStatuses[stat.reviewStatus as keyof typeof commercialStatuses] || stat.reviewStatus;
    console.log(`  - ${statusName}: ${stat._count} 条`);
    totalCommercialMRs += stat._count;
  }
  console.log(`  总计: ${totalCommercialMRs} 个 MR 进入商分评审阶段`);
  
  // 统计 ReviewRecord 中商分评审记录
  // 【注意】ReviewRecord 的商分评审状态只有三种：PENDING、APPROVED、REJECTED
  // PARTIAL_APPROVED 状态只存在于 MRRecord 中，用于聚合多个分支的评审状态
  const commercialReviewStats = await prisma.reviewRecord.groupBy({
    by: ['status'],
    where: {
      branchType: BranchType.COMMERCIAL,
    },
    _count: true,
  });
  
  // ReviewRecord 的状态名称映射（不包含 PARTIAL_APPROVED）
  const reviewRecordStatuses = {
    [ReviewStatus.COMMERCIAL_PENDING]: '商分待评审',
    [ReviewStatus.COMMERCIAL_REVIEW_APPROVED]: '商分已通过',
    [ReviewStatus.COMMERCIAL_REVIEW_REJECTED]: '商分已拒绝',
  };
  
  console.log('');
  console.log('📋 商分评审记录详情（ReviewRecord）：');
  for (const stat of commercialReviewStats) {
    const statusName = reviewRecordStatuses[stat.status as keyof typeof reviewRecordStatuses] || stat.status;
    console.log(`  - ${statusName}: ${stat._count} 条`);
  }

  // 统计 commercialreviewse 用户作为评审人的商分评审记录数
  const commercialReviewSERecordCount = await prisma.reviewRecordReviewer.count({
    where: {
      reviewerId: commercialReviewSEUser.email,
      reviewRecord: {
        branchType: BranchType.COMMERCIAL,
      },
    },
  });
  
  console.log('');
  console.log('👤 commercialreviewse 用户评审统计：');
  console.log(`  - 用户名: commercialreviewse`);
  console.log(`  - 密码: test123456`);
  console.log(`  - 角色: COMMERCIAL_REVIEW_SE`);
  console.log(`  - 作为评审人的商分评审记录: ${commercialReviewSERecordCount} 条 (约 30%)`);

  // 【说明】商分评审测试数据已由阶段二统一生成，不再单独创建
  // 新的逻辑会自动为包含 COMMERCIAL 分支的 MR 生成对应的 ReviewRecord
  // 并正确计算 MRRecord.reviewStatus 状态（支持多分支状态聚合）

  // 14. 创建设备数据 (1001条)
  console.log('📝 生成设备数据...');
  const deviceNames = [
    'HUAWEI Mate 70',
    'HUAWEI MateBook Pro',
    'HUAWEI WATCH 5',
    'HUAWEI Nova 15',
    'HUAWEI P70',
    'HUAWEI Mate 60 Pro',
    'HUAWEI MatePad Pro',
    'HUAWEI FreeBuds Pro 3',
    'HUAWEI MateBook X',
    'HUAWEI Mate 50',
  ];

  const deviceModels = [
    'ABC-AL00',
    'ABC-W32',
    'ABD-AL00',
    'ABE-AL00',
    'ABF-AL00',
    'ABG-AL00',
    'ABH-AL00',
    'ABI-AL00',
    'ABJ-AL00',
    'ABK-AL00',
  ];

  const cpus = [
    'Kirin9210',
    'KirinX90',
    'KirinW80',
    'Kirin8000',
    'Kirin9000S',
    'Kirin9010',
    'Kirin990',
    'Kirin980',
    'Kirin970',
    'Kirin960',
  ];

  const rams = ['2G', '4G', '8G', '12G', '16G', '32G'];
  const roms = ['64G', '128G', '256G', '512G', '1T', '2T'];
  const storageDevices = [
    'THR935GFCV00YCF',
    'K9USG08U1A',
    'THGJ4FT0B88BAIR',
    'MTFDDAK256TBN',
    'SDCBNGS-256G',
  ];

  const ohosVersions = [
    'Open Harmony-5.1.0.51',
    'Open Harmony-5.0.0.32',
    'Open Harmony-4.2.0.25',
    'Open Harmony-4.1.0.18',
    'Open Harmony-4.0.0.10',
  ];

  const statuses: DeviceStatus[] = [DeviceStatus.NORMAL, DeviceStatus.FASTBOOT, DeviceStatus.RECOVERY, DeviceStatus.OFFLINE];

  function generateRandomString(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  function generateRandomIP(): string {
    return `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(
      Math.random() * 255,
    )}`;
  }

  function generateRandomAssetCode(): string {
    const prefix = String.fromCharCode(65 + Math.floor(Math.random() * 26));
    const number = Math.floor(Math.random() * 10000000000).toString().padStart(10, '0');
    return prefix + number;
  }

  const deviceCount = 1001;
  const devices: any[] = [];
  const batchSize = 100;
  const existingSNs = new Set<string>();

  // 获取已存在的SN
  const existingDevices = await prisma.device.findMany({
    select: { sn: true },
  });
  existingDevices.forEach((d) => existingSNs.add(d.sn));

  for (let i = 0; i < deviceCount; i++) {
    let sn: string;
    let attempts = 0;

    // 生成唯一的SN
    do {
      sn = generateRandomString(16);
      attempts++;
      if (attempts > 1000) {
        console.error('无法生成唯一SN，请减少数据量');
        process.exit(1);
      }
    } while (existingSNs.has(sn));

    existingSNs.add(sn);

    const device = {
      sn,
      executor: `${generateRandomIP()}/root`,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      assetCode: generateRandomAssetCode(),
      deviceName: deviceNames[Math.floor(Math.random() * deviceNames.length)],
      deviceModel: deviceModels[Math.floor(Math.random() * deviceModels.length)],
      cpu: cpus[Math.floor(Math.random() * cpus.length)],
      ram: rams[Math.floor(Math.random() * rams.length)],
      rom: roms[Math.floor(Math.random() * roms.length)],
      storageDevice: storageDevices[Math.floor(Math.random() * storageDevices.length)],
      ohosVersion: ohosVersions[Math.floor(Math.random() * ohosVersions.length)],
      internalVersion: Math.floor(Math.random() * 10000).toString(),
      batteryLevel: Math.floor(Math.random() * 101),
      remark: Math.random() > 0.7 ? `测试设备 ${i + 1}` : null,
    };

    devices.push(device);

    // 批量插入
    if (devices.length >= batchSize) {
      await prisma.device.createMany({
        data: devices,
        skipDuplicates: true,
      });
      console.log(`已插入 ${devices.length} 条设备数据，总计 ${i + 1} 条`);
      devices.length = 0;
    }
  }

  // 插入剩余数据
  if (devices.length > 0) {
    await prisma.device.createMany({
      data: devices,
      skipDuplicates: true,
    });
    console.log(`已插入最后 ${devices.length} 条设备数据`);
  }

  console.log(`✓ 已生成 ${deviceCount} 条设备数据`);

  // 统计信息
  const totalDevices = await prisma.device.count();
  console.log(`数据库中当前共有 ${totalDevices} 条设备数据`);

  const statusStats = await prisma.device.groupBy({
    by: ['status'],
    _count: true,
  });
  console.log('\n按状态统计:');
  statusStats.forEach((stat) => {
    console.log(`${stat.status}: ${stat._count} 条`);
  });

  // 15. 生成个人任务数据（参考 simulate-*.ts 的数据结构）
  console.log('📝 生成个人任务数据...');
  const personalTaskCount = 100;
  const personalTasks: any[] = [];
  const personalStatuses = ['CREATED', 'PENDING', 'QUEUED', 'SCHEDULED', 'RUNNING', 'COMPLETED', 'FAILED', 'TERMINATED', 'CANCELLED', 'ERROR'];
  
  // 从数据库中重新获取设备数据（这样会有id字段）
  const devicesFromDb = await prisma.device.findMany({
    select: {
      id: true,
      sn: true,
      executor: true,
      deviceName: true,
      deviceModel: true,
      ohosVersion: true,
    },
  });

  // 测试类型定义（参考 simulate-*.ts）
  const personalTestTypesConfig = {
    functional: [
      { type: 'KERNEL_FUNC_MEMORY', name: '内核功能-内存管理测试', level1: '功能测试' },
      { type: 'KERNEL_FUNC_SCHEDULE', name: '内核功能-进程调度测试', level1: '功能测试' },
      { type: 'KERNEL_FUNC_STORAGE', name: '内核功能-存储测试', level1: '功能测试' },
      { type: 'KERNEL_FUNC_DRIVER', name: '内核功能-设备驱动测试', level1: '功能测试' },
    ],
    performance: [
      { type: 'MICRO_PERF_HMBENCHMARK', name: '微观性能-HMBenchmark测试', level1: '性能测试' },
      { type: 'MICRO_PERF_FIO', name: '微观性能-FIO测试', level1: '性能测试' },
      { type: 'MICRO_PERF_LMBENCH', name: '微观性能-lmbench测试', level1: '性能测试' },
      { type: 'SYSTEM_PERF_STATIC', name: '整机性能-静态性能模型', level1: '性能测试' },
    ],
    stability: [
      { type: 'KERNEL_STABILITY_STORAGE', name: '存储一致性压测', level1: '稳定性测试' },
    ],
  };

  for (let i = 0; i < personalTaskCount; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const status = personalStatuses[Math.floor(Math.random() * personalStatuses.length)];

    // 根据任务类型选择测试服务（参考 simulate-*.ts 的结构）
    const testServices: Record<string, any> = {};
    const allTestTypes = [...personalTestTypesConfig.functional, ...personalTestTypesConfig.performance, ...personalTestTypesConfig.stability];
    
    // 每个任务只保留一个测试服务状态
    const selectedType = allTestTypes[Math.floor(Math.random() * allTestTypes.length)];
    
    // 测试服务状态与任务状态对应
    const isCompleted = status === 'COMPLETED';
    const isFailed = status === 'FAILED' || status === 'ERROR';
    const isPassed = Math.random() > 0.15; // 85%通过概率
    
    // 根据任务状态映射到测试服务状态
    let serviceStatus: string;
    let passedCount = 0;
    let failedCount = 0;
    
    if (isCompleted) {
      serviceStatus = 'COMPLETED';
      passedCount = isPassed ? 1 : 0;
      failedCount = isPassed ? 0 : 1;
    } else if (isFailed) {
      serviceStatus = 'ERROR';
      failedCount = 1;
    } else if (status === 'RUNNING') {
      serviceStatus = 'EXECUTING';
    } else if (status === 'PENDING' || status === 'QUEUED' || status === 'SCHEDULED') {
      serviceStatus = 'WAITING';
    } else if (status === 'CANCELLED' || status === 'TERMINATED') {
      serviceStatus = 'TERMINATED';
    } else {
      serviceStatus = 'NOT_EXECUTED';
    }
    
    testServices[selectedType.type] = {
      status: serviceStatus,
      passed: passedCount,
      failed: failedCount,
      total: 1,
      level1: selectedType.level1,
      level2: selectedType.type,
    };
    const selectedTypes = [selectedType];

    const createdAt = generateRandomDate(new Date(2024, 0, 1), new Date());
    const completedAt = status === 'COMPLETED' ? new Date(createdAt.getTime() + Math.random() * 86400000) : null;
    // 随机选择一个设备
    const selectedDevice = devicesFromDb[Math.floor(Math.random() * devicesFromDb.length)];

    const personalTask = await prisma.taskStatus.upsert({
      where: { taskId: `PERSONAL-${String(i + 1).padStart(5, '0')}` },
      update: {},
      create: {
        taskId: `PERSONAL-${String(i + 1).padStart(5, '0')}`,
        taskName: `个人测试任务-${i + 1}`,
        creatorId: user.email,
        creatorName: user.username,
        taskSource: 'PERSONAL',
        createdBy: user.email,
        createdAt: createdAt,
        currentDuration: completedAt ? Math.floor((completedAt.getTime() - createdAt.getTime()) / 1000) : null,
        testServices: testServices,
        testType: (selectedTypes.length > 0 ? selectedTypes[0].type : 'KERNEL_FUNC_MEMORY') as TestType,
        status: status as any,
        completedAt: completedAt,
        cancelledAt: status === 'CANCELLED' ? new Date(createdAt.getTime() + Math.random() * 86400000) : null,
        tasklogLinks: status === 'COMPLETED' ? [`https://log.example.com/personal/${i + 1}`] : [],
        taskreportLinks: status === 'COMPLETED' ? [`https://report.example.com/personal/${i + 1}`] : [],
        // 设备信息存储在forwarder字段中
        forwarder: {
          deviceSn: selectedDevice.sn,
          deviceId: selectedDevice.id.toString(),
          deviceIp: selectedDevice.executor,
          deviceName: selectedDevice.deviceName,
          deviceModel: selectedDevice.deviceModel,
          ohosVersion: selectedDevice.ohosVersion,
        },
        deviceIdArray: [selectedDevice.id],
      },
    });
    personalTasks.push(personalTask);
  }
  console.log(`✓ 已生成 ${personalTasks.length} 条个人任务数据`);

  // 16. 生成版本任务数据（参考 simulate-*.ts 的数据结构）
  console.log('📝 生成版本任务数据...');
  const versionTaskCount = 100;
  const versionTasks: any[] = [];
  const versionStatuses = ['CREATED', 'PENDING', 'QUEUED', 'SCHEDULED', 'RUNNING', 'COMPLETED', 'FAILED', 'TERMINATED', 'CANCELLED', 'ERROR'];
  const versionTypes = ['HMDEV', 'HMCC', 'TRUNKXBS', 'XBS0830', 'XBS0212', 'COMMERCIAL_6_0', 'COMMERCIAL_6_1'];

  // 版本任务的测试类型（参考 simulate-*.ts）
  const versionTestTypes = [
    { type: 'KERNEL_FUNC_MEMORY', name: '内核功能-内存管理测试', level1: '功能测试' },
    { type: 'KERNEL_FUNC_SCHEDULE', name: '内核功能-进程调度测试', level1: '功能测试' },
    { type: 'KERNEL_FUNC_STORAGE', name: '内核功能-存储测试', level1: '功能测试' },
    { type: 'MICRO_PERF_HMBENCHMARK', name: '微观性能-HMBenchmark测试', level1: '性能测试' },
    { type: 'MICRO_PERF_FIO', name: '微观性能-FIO测试', level1: '性能测试' },
    { type: 'MICRO_PERF_LMBENCH', name: '微观性能-lmbench测试', level1: '性能测试' },
    { type: 'KERNEL_STABILITY_STORAGE', name: '存储一致性压测', level1: '稳定性测试' },
  ];

  for (let i = 0; i < versionTaskCount; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const status = versionStatuses[Math.floor(Math.random() * versionStatuses.length)];
    const versionType = versionTypes[Math.floor(Math.random() * versionTypes.length)];

    // 生成测试服务数据（参考 simulate-*.ts 的结构）
    const testServices: Record<string, any> = {};
    
    // 每个任务只保留一个测试服务状态
    const selectedTestType = versionTestTypes[Math.floor(Math.random() * versionTestTypes.length)];
    
    // 测试服务状态与任务状态对应
    const isCompleted = status === 'COMPLETED';
    const isFailed = status === 'FAILED' || status === 'ERROR';
    const isPassed = Math.random() > 0.1; // 90%通过概率
    
    // 根据任务状态映射到测试服务状态
    let serviceStatus: string;
    let passedCount = 0;
    let failedCount = 0;
    
    if (isCompleted) {
      serviceStatus = 'COMPLETED';
      passedCount = isPassed ? 1 : 0;
      failedCount = isPassed ? 0 : 1;
    } else if (isFailed) {
      serviceStatus = 'ERROR';
      failedCount = 1;
    } else if (status === 'RUNNING') {
      serviceStatus = 'EXECUTING';
    } else if (status === 'PENDING' || status === 'QUEUED' || status === 'SCHEDULED') {
      serviceStatus = 'WAITING';
    } else if (status === 'CANCELLED' || status === 'TERMINATED') {
      serviceStatus = 'TERMINATED';
    } else {
      serviceStatus = 'NOT_EXECUTED';
    }
    
    testServices[selectedTestType.type] = {
      status: serviceStatus,
      passed: passedCount,
      failed: failedCount,
      total: 1,
      level1: selectedTestType.level1,
      level2: selectedTestType.type,
    };
    
    const selectedTestTypes = [selectedTestType];

    // 生成测试结果数据
    const testResults: Record<string, string> = {};
    selectedTestTypes.forEach(tc => {
      if (status === 'COMPLETED') {
        testResults[tc.type] = Math.random() > 0.1 ? 'SUCCESS' : 'FAILED';
      } else if (status === 'FAILED') {
        testResults[tc.type] = 'FAILED';
      } else {
        testResults[tc.type] = 'RUNNING';
      }
    });

    const scheduleDate = generateRandomDate(new Date(2024, 0, 1), new Date());
    const createdAt = scheduleDate;
    const startedAt = status !== 'SCHEDULED' ? new Date(scheduleDate.getTime() + Math.random() * 86400000) : null;
    const completedAt = status === 'COMPLETED' || status === 'FAILED' ? new Date(scheduleDate.getTime() + Math.random() * 86400000 * 2) : null;

    const versionTask = await prisma.taskStatus.upsert({
      where: { taskId: `VERSION-${scheduleDate.toISOString().split('T')[0].replace(/-/g, '')}-${String(i + 1).padStart(3, '0')}` },
      update: {},
      create: {
        taskId: `VERSION-${scheduleDate.toISOString().split('T')[0].replace(/-/g, '')}-${String(i + 1).padStart(3, '0')}`,
        versionAlias: `v${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 10)}`,
        versionType: versionType as any,
        createdBy: user.email,
        taskSource: 'VERSION',
        scheduleDate: scheduleDate,
        createdAt: createdAt,
        testStrategy: {
          testItems: selectedTestTypes.map(t => t.type),
          priority: Math.random() > 0.5 ? 'HIGH' : 'NORMAL',
        },
        testServices: testServices,
        status: status as any,
        startedAt: startedAt,
        completedAt: completedAt,
        testResults: testResults,
        testType: (selectedTestTypes.length > 0 ? selectedTestTypes[0].type : 'KERNEL_FUNC_MEMORY') as TestType,
      },
    });
    versionTasks.push(versionTask);
  }
  console.log(`✓ 已生成 ${versionTasks.length} 条版本任务数据`);

  // 17. 生成基础测试结果数据 (BaseTestResult)
  console.log('📝 生成基础测试结果数据...');
  
  // 获取现有的 TestCase ID 列表（两个生成步骤共用）
  const existingTestCases = await prisma.testCase.findMany({
    select: { id: true },
    take: 1000,
  });
  let testCaseIds = existingTestCases.map(tc => tc.id);
  
  // 如果没有 TestCase，创建一些
  if (testCaseIds.length === 0) {
    console.log('  创建测试用例数据...');
    
    // 存储一致性测试用例 - 多级目录结构
    const storageTestCases = [
      { name: '元数据一致性-属性校验', suiteName: 'kernel-stability-storage/metadata/properties', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '元数据一致性-权限验证', suiteName: 'kernel-stability-storage/metadata/permissions', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '元数据一致性-时间戳', suiteName: 'kernel-stability-storage/metadata/timestamps', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '数据完整性-写入读取', suiteName: 'kernel-stability-storage/data-integrity/write-read', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '数据完整性-校验和', suiteName: 'kernel-stability-storage/data-integrity/checksum', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '数据完整性-损坏检测', suiteName: 'kernel-stability-storage/data-integrity/corruption', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '文件系统-fsck一致性', suiteName: 'kernel-stability-storage/filesystem/fsck', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '文件系统-日志恢复', suiteName: 'kernel-stability-storage/filesystem/journal', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '文件系统-挂载卸载', suiteName: 'kernel-stability-storage/filesystem/mount', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '压力测试-大文件写入', suiteName: 'kernel-stability-storage/stress/large-file', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '压力测试-并发写入', suiteName: 'kernel-stability-storage/stress/concurrent', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '压力测试-随机IO', suiteName: 'kernel-stability-storage/stress/random-io', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '压力测试-连续写入', suiteName: 'kernel-stability-storage/stress/sequential', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '异常掉电-强制断电', suiteName: 'kernel-stability-storage/power-loss/forced', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '异常掉电-系统崩溃', suiteName: 'kernel-stability-storage/power-loss/crash', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '异常掉电-IO中断', suiteName: 'kernel-stability-storage/power-loss/io-interrupt', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '长时间运行-24小时', suiteName: 'kernel-stability-storage/long-running/24h', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '长时间运行-7天', suiteName: 'kernel-stability-storage/long-running/7days', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '长时间运行-高负载', suiteName: 'kernel-stability-storage/long-running/high-load', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '多设备-主从同步', suiteName: 'kernel-stability-storage/multi-device/master-slave', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '多设备-集群一致性', suiteName: 'kernel-stability-storage/multi-device/cluster', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '多设备-故障切换', suiteName: 'kernel-stability-storage/multi-device/failover', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '恢复测试-数据回滚', suiteName: 'kernel-stability-storage/recovery/rollback', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '恢复测试-快照恢复', suiteName: 'kernel-stability-storage/recovery/snapshot', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '边界条件-磁盘满', suiteName: 'kernel-stability-storage/boundary/disk-full', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '边界条件-文件数量上限', suiteName: 'kernel-stability-storage/boundary/file-count', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '边界条件-文件大小限制', suiteName: 'kernel-stability-storage/boundary/file-size', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '边界条件-路径深度', suiteName: 'kernel-stability-storage/boundary/path-depth', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
      { name: '边界条件-特殊字符', suiteName: 'kernel-stability-storage/boundary/special-chars', testType: 'KERNEL_STABILITY_STORAGE' as TestType },
    ];
    
    for (const tcData of storageTestCases) {
      const tc = await prisma.testCase.create({
        data: {
          name: tcData.name,
          suiteName: tcData.suiteName,
          prefix: tcData.suiteName.split('/')[0],
          testType: tcData.testType,
          level: 'P0',
          owner: 'team_kernel',
          auto: true,
        },
      });
      testCaseIds.push(tc.id);
    }
    console.log(`  已创建 ${testCaseIds.length} 个存储一致性测试用例`);
    
    // 再创建一些其他类型的测试用例
    for (let i = 0; i < 50; i++) {
      const suiteNames = [
        'kernel-func-memory/basic',
        'kernel-func-memory/advanced',
        'kernel-perf-static/benchmark',
        'kernel-perf-dynamic/runtime',
      ];
      const suiteName = suiteNames[Math.floor(i / 12.5)];
      const tc = await prisma.testCase.create({
        data: {
          name: `测试用例-${i + 1}`,
          suiteName: suiteName,
          prefix: suiteName.split('/')[0],
          testType: 'KERNEL_FUNC_MEMORY' as TestType,
          level: 'P0',
          owner: 'team_kernel',
        },
      });
      testCaseIds.push(tc.id);
    }
    console.log(`  已创建 ${testCaseIds.length} 个测试用例`);
  }

  // 生成 CompatTestResult 数据（依赖 SyscallSupport、TestCase、Device）
  console.log('📝 生成兼容性测试结果数据...');
  const compatTestResults: any[] = [];
  const allTestResultTypes = [TestResultType.PASS, TestResultType.FAIL, TestResultType.TIMEOUT, TestResultType.UNEXECUTED, TestResultType.PANIC, TestResultType.FSCK, TestResultType.CONSISTENCY];
  const testCaseData = await prisma.testCase.findMany({ take: 10 });
  const deviceData = await prisma.device.findMany({ take: 10 });

  if (syscallSupportData.length > 0 && testCaseData.length > 0 && deviceData.length > 0) {
    for (let i = 0; i < 30; i++) {
      const support = syscallSupportData[i % syscallSupportData.length];
      const tc = testCaseData[i % testCaseData.length];
      const dev = deviceData[i % deviceData.length];
      const assignee = i % 3 === 0 ? users[i % users.length].email : null;
      const result = await prisma.compatTestResult.create({
        data: {
          syscallSupportId: support.id,
          testCaseId: tc.id,
          deviceId: dev.id,
          assigneeId: assignee,
          actualResult: allTestResultTypes[i % allTestResultTypes.length],
          expectResult: i % 2 === 0 ? TestResultType.PASS : TestResultType.FAIL,
          logContent: i % 3 === 0 ? `测试日志内容_${i + 1}\n详细执行日志行1\n详细执行日志行2` : null,
          conclusion: i % 4 === 0 ? `分析结论_${i + 1}: 测试${allTestResultTypes[i % allTestResultTypes.length] === TestResultType.PASS ? '通过' : '未通过'}` : null,
        },
      });
      compatTestResults.push(result);
    }
    console.log(`✓ 已生成 ${compatTestResults.length} 条兼容性测试结果数据`);
  } else {
    console.log('⚠ 跳过兼容性测试结果数据生成（缺少前置依赖数据：SyscallSupport/TestCase/Device）');
  }
  
  // 检查是否已有数据，如果有则清理后重新生成
  const existingBaseTestResults = await prisma.baseTestResult.count();
  if (existingBaseTestResults > 0) {
    console.log(`⚠ 已存在 ${existingBaseTestResults} 条基础测试结果数据，将清理后重新生成`);
    await prisma.baseTestResult.deleteMany({});
  }
    const baseTestResultCount = 500;
    const baseTestResults: any[] = [];
    const baseTestResultStatuses = ['PASS', 'FAIL', 'TIMEOUT', 'UNEXECUTED'];
    const issueTypes = ['TESTCASE', 'VERSION', 'ENVIRONMENT', 'PANIC', 'FSCK', 'CONSISTENCY'];
    const testCases = [
      '存储一致性压测-元数据一致性',
      '存储一致性压测-数据完整性',
      '存储一致性压测-文件系统fsck',
      '存储一致性压测-压力测试',
      '存储一致性压测-并发写入',
      '存储一致性压测-异常掉电',
      '存储一致性压测-长时间运行',
      '存储一致性压测-多设备测试',
      '存储一致性压测-恢复测试',
      '存储一致性压测-边界条件',
      '内核功能测试-基础功能',
      '内核功能测试-高级功能',
      '内核性能测试-静态性能模型',
      '内核性能测试-动态性能模型',
    ];

    for (let i = 0; i < baseTestResultCount; i++) {
      const task = [...personalTasks, ...versionTasks][Math.floor(Math.random() * (personalTasks.length + versionTasks.length))];
      const device = devices[Math.floor(Math.random() * devices.length)];
      const result = baseTestResultStatuses[Math.floor(Math.random() * baseTestResultStatuses.length)];
      const testcase = testCases[Math.floor(Math.random() * testCases.length)];
      const createdAt = generateRandomDate(new Date(2024, 0, 1), new Date());
      
      // 确保 deviceSn 存在
      const deviceSn = device.deviceSn || device.sn || `SN${Math.random().toString(36).substring(2, 18).toUpperCase()}`;
      
      // 根据测试结果决定 issueType
      let issueType: string | null = null;
      if (result === 'FAIL') {
        // 稳定性测试：随机分配 PANIC/FSCK/CONSISTENCY
        if (testcase.includes('存储一致性压测')) {
          const stabilityIssues = ['PANIC', 'FSCK', 'CONSISTENCY'];
          issueType = stabilityIssues[Math.floor(Math.random() * stabilityIssues.length)];
        } else {
          // 其他测试：随机分配 TESTCASE/VERSION/ENVIRONMENT
          const otherIssues = ['TESTCASE', 'VERSION', 'ENVIRONMENT'];
          issueType = otherIssues[Math.floor(Math.random() * otherIssues.length)];
        }
      }
      
      // 根据测试用例名称映射到 ModuleType
      let moduleType: string = 'FUNCTION';
      if (testcase.includes('性能')) {
        moduleType = 'BENCHMARK';
      } else if (testcase.includes('压测') || testcase.includes('稳定性')) {
        moduleType = 'LONGSTRESS';
      } else if (testcase.includes('整机')) {
        moduleType = 'SYSTEM';
      } else if (testcase.includes('XTS') || testcase.includes('兼容')) {
        moduleType = 'XTS';
      }

      const baseTestResult = await prisma.baseTestResult.create({
        data: {
          id: BigInt(1776687919260000 + i),
          task: task.id,
          version: task.versionAlias || 'v1.0.0',
          deviceType: device.deviceModel || 'Unknown',
          sn: deviceSn,
          testcaseId: testCaseIds[Math.floor(Math.random() * testCaseIds.length)],
          testsuite: testcase.split('-')[0],
          testcase: testcase,
          log: `http://logs.example.com/${task.taskId}/${testcase}/${i}.log`,
          startTime: createdAt,
          testTime: Math.floor(Math.random() * 300) + 10,
          poweroffTimes: testcase.includes('异常掉电') ? Math.floor(Math.random() * 5) : 0,
          result: result as any,
          conclusion: result === 'PASS' ? '测试通过' : (result === 'FAIL' ? `测试失败: ${issueType || '未知问题'}` : result),
          issueType: issueType as any,
          dts: `DTS_${Math.floor(Math.random() * 10000)}`,
          module: moduleType as any,
        },
      });
      baseTestResults.push(baseTestResult);
    }
    console.log(`✓ 已生成 ${baseTestResults.length} 条基础测试结果数据`);

  // 18. 生成性能测试结果数据 (PerformanceTestResult)
  console.log('📝 生成性能测试结果数据...');
  
  // 检查是否已有数据
  const existingPerfTestResults = await prisma.performanceTestResult.count();
  if (existingPerfTestResults > 0) {
    console.log(`✓ 已存在 ${existingPerfTestResults} 条性能测试结果数据，跳过生成`);
  } else {
    const perfTestResultCount = 200;
    const perfTestResults: any[] = [];
    const perfTestCases = [
    '整机性能-静态性能模型',
    '整机性能-动态性能模型',
    '内核性能-内存带宽',
    '内核性能-IO吞吐',
    '存储性能-顺序读写',
    '存储性能-随机读写',
    '网络性能-带宽测试',
    '网络性能-延迟测试',
  ];
  const units = ['MB/s', 'ops/s', 'ms', 'GB/s', 'IOPS', 'Mbps'];

  for (let i = 0; i < perfTestResultCount; i++) {
    const task = [...personalTasks, ...versionTasks][Math.floor(Math.random() * (personalTasks.length + versionTasks.length))];
    const device = devices[Math.floor(Math.random() * devices.length)];
    const testcase = perfTestCases[Math.floor(Math.random() * perfTestCases.length)];
    const unit = units[Math.floor(Math.random() * units.length)];
    
    // 确保 deviceSn 存在
    const deviceSn = device.deviceSn || device.sn || `SN${Math.random().toString(36).substring(2, 18).toUpperCase()}`;
    
    // 生成基线值和实测值
    const baselineValue = Math.floor(Math.random() * 1000) + 100;
    const value = baselineValue * (0.8 + Math.random() * 0.4); // 实测值在基线值的 80%-120% 之间
    const result = value >= baselineValue * 0.9 ? 'PASS' : 'FAIL'; // 实测值 >= 90% 基线值则通过
    
    // 性能测试统一使用 BENCHMARK 模块类型
    const moduleType = 'BENCHMARK';

    const perfTestResult = await prisma.performanceTestResult.create({
      data: {
        id: BigInt(1776687919270000 + i),
        task: task.id,
        version: task.versionAlias || 'v1.0.0',
        deviceType: device.deviceModel || 'Unknown',
        sn: deviceSn,
        testcaseId: testCaseIds[Math.floor(Math.random() * testCaseIds.length)],
        testcase: testcase,
        result: result as any,
        baselineValue: baselineValue,
        value: Math.round(value * 100) / 100,
        unit: unit,
        module: moduleType as any,
      },
    });
    perfTestResults.push(perfTestResult);
  }
  console.log(`✓ 已生成 ${perfTestResults.length} 条性能测试结果数据`);
  }

  // 19. 生成准出版本数据
  console.log('📝 生成准出版本数据...');
  const exportVersionCount = 150;
  const exportVersions: any[] = [];

  // 准出状态分布：全部准出 60%, 部分准出 25%, 全部拒绝 15%
  const getRandomExportStatus = () => {
    const rand = Math.random();
    if (rand < 0.6) return 'ALL_ALLOWED';
    if (rand < 0.85) return 'PARTIAL_ALLOWED';
    return 'ALL_REJECTED';
  };

  // 分支类型分布（准出版本仅支持 HIONE_MAIN 和 COMMERCIAL）
  const branchTypes = ['HIONE_MAIN', 'COMMERCIAL'];

  // 获取可用于主干准出的 MR（MOUSE_REVIEW_APPROVED 或 REVIEW_WITH_MOUSE_ONLY）
  const mainExportMRs = await prisma.mRRecord.findMany({
    where: {
      reviewStatus: {
        in: ['MOUSE_REVIEW_APPROVED', 'REVIEW_WITH_MOUSE_ONLY'],
      },
    },
    take: 200,
  });

  // 获取可用于商分准出的 MR（COMMERCIAL_REVIEW_APPROVED）
  const commercialExportMRs = await prisma.mRRecord.findMany({
    where: {
      reviewStatus: 'COMMERCIAL_REVIEW_APPROVED',
    },
    take: 100,
  });

  console.log(`  - 找到 ${mainExportMRs.length} 个可用于主干准出的 MR`);
  console.log(`  - 找到 ${commercialExportMRs.length} 个可用于商分准出的 MR`);

  // 获取评审人列表
  const reviewers = await prisma.user.findMany({
    where: {
      role: {
        in: ['SE', 'LOCAL_CHIEF_SE', 'CHIEF_ARCHITECT'],
      },
    },
    take: 20,
  });

  // 生成准出版本数据
  for (let i = 0; i < exportVersionCount; i++) {
    const branchType = branchTypes[Math.floor(Math.random() * branchTypes.length)];
    const isCommercial = branchType === 'COMMERCIAL';
    const exportStatus = getRandomExportStatus();

    // 选择对应的 MR 列表
    const availableMRs = isCommercial ? commercialExportMRs : mainExportMRs;
    if (availableMRs.length === 0) continue;

    // 随机选择 3-10 个 MR
    const mrCount = Math.floor(Math.random() * 8) + 3;
    const selectedMRs: typeof availableMRs = [];
    for (let j = 0; j < mrCount && j < availableMRs.length; j++) {
      const mr = availableMRs[Math.floor(Math.random() * availableMRs.length)];
      if (!selectedMRs.find((m) => m.id === mr.id)) {
        selectedMRs.push(mr);
      }
    }

    if (selectedMRs.length === 0) continue;

    // 确定准出和拒绝的 MR
    let allowedMRs: typeof selectedMRs = [];
    let rejectedMRs: typeof selectedMRs = [];

    if (exportStatus === 'ALL_ALLOWED') {
      allowedMRs = selectedMRs;
    } else if (exportStatus === 'ALL_REJECTED') {
      rejectedMRs = selectedMRs;
    } else {
      // 部分准出：随机分配
      const splitIndex = Math.floor(Math.random() * (selectedMRs.length - 1)) + 1;
      allowedMRs = selectedMRs.slice(0, splitIndex);
      rejectedMRs = selectedMRs.slice(splitIndex);
    }

    // 生成创建时间（最近30天）
    const createdAt = generateRandomDate(
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      new Date(),
    );

    // 随机选择评审人
    const reviewer = reviewers[Math.floor(Math.random() * reviewers.length)];
    
    // 选择一个BuildTask并创建对应的版本任务
    const selectedBuildTask = buildTasks.length > 0 ? buildTasks[i % buildTasks.length] : null;
    
    // 为这个ExportVersion创建对应的版本任务（TaskStatus）
    const versionTaskId = `VERSION-EXPORT-${createdAt.toISOString().split('T')[0].replace(/-/g, '')}-${String(i + 1).padStart(3, '0')}`;
    const testTypes = ['KERNEL_FUNC_MEMORY', 'MICRO_PERF_LMBENCH', 'KERNEL_STABILITY_STORAGE'];
    const selectedTestType = testTypes[Math.floor(Math.random() * testTypes.length)];
    
    let createdTaskId: string | null = null;
    if (selectedBuildTask) {
      const versionTask = await prisma.taskStatus.upsert({
        where: { taskId: versionTaskId },
        update: {},
        create: {
          taskId: versionTaskId,
          versionAlias: `v${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 10)}`,
          versionType: 'HMDEV' as any,
          createdBy: reviewer?.email || 'admin@example.com',
          taskSource: 'VERSION',
          scheduleDate: createdAt,
          createdAt: createdAt,
          constructionId: selectedBuildTask.id.toString(),
          testType: selectedTestType as any,
          status: 'COMPLETED' as any,
          startedAt: createdAt,
          completedAt: new Date(createdAt.getTime() + Math.random() * 86400000),
        },
      });
      createdTaskId = versionTask.taskId;
      
      // 为这个任务创建BaseTestResult数据
      const baseTestResultCount = Math.floor(Math.random() * 10) + 5; // 5-15条测试结果
      for (let j = 0; j < baseTestResultCount; j++) {
        const result = Math.random() > 0.2 ? 'PASS' : 'FAIL';
        const testcase = ['存储一致性压测-元数据一致性', '内核功能测试-基础功能', '微观性能-lmbench'][j % 3];
        const device = devices[Math.floor(Math.random() * devices.length)];
        const deviceSn = device.deviceSn || device.sn;
        
        await prisma.baseTestResult.upsert({
          where: { id: BigInt(1886687919260000 + i * 100 + j) },
          update: {},
          create: {
            id: BigInt(1886687919260000 + i * 100 + j),
            task: versionTask.id,
            version: versionTask.versionAlias || 'v1.0.0',
            deviceType: device.deviceModel || 'Unknown',
            sn: deviceSn,
            testcaseId: testCaseIds[Math.floor(Math.random() * testCaseIds.length)],
            testsuite: testcase.split('-')[0],
            testcase: testcase,
            log: `http://logs.example.com/${versionTask.taskId}/${testcase}/${j}.log`,
            startTime: createdAt,
            testTime: Math.floor(Math.random() * 300) + 10,
            poweroffTimes: 0,
            result: result as any,
            conclusion: Math.random() < 0.3 ? null : (result === 'PASS' ? '测试通过' : '测试失败: TESTCASE'),
            module: 'FUNCTION' as any,
          },
        });
      }
    }

    // 生成评审意见
    const reviewComments =
      exportStatus === 'ALL_ALLOWED'
        ? '评审通过，代码质量良好，可以准出'
        : exportStatus === 'PARTIAL_ALLOWED'
        ? '部分功能通过评审，建议优化后再次提交'
        : '评审未通过，存在重大问题需要修复';

    // 生成随机备注信息
    const remarkOptions = [
      '本次准出包含性能优化相关改动',
      '修复了多个关键Bug，提升系统稳定性',
      '新增功能模块，需关注兼容性',
      '常规版本迭代，无重大变更',
      '安全补丁更新，建议优先部署',
      '功耗优化版本，已通过全量测试',
      '内存管理优化，降低内存占用',
      null, // 30%概率为空
    ];
    const remark = remarkOptions[Math.floor(Math.random() * remarkOptions.length)];

    // 创建准出版本
    const exportVersion = await prisma.exportVersion.create({
      data: {
        buildTaskId: selectedBuildTask?.id || null,
        branchType: branchType as any,
        exportStatus: exportStatus as any,
        versionTime: createdAt, // 版本日期（使用创建时间作为版本日期）
        versionLink: `https://version.example.com/export/${createdAt.getTime()}_${i}`,
        remark,
        reviewedBy: reviewer?.email,
        reviewComments: reviewer ? reviewComments : null,
        reviewedAt: reviewer ? new Date(createdAt.getTime() + Math.random() * 86400000) : null,
        createdAt,
      },
    });

    // 创建 ExportVersionMRRecord 关联
    const mrRelations = [
      ...allowedMRs.map((mr) => ({
        exportVersionId: exportVersion.id,
        mrRecordId: mr.id,
        allowExport: true,
      })),
      ...rejectedMRs.map((mr) => ({
        exportVersionId: exportVersion.id,
        mrRecordId: mr.id,
        allowExport: false,
      })),
    ];

    await prisma.exportVersionMRRecord.createMany({
      data: mrRelations,
    });

    // 更新 MR 状态（模拟真实业务逻辑）
    if (!isCommercial) {
      // 主干准出：更新 MR 状态
      for (const mr of allowedMRs) {
        const newStatus =
          exportStatus === 'ALL_ALLOWED'
            ? 'MOUSE_RELEASE_APPROVED'
            : exportStatus === 'PARTIAL_ALLOWED'
            ? 'MOUSE_RELEASE_PARTIAL_APPROVED'
            : 'MOUSE_RELEASE_REJECTED';

        await prisma.mRRecord.update({
          where: { id: mr.id },
          data: { reviewStatus: newStatus as any },
        });

        // REVIEW_WITH_MOUSE_ONLY 不创建商分评审记录
        if (mr.reviewStatus !== 'REVIEW_WITH_MOUSE_ONLY' && exportStatus !== 'ALL_REJECTED') {
          // 创建商分评审记录（简化处理，直接使用 plannedCommercialReviewDate）
          const schedule = await prisma.reviewSchedule.findFirst({
            where: {
              scheduleDate: mr.plannedCommercialReviewDate,
            },
            include: { participants: true },
          });

          if (schedule && mr.branchIds && mr.branchIds.length > 0) {
            // 【修复】只筛选出 COMMERCIAL 类型的分支来创建商分评审记录
            // 避免将 hione_dev、hione_main 等非商业版分支的 branchType 硬编码为 'COMMERCIAL'
            const commercialBranchIds = mr.branchIds.filter((branchId: bigint) => {
              const branch = branches.find((b: ReviewBranch) => b.id === branchId);
              return branch?.type === BranchType.COMMERCIAL;
            });

            for (const branchId of commercialBranchIds.slice(0, 1)) {
              const reviewRecord = await prisma.reviewRecord.create({
                data: {
                  mrRecordId: mr.id,
                  branchId: branchId,
                  branchType: BranchType.COMMERCIAL,
                  status: 'COMMERCIAL_PENDING',
                  reviewTime: mr.plannedCommercialReviewDate,
                },
              });

              // 创建评审人关联
              for (const participant of schedule.participants.slice(0, 3)) {
                try {
                  await prisma.reviewRecordReviewer.create({
                    data: {
                      reviewRecordId: reviewRecord.id,
                      reviewerId: participant.userEmail,
                    },
                  });
                } catch (error: any) {
                  // 如果已存在则忽略
                  if (error.code !== 'P2002') {
                    throw error;
                  }
                }
              }
            }
          }
        }
      }

      for (const mr of rejectedMRs) {
        await prisma.mRRecord.update({
          where: { id: mr.id },
          data: { reviewStatus: 'MOUSE_RELEASE_REJECTED' as any },
        });
      }
    } else {
      // 商分准出：更新 MR 状态并创建 ApprovalRecord
      for (const mr of allowedMRs) {
        const newStatus =
          exportStatus === 'ALL_ALLOWED'
            ? 'COMMERCIAL_MOUSE_RELEASE_APPROVED'
            : exportStatus === 'PARTIAL_ALLOWED'
            ? 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED'
            : 'COMMERCIAL_MOUSE_RELEASE_REJECTED';

        await prisma.mRRecord.update({
          where: { id: mr.id },
          data: { reviewStatus: newStatus as any },
        });

        // 创建 ApprovalRecord
        if (exportStatus !== 'ALL_REJECTED') {
          const commercialReview = await prisma.reviewRecord.findFirst({
            where: {
              mrRecordId: mr.id,
              branchType: 'COMMERCIAL',
            },
            include: {
              ReviewBranch: {
                include: {
                  pmOwners: true,
                },
              },
            },
          });

          if (commercialReview) {
            const approvers =
              commercialReview.ReviewBranch?.pmOwners.map((o) => o.pmOwnerId) || [];

            if (approvers.length > 0) {
              await prisma.approvalRecord.create({
                data: {
                  mrRecordId: mr.id,
                  reviewRecordId: commercialReview.id,
                  status: 'PENDING',
                  branchOwnerIds: approvers,
                },
              });
            }
          }
        }
      }

      for (const mr of rejectedMRs) {
        await prisma.mRRecord.update({
          where: { id: mr.id },
          data: { reviewStatus: 'COMMERCIAL_MOUSE_RELEASE_REJECTED' as any },
        });
      }
    }

    exportVersions.push(exportVersion);

    if ((i + 1) % 30 === 0) {
      console.log(`  - 已生成 ${i + 1}/${exportVersionCount} 条准出版本数据`);
    }
  }

  console.log(`✓ 已生成 ${exportVersions.length} 条准出版本数据`);

  // ==================== 生成Version表数据 ====================
  console.log('\n开始生成Version表数据...');

  // 基于Issue表的R版本生成Version数据
  const versionData = [
    {
      id: 1,
      version: '版本demo1.0',
      versionType: 'sProdRNoName' as const,
      isActive: true,
      remark: '第一个演示版本，用于功能验证和测试',
    },
    {
      id: 2,
      version: '版本demo2.0',
      versionType: 'sProdRNoName' as const,
      isActive: true,
      remark: '第二个演示版本，新增性能优化功能',
    },
    {
      id: 3,
      version: '版本demo3.0',
      versionType: 'sProdRNoName' as const,
      isActive: false,
      remark: '第三个演示版本，已归档',
    },
  ];

  // 插入Version数据
  for (const version of versionData) {
    await prisma.version.upsert({
      where: { id: version.id },
      update: {
        version: version.version,
        versionType: version.versionType,
        isActive: version.isActive,
        remark: version.remark,
      },
      create: {
        id: version.id,
        version: version.version,
        versionType: version.versionType,
        isActive: version.isActive,
        remark: version.remark,
      },
    });
  }

  console.log(`✓ 已生成 ${versionData.length} 条Version数据`);

  // ==================== 生成问题单数据 ====================
  console.log('\n开始生成问题单数据...');

  // 问题单配置
  const issueDomains = ['STORAGE', 'PERFORMANCE', 'STABILITY', 'FUNCTION', 'COMPATIBILITY', 'RELIABILITY', 'SECURITY', 'OTHER'] as const;
  const issueSeverities = ['严重', '一般', '提示'];
  const issueStatuses = ['开发人员实施修改', '测试中', '已解决', '待验证'];
  const issueVersionIds = [1, 2, 3]; // Version表的ID
  const issueTagOptions = ['内存', '泄漏', '数据库', '连接池', '编译', '版本冲突', '网络', '超时', '升级', '数据丢失', '自提单', '功能', 'DFX', '覆盖率', '安全', '漏洞', '一致性', '校验', 'PC', '界面', '同步', '冲突', '花粉', '反馈', '快照', '红蓝', '对抗', '功耗', '发热', '东湖', '需求', '测试', '三方', '兼容性'];
  const issueDescriptions = [
    '系统在高并发场景下出现性能问题',
    '数据库连接异常导致服务不稳定',
    '第三方库版本冲突导致编译失败',
    '网络连接超时导致请求失败',
    '升级过程中出现数据问题',
    '功能模块存在缺陷',
    '测试覆盖率不足',
    '安全漏洞导致数据风险',
    '数据一致性问题',
    '界面显示异常',
    '同步功能异常',
    '功耗异常',
    '兼容性问题',
    '稳定性测试失败',
    '性能优化未达预期',
  ];
  const issueImpactScopes = [
    '影响所有用户',
    '影响核心服务',
    '影响部分用户',
    '影响特定功能',
    '影响测试质量',
    '影响系统稳定性',
    '影响用户体验',
    '影响数据安全',
    '影响构建流程',
    '影响同步功能',
  ];
  const issueRootCauses = [
    '代码逻辑错误',
    '配置不合理',
    '依赖版本不兼容',
    '资源管理不当',
    '测试用例不完整',
    '安全机制存在缺陷',
    '并发控制不当',
    '缓存策略不合理',
    '接口设计问题',
    '性能优化不足',
  ];

  // 生成100条数据,时间截至到今天
  const issueStartDate = new Date('2026-01-01');
  const issueEndDate = new Date(); // 今天
  const issueTotalDays = Math.floor((issueEndDate.getTime() - issueStartDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  let issueIndex = 1;
  const issues: any[] = [];
  const totalIssues = 100; // 总共100条数据

  for (let i = 0; i < totalIssues; i++) {
    // 随机选择一个日期
    const randomDay = Math.floor(Math.random() * issueTotalDays);
    const currentDate = new Date(issueStartDate.getTime() + randomDay * 1000 * 60 * 60 * 24);
    const plannedResolutionTime = new Date(currentDate.toISOString().split('T')[0] + 'T00:00:00.000Z');

    // 随机选择2-3个标签
    const tagCount = Math.floor(Math.random() * 2) + 2;
    const selectedTags: string[] = [];
    for (let j = 0; j < tagCount; j++) {
      const randomTag = issueTagOptions[Math.floor(Math.random() * issueTagOptions.length)];
      if (!selectedTags.includes(randomTag)) {
        selectedTags.push(randomTag);
      }
    }

    // 随机选择严重程度枚举值
    const severityValues = ['HINT', 'GENERAL', 'SEVERE', 'FATAL'] as const;
    const severity = severityValues[Math.floor(Math.random() * severityValues.length)];

    issues.push({
      issueNumber: `TS${String(issueIndex).padStart(4, '0')}`,
      description: `测试问题${issueIndex}：${issueDescriptions[Math.floor(Math.random() * issueDescriptions.length)]}`,
      domain: issueDomains[Math.floor(Math.random() * issueDomains.length)] as any,
      severity: severity as any,
      tags: selectedTags,
      status: issueStatuses[Math.floor(Math.random() * issueStatuses.length)],
      bVersion: '',
      assignee: {
        connect: { email: users[Math.floor(Math.random() * users.length)].email }
      },
      pl: {
        connect: { email: users[Math.floor(Math.random() * users.length)].email }
      },
      xm: {
        connect: { email: users[Math.floor(Math.random() * users.length)].email }
      },
      plannedResolutionTime,
      criticalType: Math.random() < 0.2 ? 'PERFORMANCE_POWER' : Math.random() < 0.5 ? 'TWO_D' : 'STABILITY',
      impactScope: issueImpactScopes[Math.floor(Math.random() * issueImpactScopes.length)],
      rootCause: issueRootCauses[Math.floor(Math.random() * issueRootCauses.length)],
      version: {
        connect: { id: issueVersionIds[Math.floor(Math.random() * issueVersionIds.length)] }
      },
      // 新增字段：影响版本和群组关联
      affectedVersions: [], // 空数组表示未设置影响版本
      // family字段可选，暂不设置（后续可通过Mock接口生成）
    });

    issueIndex++;
  }

  // 插入问题单数据
  for (let i = 0; i < issues.length; i++) {
    await prisma.issue.upsert({
      where: { issueNumber: issues[i].issueNumber },
      update: issues[i],
      create: issues[i],
    });

    if ((i + 1) % 100 === 0) {
      console.log(`  - 已插入 ${i + 1}/${issues.length} 条问题单数据`);
    }
  }

  console.log(`✓ 已生成 ${issues.length} 条问题单数据`);

  // ============================================
  // 生成IssueGroup Mock数据
  // ============================================
  console.log('📝 生成IssueGroup Mock数据...');
  
  // 获取已创建的Issue列表
  const createdIssues = await prisma.issue.findMany({
    select: { id: true, issueNumber: true },
  });
  
  // 获取Version列表用于problemVersion
  const allVersions = await prisma.version.findMany({
    where: { isActive: true },
    select: { version: true },
  });
  
  if (allVersions.length === 0) {
    console.log('⚠️  未找到激活的Version，跳过IssueGroup生成');
  } else if (createdIssues.length < 20) {
    console.log('⚠️  Issue数量不足20条，跳过IssueGroup生成');
  } else {
    const versionStrings = allVersions.map(v => v.version);
    
    // ============================================
    // 新逻辑：按影响版本组合分组，确保相同影响版本的问题单分配到同一familyId
    // familyId为String类型，使用父单issueNumber或自身issueNumber
    // Issue.family关联到IssueGroup.id（BigInt主键）
    // ============================================
    
    // 1. 创建几组不同的影响版本组合（每组2-3个版本）
    const affectedVersionsGroups: string[][] = [];
    const groupCount = 10; // 创建10个不同的版本组合
    
    for (let i = 0; i < groupCount; i++) {
      // 随机选择2-3个版本组成一个组合
      const count = Math.floor(Math.random() * 2) + 2; // 2-3个版本
      const shuffled = [...versionStrings].sort(() => 0.5 - Math.random());
      const groupVersions = shuffled.slice(0, count).sort(); // 排序确保一致性
      affectedVersionsGroups.push(groupVersions);
    }
    
    console.log(`✓ 已创建 ${affectedVersionsGroups.length} 个影响版本组合`);
    
    // 2. 为每个影响版本组合创建IssueGroup，并分配familyId
    const createdIssueGroups: any[] = [];
    const issueIndexMap = new Map<string, string>(); // 记录每个版本组合对应的familyId（String）
    let usedIssueCount = 0; // 已使用的Issue数量
    
    for (let groupIndex = 0; groupIndex < affectedVersionsGroups.length; groupIndex++) {
      const versionsGroup = affectedVersionsGroups[groupIndex];
      const versionsKey = versionsGroup.join(','); // 用逗号连接作为唯一标识
      
      // 为这个版本组合创建2-3个IssueGroup记录（对应2-3个问题单）
      const issueCountForGroup = Math.floor(Math.random() * 2) + 2; // 2-3个问题单
      
      // 使用第一个issue作为该组的"父单"，其familyId使用自身的issueNumber
      const firstIssueIndex = usedIssueCount;
      const firstIssue = createdIssues[firstIssueIndex];
      const familyIdForGroup = firstIssue.issueNumber; // familyId为String类型
      
      for (let j = 0; j < issueCountForGroup; j++) {
        const issueIndex = usedIssueCount + j; // 使用累加的Issue索引
        if (issueIndex >= createdIssues.length) break;
        
        const issue = createdIssues[issueIndex];
        const problemVersion = versionsGroup[Math.floor(Math.random() * versionsGroup.length)];
        
        // 随机决定是否设置可选字段（30%概率设为null）
        const reviewConclusion = Math.random() > 0.3 
          ? ['通过', '不通过', '待定'][Math.floor(Math.random() * 3)] 
          : null;
        const reviewTime = Math.random() > 0.3 ? new Date() : null;
        const isWarning = Math.random() > 0.5 ? Math.random() > 0.5 : null;
        const legacyIssue = Math.random() > 0.5 ? '遗留问题描述示例' : null;
        
        const issueGroup = await prisma.issueGroup.upsert({
          where: { issueNumber: issue.issueNumber },
          update: {
            problemVersion,
            reviewConclusion,
            reviewTime,
            isWarning,
            legacyIssue,
          },
          create: {
            familyId: familyIdForGroup,
            issueNumber: issue.issueNumber,
            problemVersion,
            reviewConclusion,
            reviewTime,
            isWarning,
            legacyIssue,
            operationRecords: [],
          },
        });
        
        createdIssueGroups.push(issueGroup);
      }
      
      // 更新已使用的Issue数量
      usedIssueCount += issueCountForGroup;
      
      // 记录这个版本组合对应的familyId
      issueIndexMap.set(versionsKey, familyIdForGroup);
    }
    
    console.log(`✓ 已生成 ${createdIssueGroups.length} 条IssueGroup数据`);
    
    // 3. 更新Issue表：设置affectedVersions和family字段
    console.log('📝 更新Issue表的affectedVersions和family字段...');
    let updatedIssueCount = 0;
    
    for (let groupIndex = 0; groupIndex < affectedVersionsGroups.length; groupIndex++) {
      const versionsGroup = affectedVersionsGroups[groupIndex];
      const versionsKey = versionsGroup.join(',');
      const familyId = issueIndexMap.get(versionsKey);
      
      if (!familyId) continue;
      
      // 找到属于这个版本组合的所有IssueGroup
      const groupsForThisVersion = createdIssueGroups.filter(g => g.familyId === familyId);
      
      for (const issueGroup of groupsForThisVersion) {
        const issue = createdIssues.find(i => i.issueNumber === issueGroup.issueNumber);
        if (!issue) continue;
        
        await prisma.issue.update({
          where: { id: issue.id },
          data: {
            affectedVersions: versionsGroup,
            family: issueGroup.id, // 关联到IssueGroup.id（BigInt主键）
          },
        });
        
        updatedIssueCount++;
      }
    }
    
    console.log(`✓ 已更新 ${updatedIssueCount} 条Issue的affectedVersions和family字段`);
    
    // 统计信息
    const issuesWithAffectedVersions = await prisma.issue.count({
      where: {
        affectedVersions: { isEmpty: false },
      },
    });
    const issuesWithFamily = await prisma.issue.count({
      where: { family: { not: null } },
    });
    
    console.log('\nIssueGroup统计:');
    console.log(`  - 总IssueGroup数: ${createdIssueGroups.length}`);
    console.log(`  - 有影响版本的Issue数: ${issuesWithAffectedVersions}`);
    console.log(`  - 有群组关联的Issue数: ${issuesWithFamily}`);
  }

  // 按版本统计问题单
  const issueVersionStats = await prisma.issue.groupBy({
    by: ['versionId'],
    _count: true,
  });
  console.log('\n按版本统计:');
  issueVersionStats.forEach((stat) => {
    console.log(`  - 版本ID ${stat.versionId}: ${stat._count} 条`);
  });

  // 按严重程度统计问题单
  const issueSeverityStats = await prisma.issue.groupBy({
    by: ['severity'],
    _count: true,
  });
  console.log('\n按严重程度统计:');
  issueSeverityStats.forEach((stat) => {
    console.log(`  - ${stat.severity}: ${stat._count} 条`);
  });

  // 按激活状态统计Version
  const versionStats = await prisma.version.groupBy({
    by: ['isActive'],
    _count: true,
  });
  console.log('\n按激活状态统计Version:');
  versionStats.forEach((stat) => {
    console.log(`  - ${stat.isActive ? '激活' : '非激活'}: ${stat._count} 条`);
  });

  // 按准出状态统计
  const exportStatusStats = await prisma.exportVersion.groupBy({
    by: ['exportStatus'],
    _count: true,
  });
  console.log('\n按准出状态统计:');
  exportStatusStats.forEach((stat) => {
    const percentage = ((stat._count / exportVersions.length) * 100).toFixed(1);
    console.log(`  - ${stat.exportStatus}: ${stat._count} 条 (${percentage}%)`);
  });

  // 按分支类型统计
  const branchStats = await prisma.exportVersion.groupBy({
    by: ['branchType'],
    _count: true,
  });
  console.log('\n按分支类型统计:');
  branchStats.forEach((stat) => {
    console.log(`  - ${stat.branchType}: ${stat._count} 条`);
  });

  // 最终统计信息
  console.log('');
  console.log('📊 最终数据统计:');
  console.log(`  - 设备: ${totalDevices} 条`);
  console.log(`  - 个人任务: ${personalTasks.length} 条`);
  console.log(`  - 版本任务: ${versionTasks.length} 条`);
  console.log(`  - 问题单: ${issues.length} 条`);

  // 18. 生成测试类型层级结构数据
  console.log('📝 生成测试类型层级结构数据...');

  const testCategoryData = [
    { code: 'FUNCTION', name: '功能测试', sortOrder: 1 },
    { code: 'PERFORMANCE', name: '性能测试', sortOrder: 2 },
    { code: 'STABILITY', name: '稳定性测试', sortOrder: 3 },
    { code: 'COMPATIBILITY', name: '兼容性测试', sortOrder: 4 },
    { code: 'RELIABILITY', name: '可靠性测试', sortOrder: 5 },
    { code: 'SECURITY', name: '安全测试', sortOrder: 6 },
  ];

  const testSubCategoryData = [
    { categoryCode: 'FUNCTION', testType: 'KERNEL_FUNC_MEMORY', code: 'KERNEL_FUNC', name: '内核功能', items: ['内存', '存储', '网络', '驱动&驱动框架', '调度', '功耗', 'DFX', '安全', '微核'], sortOrder: 1 },
    { categoryCode: 'FUNCTION', testType: 'SYSTEM_FUNC_GENERAL', code: 'SYSTEM_FUNC', name: '整机功能', items: [], sortOrder: 2 },
    { categoryCode: 'PERFORMANCE', testType: 'MICRO_PERF_HMBENCHMARK', code: 'MICRO_PERF', name: '微观性能', items: ['hmbenchmark', 'musl-benchmark', 'lmbench', 'netperf', 'fio', 'fs-mark', 'iozone', 'iperf', 'libmicro', 'sysbench', 'rt-tests', 'mimalloc-bench-master', 'libc-bench', '虚拟化微观性能'], sortOrder: 1 },
    { categoryCode: 'PERFORMANCE', testType: 'SYSTEM_PERF_STORAGE_AGING', code: 'SYSTEM_PERF', name: '整机性能', items: ['存储老化模型', '长时重载模型', '动态性能模型', '静态性能模型', '内存底噪模型', '降负载模型', '动态功耗模型'], sortOrder: 2 },
    { categoryCode: 'STABILITY', testType: 'KERNEL_STABILITY_STORAGE', code: 'KERNEL_STABILITY', name: '内核压测', items: ['存储一致性压测', '全量白盒压测', '内存专项压测', '网络专项压测', '驱动&驱动框架压测', '调度专项压测', '文件系统压测'], sortOrder: 1 },
    { categoryCode: 'STABILITY', testType: 'SYSTEM_STABILITY_KINGKONG', code: 'SYSTEM_STABILITY', name: '整机压测', items: ['kingkong', 'MTBF', '开关机', '休眠唤醒'], sortOrder: 2 },
    { categoryCode: 'COMPATIBILITY', testType: 'COMPAT_OPEN_SOURCE_XTS', code: 'COMPAT_OPEN_SOURCE', name: '开源兼容测试', items: ['XTS', 'libc-test', 'VTS-ltp'], sortOrder: 1 },
    { categoryCode: 'COMPATIBILITY', testType: 'HMKCTS_MEMORY', code: 'HMKCTS', name: 'HM-KCTS', items: ['内存', '存储', '网络', '驱动&驱动框架', '调度', '功耗', 'DFX', '安全', '微核'], sortOrder: 2 },
    { categoryCode: 'COMPATIBILITY', testType: 'APP_COMPAT_DONGHU', code: 'APP_COMPAT', name: '应用兼容性', items: ['东湖黑花闪测试'], sortOrder: 3 },
    { categoryCode: 'RELIABILITY', testType: 'RHONGMENG_GENERAL', code: 'RHONGMENG', name: 'rHongmeng', items: [], sortOrder: 1 },
    { categoryCode: 'SECURITY', testType: 'SYZKALLER_HM_FUZZ_TEST', code: 'SYZKALLER', name: 'syzkaller', items: ['hm-fuzz-test', 'hm-syzkaller'], sortOrder: 1 },
    { categoryCode: 'SECURITY', testType: 'DT_FUZZ_GENERAL', code: 'DT_FUZZ', name: 'dt-fuzz', items: [], sortOrder: 2 },
    { categoryCode: 'SECURITY', testType: 'TRINITY_GENERAL', code: 'TRINITY', name: 'trinity', items: [], sortOrder: 3 },
    { categoryCode: 'SECURITY', testType: 'COCCINELLE_GENERAL', code: 'COCCINELLE', name: 'coccinelle', items: [], sortOrder: 4 },
  ];

  // 创建一级分类
  const categoryMap = new Map<string, bigint>();
  for (const cat of testCategoryData) {
    const record = await prisma.testCategory.upsert({
      where: { code: cat.code },
      update: { name: cat.name, sortOrder: cat.sortOrder },
      create: { code: cat.code, name: cat.name, sortOrder: cat.sortOrder },
    });
    categoryMap.set(cat.code, record.id);
  }
  console.log(`  ✓ 已生成 ${testCategoryData.length} 条测试类型一级分类`);

  // 创建二级分类（含 items JSON 字段）
  for (const sub of testSubCategoryData) {
    const categoryId = categoryMap.get(sub.categoryCode);
    if (!categoryId) {
      console.error(`  ⚠ 未找到一级分类: ${sub.categoryCode}`);
      continue;
    }
    await prisma.testSubCategory.upsert({
      where: { code: sub.code },
      update: { categoryId, testType: sub.testType as any, name: sub.name, items: sub.items as any, sortOrder: sub.sortOrder },
      create: { categoryId, testType: sub.testType as any, code: sub.code, name: sub.name, items: sub.items as any, sortOrder: sub.sortOrder },
    });
  }
  console.log(`  ✓ 已生成 ${testSubCategoryData.length} 条测试类型二级分类`);
  console.log(`✓ 测试类型层级结构数据生成完成`);
  console.log('');

  // 19. 清理节点数据（用户需从前端手动添加）
  console.log('📝 清理节点数据...');
  
  await prisma.nodeLoadHistory.deleteMany({});
  await prisma.node.deleteMany({});
  console.log('  ✓ 已清理节点数据（用户需从前端手动添加）');

  console.log('总计数据:', users.length + xmUsers.length + plUsers.length + seUsers.length + 1 + 1 + xmTeams.length + groups.length + projects.length + projectMemberCount + branches.length +
              problemTags.length + mrRecords.length + reviewRecords.length + approvalRecords.length +
              buildTasks.length + testResults.length + auditLogs.length + reviewSchedules.length + totalDevices + personalTasks.length + versionTasks.length + exportVersions.length + issues.length + syscallDetailData.length + syscallSupportData.length + compatTestResults.length, '条');
  console.log('');
  console.log('📝 注意: AIAgentTask 表数据不再由 seed 生成，运行 reset-db.sh 时会保留原有数据');
}

main()
  .catch((e) => {
    console.error('❌ 生成测试数据失败:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

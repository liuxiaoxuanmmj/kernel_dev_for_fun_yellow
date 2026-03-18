import { PrismaClient, User, Project, ReviewBranch, MRRecord, ReviewRecord, ApprovalRecord, BuildTask, TestResult, AuditLog } from '../generated/prisma';
import { Role, BranchType, BranchStatus, ProjectStatus, ApprovalStatus, BuildStatus, ReviewStatus, TestStatus } from '../generated/prisma';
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

// 生成64位十六进制数字
const generate64HexDigits = (): string => {
  const hexChars = '0123456789abcdef';
  let result = '';
  for (let i = 0; i < 64; i++) {
    result += hexChars.charAt(Math.floor(Math.random() * hexChars.length));
  }
  return result;
};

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
  
  for (let i = 0; i < 50; i++) {
    const role = roles[i % roles.length];
    const userId = generateUserId(i);
    const email = `user${i + 1}@example.com`;
    // 使用email作为主键进行upsert
    const user = await prisma.user.upsert({
      where: { email: email },
      update: {
        id: userId, // id可以更新
        username: randomChineseName(),
        role: role,
      },
      create: {
        email: email, // email是主键
        id: userId,   // id是普通唯一字段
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
      id: 'testuser', // id可以更新
      username: 'TEST001',
      password: hashedPassword,
      role: Role.ADMINISTRATOR,
    },
    create: {
      email: 'testuser@example.com', // email是主键
      id: 'testuser',                 // id是普通唯一字段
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
    const userId = generateUserId(50 + i);
    const xmUser = await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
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
  
  // 2.3 生成3个XM团队
  const xmTeams: any[] = [];
  const teamNames = ['重明集验团队', '鸿蒙终端团队', '解决方案团队'];
  
  for (let i = 0; i < 3; i++) {
    const xmTeam = await prisma.xMTeam.upsert({
      where: { name: teamNames[i] },
      update: {
        xmId: xmUsers[i].email,
        active: true,
        description: `${teamNames[i]}的描述信息`,
      },
      create: {
        name: teamNames[i],
        xmId: xmUsers[i].email,
        active: true,
        description: `${teamNames[i]}的描述信息`,
      },
    });
    xmTeams.push(xmTeam);
  }
  
  console.log(`✓ 已生成 ${xmTeams.length} 个XM团队`);
  console.log(`✓ 其中3个XM用户已分配为团队XM，2个XM用户未分配`);

  // 2.5 生成12个PL用户
  console.log('📝 生成PL用户数据...');
  const plUsers: User[] = [];
  for (let i = 0; i < 12; i++) {
    const userId = generateUserId(55 + i);
    const plUser = await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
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
    const userId = generateUserId(67 + i);
    const seUser = await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
        username: randomChineseName(),
        password: `password_${generateRandomString(10)}`,
        email: `seuser${i + 1}@example.com`,
        role: Role.SE,
      },
    });
    seUsers.push(seUser);
  }
  
  console.log(`✓ 已生成 ${seUsers.length} 个SE角色用户`);
  
  // 2.7 生成9个责任组（每个XM团队下3个）
  console.log('📝 生成责任组数据...');
  const groups: any[] = [];
  const groupConfigs = [
    // 北京XM团队的责任组
    { name: '北京性能组', xmteamIndex: 0, plIndex: 0, seIndex: 0, description: '北京XM团队性能优化责任组' },
    { name: '北京维护组', xmteamIndex: 0, plIndex: 1, seIndex: 1, description: '北京XM团队维护责任组' },
    { name: '北京架构组', xmteamIndex: 0, plIndex: 2, seIndex: 2, description: '北京XM团队架构责任组' },
    // 上海XM团队的责任组
    { name: '上海安全组', xmteamIndex: 1, plIndex: 3, seIndex: 3, description: '上海XM团队安全责任组' },
    { name: '上海网络组', xmteamIndex: 1, plIndex: 4, seIndex: 4, description: '上海XM团队网络责任组' },
    { name: '上海存储组', xmteamIndex: 1, plIndex: 5, seIndex: 5, description: '上海XM团队存储责任组' },
    // 深圳XM团队的责任组
    { name: '深圳性能组', xmteamIndex: 2, plIndex: 6, seIndex: 6, description: '深圳XM团队性能优化责任组' },
    { name: '深圳架构组', xmteamIndex: 2, plIndex: 7, seIndex: 7, description: '深圳XM团队架构责任组' },
    { name: '深圳网络组', xmteamIndex: 2, plIndex: 8, seIndex: 8, description: '深圳XM团队网络责任组' },
  ];
  
  for (const config of groupConfigs) {
    const group = await prisma.group.upsert({
      where: { name: config.name },
      update: {
        plId: plUsers[config.plIndex].email,
        seId: seUsers[config.seIndex].email,
        xmteamId: xmTeams[config.xmteamIndex].id,
        active: true,
        description: config.description,
      },
      create: {
        name: config.name,
        plId: plUsers[config.plIndex].email,
        seId: seUsers[config.seIndex].email,
        xmteamId: xmTeams[config.xmteamIndex].id,
        active: true,
        description: config.description,
      },
    });
    groups.push(group);
  }
  
  console.log(`✓ 已生成 ${groups.length} 个责任组`);
  console.log(`✓ 其中9个PL用户已分配为责任组PL，3个PL用户未分配`);
  console.log(`✓ 其中9个SE用户已分配为责任组SE，3个SE用户未分配`);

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

  // 5. 创建分支数据 (6条: hione_dev, hione_main, 4个商用分支)
  console.log('📝 生成分支数据...');
  const branches: ReviewBranch[] = [];
  
  // 找到产品经理角色的用户
  const productManagers = users.filter(user => user.role === Role.PRODUCT_PM);
  
  const branchConfigs = [
    { name: 'hione_dev', type: BranchType.HIONE_DEV, description: 'HIONE开发分支，用于日常开发和功能迭代', wikiUrl: 'https://wiki.huawei.com/hione/dev' },
    { name: 'hione_main', type: BranchType.HIONE_MAIN, description: 'HIONE主线分支，用于代码合并和版本发布', wikiUrl: 'https://wiki.huawei.com/hione/main' },
    { name: '0903_commercial', type: BranchType.COMMERCIAL, description: '0903商用分支，用于9月3日商用版本', wikiUrl: 'https://wiki.huawei.com/commercial/0903' },
    { name: '0510_commercial', type: BranchType.COMMERCIAL, description: '0510商用分支，用于5月10日商用版本', wikiUrl: 'https://wiki.huawei.com/commercial/0510' },
    { name: '0830_commercial', type: BranchType.COMMERCIAL, description: '0830商用分支，用于8月30日商用版本', wikiUrl: 'https://wiki.huawei.com/commercial/0830' },
    { name: '1214_commercial', type: BranchType.COMMERCIAL, description: '1214商用分支，用于12月14日商用版本', wikiUrl: 'https://wiki.huawei.com/commercial/1214' },
    { name: 'hmcc', type: BranchType.INTERNAL, description: 'HMCC内部分支，用于内部功能开发和测试', wikiUrl: 'https://wiki.huawei.com/internal/hmcc' },
  ];
  
  for (let i = 0; i < branchConfigs.length; i++) {
    const config = branchConfigs[i];
    // 为每个分支分配一个产品经理作为PM Owner
    const pmOwner = productManagers.length > 0 ? productManagers[i % productManagers.length] : null;
    
    const branch = await prisma.reviewBranch.upsert({
      where: { name: config.name },
      update: {
        description: config.description,
        pmOwnerId: pmOwner?.email, // User主键已改为email，使用email关联
        wikiUrl: config.wikiUrl,
      },
      create: {
        name: config.name,
        type: config.type,
        status: BranchStatus.ACTIVE,
        description: config.description,
        pmOwnerId: pmOwner?.email, // User主键已改为email，使用email关联
        wikiUrl: config.wikiUrl,
      },
    });
    branches.push(branch);
  }
  console.log(`✓ 已生成 ${branches.length} 条分支数据`);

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

  // 7. 创建MR记录数据 (50条)
  console.log('📝 生成MR记录数据...');
  const mrRecords: MRRecord[] = [];
  const problemTypeOptions = ['2Cbeta', 'weekly必解', '主干', '其他'];
  
  // 计算最近10天的时间范围
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - 10);
  
  for (let i = 0; i < 50; i++) {
    const project = projects[i % projects.length];
    const user = users[i % users.length];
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

    // 生成最近10天内的创建时间
    const createdAt = generateRandomDate(startDate, endDate);
    
    // 生成计划评审时间，比创建时间晚，可以是未来的时间
    const reviewDateStart = createdAt;
    const reviewDateEnd = new Date();
    reviewDateEnd.setDate(createdAt.getDate() + 30); // 最多晚30天
    const plannedReviewDate = generateRandomDate(reviewDateStart, reviewDateEnd);
    // 随机生成影响因素（包含新增的兼容性和一致性）
    const impactFactorOptions = ['POWER', 'PERFORMANCE', 'SECURITY', 'COMPATIBILITY', 'CONSISTENCY'];
    const selectedImpactFactors = generateRandomArray(impactFactorOptions, 1, 3) as any[];

    // 随机生成其他MR URLs（30%概率生成1-2个），格式为 { [branchId: string]: string }
    const otherMrUrlsCount = Math.random() < 0.3 ? Math.floor(Math.random() * 2) + 1 : 0;
    const otherMrUrls: Record<string, string> = {};
    const usedBranchIds: string[] = [];
    
    // 获取除第一个分支外的其他分支（用于其他MR URL）
    const otherBranches = shuffledBranches.slice(1);
    
    for (let j = 0; j < otherMrUrlsCount && j < otherBranches.length; j++) {
      const branchId = otherBranches[j].id.toString();
      otherMrUrls[branchId] = `https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${generate64HexDigits()}`;
      usedBranchIds.push(branchId);
    }
    
    // 生成规划商评日期和规划主干评审日期
    const plannedCommercialReviewDate = generateRandomDate(new Date(2024, 0, 1), new Date(2024, 11, 31));
    const plannedMainReviewDate = new Date(plannedCommercialReviewDate);
    plannedMainReviewDate.setDate(plannedMainReviewDate.getDate() + 7); // 主干评审日期比商评日期晚7天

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
        mrUrl: `https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${generate64HexDigits()}`,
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

  // 8. 创建评审结果数据 (每个MR 2-5条评审结果，每个MR在不同分支上)
  console.log('📝 生成评审结果数据...');
  const reviewRecords: ReviewRecord[] = [];
  const reviewStatuses = Object.values(ReviewStatus);
  
  for (const mrRecord of mrRecords) {
    const resultCount = Math.floor(Math.random() * 4) + 2; // 2-5条评审结果
    // 为每个MR随机选择不同的分支，确保唯一约束
    const shuffledBranches = [...branches].sort(() => 0.5 - Math.random());
    const selectedBranches = shuffledBranches.slice(0, resultCount);
    
    for (let i = 0; i < resultCount; i++) {
      const reviewer = users[Math.floor(Math.random() * users.length)];
      const branch = selectedBranches[i];
      const status = reviewStatuses[Math.floor(Math.random() * reviewStatuses.length)];
      
      // 先检查是否已存在该MR在该分支的评审结果
      const existing = await prisma.reviewRecord.findFirst({
        where: {
          mrRecordId: mrRecord.id,
          branchId: branch.id,
        },
      });
      
      if (existing) {
        reviewRecords.push(existing);
        continue;
      }
      
      const reviewRecord = await prisma.reviewRecord.create({
        data: {
          mrRecordId: mrRecord.id,
          branchId: branch.id,
          reviewerId: Math.random() > 0.3 ? reviewer.email : undefined, // User主键已改为email，使用email关联
          status: status,
          reviewTime: status !== ReviewStatus.PENDING ? generateRandomDate(new Date(2024, 0, 1), new Date()) : undefined,
          content: `评审意见${i + 1}：代码质量良好，建议优化部分性能问题`,
        },
      });
      reviewRecords.push(reviewRecord);
    }}
  console.log(`✓ 已生成 ${reviewRecords.length} 条评审结果数据`);

  // 9. 创建审批记录数据 (每个MR 1-3条审批记录)
  console.log('📝 生成审批记录数据...');
  const approvalRecords: ApprovalRecord[] = [];
  const approvalStatuses = Object.values(ApprovalStatus);
  let approvalIdCounter = 1;
  
  for (const mrRecord of mrRecords) {
    const approvalCount = Math.floor(Math.random() * 3) + 1; // 1-3条审批记录
    
    for (let i = 0; i < approvalCount; i++) {
      const approver = users[Math.floor(Math.random() * users.length)];
      const status = approvalStatuses[Math.floor(Math.random() * approvalStatuses.length)];
      const reviewRecord = reviewRecords[Math.floor(Math.random() * reviewRecords.length)];
      
      const approvalRecord = await prisma.approvalRecord.upsert({
        where: { id: approvalIdCounter },
        update: {},
        create: {
          mrRecordId: mrRecord.id,
          reviewRecordId: Math.random() > 0.5 ? reviewRecord.id : undefined,
          approverId: approver.email, // User主键已改为email，使用email关联
          status: status,
          comments: `审批意见${i + 1}：同意合并`,
        },
      });
      approvalRecords.push(approvalRecord);
      approvalIdCounter++;
    }
  }
  console.log(`✓ 已生成 ${approvalRecords.length} 条审批记录数据`);

  // 10. 创建构建任务数据 (每个MR 1-3条构建任务)
  console.log('📝 生成构建任务数据...');
  const buildTasks: BuildTask[] = [];
  const buildStatuses = Object.values(BuildStatus);
  let buildIdCounter = 1;
  
  for (const mrRecord of mrRecords) {
    const buildCount = Math.floor(Math.random() * 3) + 1; // 1-3条构建任务
    
    for (let i = 0; i < buildCount; i++) {
      const user = users[Math.floor(Math.random() * users.length)];
      const status = buildStatuses[Math.floor(Math.random() * buildStatuses.length)];
      const buildType = generateRandomEnum<BranchType>(BranchType);
      
      const buildTask = await prisma.buildTask.upsert({
        where: { id: buildIdCounter },
        update: {},
        create: {
          mrRecordId: mrRecord.id,
          buildType: buildType,
          status: status,
          buildUrl: status === BuildStatus.SUCCESS ? `https://build.example.com/build/${generateRandomString(10)}` : undefined,
          createdBy: user.email, // User主键已改为email，使用email关联
        },
      });
      buildTasks.push(buildTask);
      buildIdCounter++;
    }
  }
  console.log(`✓ 已生成 ${buildTasks.length} 条构建任务数据`);

  // 11. 创建测试结果数据 (每个MR 1-3条测试结果)
  console.log('📝 生成测试结果数据...');
  const testResults: TestResult[] = [];
  const testStatuses = Object.values(TestStatus);
  let testIdCounter = 1;
  
  for (const mrRecord of mrRecords) {
    const testCount = Math.floor(Math.random() * 3) + 1; // 1-3条测试结果
    
    for (let i = 0; i < testCount; i++) {
      const user = users[Math.floor(Math.random() * users.length)];
      const status = testStatuses[Math.floor(Math.random() * testStatuses.length)];
      const testType = generateRandomEnum<BranchType>(BranchType);
      
      const testResult = await prisma.testResult.upsert({
        where: { id: testIdCounter },
        update: {},
        create: {
          mrRecordId: mrRecord.id,
          testType: testType,
          status: status,
          testUrl: status === TestStatus.PASSED ? `https://test.example.com/test/${generateRandomString(10)}` : undefined,
          summary: `测试结果摘要${i + 1}：所有测试用例通过`,
          createdBy: user.email, // User主键已改为email，使用email关联
        },
      });
      testResults.push(testResult);
      testIdCounter++;
    }
  }
  console.log(`✓ 已生成 ${testResults.length} 条测试结果数据`);

  // 12. 创建审计日志数据 (每个用户5-10条审计日志)
  console.log('📝 生成审计日志数据...');
  const auditLogs: AuditLog[] = [];
  const actions = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'APPROVE', 'REJECT', 'REVIEW'];
  let auditIdCounter = 1;
  
  for (const user of users) {
    const logCount = Math.floor(Math.random() * 6) + 5; // 5-10条审计日志
    
    for (let i = 0; i < logCount; i++) {
      const action = actions[Math.floor(Math.random() * actions.length)];
      
      const auditLog = await prisma.auditLog.upsert({
        where: { id: auditIdCounter },
        update: {},
        create: {
          userId: user.email, // User主键已改为email，使用email关联
          action: action,
          details: `用户${user.username}执行了${action}操作`,
          ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });
      auditLogs.push(auditLog);
      auditIdCounter++;
    }
  }
  console.log(`✓ 已生成 ${auditLogs.length} 条审计日志数据`);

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
  console.log(`  - DEVELOPER用户: 1 条`);
  console.log(`  - XM团队: ${xmTeams.length} 条`);
  console.log(`  - 责任组: ${groups.length} 条`);
  console.log(`  - 项目: ${projects.length} 条`);
  console.log(`  - 项目成员关系: ${projectMemberCount} 条`);
  console.log(`  - 分支: ${branches.length} 条`);
  console.log(`  - 问题标签: ${problemTags.length} 条`);
  console.log(`  - MR记录: ${mrRecords.length} 条`);
  console.log(`  - 评审结果: ${reviewRecords.length} 条`);
  console.log(`  - 审批记录: ${approvalRecords.length} 条`);
  console.log(`  - 构建任务: ${buildTasks.length} 条`);
  console.log(`  - 测试结果: ${testResults.length} 条`);
  console.log(`  - 审计日志: ${auditLogs.length} 条`);
  console.log('');
  console.log('总计:', users.length + xmUsers.length + plUsers.length + seUsers.length + 1 + xmTeams.length + groups.length + projects.length + projectMemberCount + branches.length + 
              problemTags.length + mrRecords.length + reviewRecords.length + approvalRecords.length + 
              buildTasks.length + testResults.length + auditLogs.length, '条数据');
  console.log('');
}

main()
  .catch((e) => {
    console.error('❌ 生成测试数据失败:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

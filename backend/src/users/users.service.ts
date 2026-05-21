import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UserPermissionsService } from '../user-permissions/user-permissions.service.js';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private userPermissionsService: UserPermissionsService,
  ) {}

  async create(data: any) {
    const hashedPassword = await bcrypt.hash(data.password, 12);

    const user = await this.prisma.user.create({
      data: {
        id: data.id,
        username: data.username,
        email: data.email,
        password: hashedPassword,
        domainAccount: data.domainAccount || null, // 域账号：手动创建用户时传入
        role: data.role || 'DEVELOPER',
        updatedAt: new Date(),
      },
    });

    // 默认禁用"缺陷管理"及其子页面的权限
    const defectManagementMenus = [
      'defect-management', // 缺陷管理
      'issues',            // 问题单
      'versions',          // 版本管理
    ];

    for (const menuKey of defectManagementMenus) {
      await this.userPermissionsService.denyMenu(
        user.email,
        menuKey,
        'system',
        '新用户默认禁用缺陷管理权限',
      );
    }

    return user;
  }

  async findAll(filters?: {
    page?: number;
    pageSize?: number;
    keyword?: string;
    id?: string;
    username?: string;
    roles?: string[];
    noGroupOnly?: boolean;
  }) {
    const where: any = {};
    
    // 关键词搜索（工号、用户名、邮箱）
    // 注意：Prisma 的 contains 使用 SQL LIKE，下划线 _ 是通配符
    // 这里使用 startsWith + contains 的组合，优先匹配前缀
    if (filters?.keyword) {
      where.OR = [
        { id: { contains: filters.keyword, mode: 'insensitive' } },
        { username: { contains: filters.keyword, mode: 'insensitive' } },
        { email: { contains: filters.keyword, mode: 'insensitive' } },
        { domainAccount: { contains: filters.keyword, mode: 'insensitive' } },
      ];
    }
    
    // 工号模糊筛选
    if (filters?.id) {
      where.id = { contains: filters.id, mode: 'insensitive' };
    }
    
    // 用户名模糊筛选
    if (filters?.username) {
      where.username = { contains: filters.username, mode: 'insensitive' };
    }
    
    // 角色筛选
    if (filters?.roles && filters.roles.length > 0) {
      where.role = { in: filters.roles };
    }
    
    // 仅展示无团队归属人员
    if (filters?.noGroupOnly) {
      // 查询所有Group的成员
      const groups = await this.prisma.group.findMany({
        select: { members: { select: { email: true } } },
      });
      const memberEmails = new Set<string>();
      groups.forEach(group => {
        group.members.forEach(member => {
          memberEmails.add(member.email);
        });
      });
      
      // 排除所有成员
      if (memberEmails.size > 0) {
        where.email = { notIn: Array.from(memberEmails) };
      }
    }
    
    // 分页参数处理
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;
    
    // 如果有关键词搜索，使用原始查询来正确处理 LIKE 转义
    if (filters?.keyword) {
      return this.searchUsersWithEscapedLike(filters);
    }
    
    // 查询总数
    const total = await this.prisma.user.count({ where });
    
    // 查询分页数据
    const users = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        username: true,
        email: true,
        domainAccount: true, // 域账号
        role: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip,
      take: pageSize,
    });
    
    return {
      data: users,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 使用关键词搜索用户（正确处理 LIKE 转义）
   * 避免下划线被当作通配符匹配任意字符
   * PostgreSQL 使用 ILIKE ... ESCAPE '\'
   */
  private async searchUsersWithEscapedLike(filters: any) {
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;
    const keyword = filters.keyword as string;
    
    // 转义 LIKE 特殊字符（% 和 _），添加反斜杠前缀
    const escapeLike = (str: string) => str.replace(/([%_])/g, '\\$1');
    const escapedKeyword = escapeLike(keyword);
    
    // 构建角色筛选条件
    const roleCondition = (filters?.roles && filters.roles.length > 0) 
      ? `AND "role" IN (${filters.roles.map((_: string, i: number) => `$${i + 4}`).join(',')})`
      : '';
    const roleParams = (filters?.roles && filters.roles.length > 0) ? filters.roles : [];
    
    // PostgreSQL 表名默认小写
    const countQuery = `
      SELECT COUNT(*) as count 
      FROM "User" 
      WHERE ("id" ILIKE $1 ESCAPE '\\' OR "username" ILIKE $2 ESCAPE '\\' OR "email" ILIKE $3 ESCAPE '\\' OR "domainAccount" ILIKE $4 ESCAPE '\\')
      ${roleCondition}
    `;
    
    const likePattern = `%${escapedKeyword}%`;
    const countResult = await this.prisma.$queryRawUnsafe<{ count: bigint }[]>(
      countQuery,
      likePattern, likePattern, likePattern, likePattern,
      ...roleParams
    );
    const total = Number(countResult[0].count);
    
    // 查询分页数据
    // offset = 角色参数个数 + 4（id/username/email/domainAccount 各一个 likePattern）
    const offset = roleParams.length + 4;
    const dataQuery = `
      SELECT "id", "username", "email", "domainAccount", "role", "createdAt"
      FROM "User" 
      WHERE ("id" ILIKE $1 ESCAPE '\\' OR "username" ILIKE $2 ESCAPE '\\' OR "email" ILIKE $3 ESCAPE '\\' OR "domainAccount" ILIKE $4 ESCAPE '\\')
      ${roleCondition}
      ORDER BY "createdAt" DESC
      LIMIT $${offset + 1} OFFSET $${offset + 2}
    `;
    
    const users = await this.prisma.$queryRawUnsafe<{
      id: string;
      username: string;
      email: string;
      domainAccount: string | null;
      role: string;
      createdAt: Date;
    }[]>(
      dataQuery,
      likePattern, likePattern, likePattern, likePattern,
      ...roleParams,
      pageSize, skip
    );
    
    return {
      data: users,
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async update(id: string, data: any) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updateData: any = {};

    if (data.username !== undefined) {
      updateData.username = data.username;
    }
    if (data.email !== undefined) {
      updateData.email = data.email;
    }
    if (data.password !== undefined && data.password !== '') {
      updateData.password = await bcrypt.hash(data.password, 12);
    }
    if (data.role !== undefined) {
      updateData.role = data.role;
    }
    if (data.domainAccount !== undefined) {
      updateData.domainAccount = data.domainAccount || null;
    }

    return this.prisma.user.update({
      where: { id },
      data: updateData,
    });
  }

  async assignRole(userId: string, roleId: string) {
    // 简化实现,直接更新用户的role字段
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        role: roleId as any,
      },
    });
  }

  async removeRole(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        role: 'DEVELOPER' as any,
      },
    });
  }

  async batchImport(file: Express.Multer.File) {
    const xlsx = require('xlsx');
    // 增强UTF-8编码处理，确保生僻字和中文正确解析
    const workbook = xlsx.read(file.buffer, {
      type: 'buffer',
      codepage: 65001,  // UTF-8编码
      cellText: true,   // 强制使用文本格式
      cellDates: false,
      cellNF: false,    // 不解析数字格式
      cellStyles: false // 不解析样式
    });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];

    // 手动解析JSON,保持字符串格式
    const jsonData = xlsx.utils.sheet_to_json(worksheet, {
      raw: false,  // 使用格式化的字符串值，确保中文正确
      defval: ''   // 默认值为空字符串
    });
    
    const requiredFields = ['email', 'username', 'id'];
    const missingFields = requiredFields.filter(field => 
      !jsonData[0].hasOwnProperty(field)
    );
    
    if (missingFields.length > 0) {
      throw new Error(`表格关键字段缺失，请确认！缺失字段：${missingFields.join(', ')}`);
    }
    
    const processedData = jsonData.map((row: any) => {
      const processedRow: any = {};
      const userFields = ['email', 'username', 'id', 'plid', 'xmid', 'group', 'role'];

      userFields.forEach(field => {
        if (row.hasOwnProperty(field)) {
          // 获取值并转换为字符串
          let value = row[field];

          // 如果是数字类型,转换为字符串
          if (typeof value === 'number') {
            value = String(value);
          }

          // 清理字符串中的无效UTF-8字符(如空字节、控制字符等)
          // 同时确保中文字符和生僻字正确处理
          if (typeof value === 'string') {
            // 移除空字节和其他无效的UTF-8控制字符
            // 注意：不移除任何有效的UTF-8字符（包括中文和生僻字）
            value = value.replace(/\x00/g, '')  // 移除空字节
                        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')  // 移除其他控制字符
                        .trim();  // 移除首尾空白

            // 验证是否为有效的UTF-8字符串
            try {
              // 尝试编码和解码，确保字符串有效
              value = Buffer.from(value, 'utf8').toString('utf8');
            } catch (e) {
              // 如果转换失败，保持原值
              console.warn(`UTF-8 encoding warning for field ${field}:`, e);
            }
          }
          processedRow[field] = value;
        } else {
          processedRow[field] = '';
        }
      });

      return processedRow;
    });
    
    const results = await this.prisma.$transaction(async (prisma) => {
      const insertedUsers: any[] = [];
      const insertedTeams: any[] = [];
      const skippedIds: string[] = [];
      const skippedEmails: string[] = [];

      // 第一步:遍历整个CSV文件,收集所有PL和XM的ID
      const plIdsInCsv = new Set<string>();
      const xmIdsInCsv = new Set<string>();
      
      for (const row of processedData) {
        if (row.plid && row.plid.trim()) {
          plIdsInCsv.add(row.plid.trim());
        }
        if (row.xmid && row.xmid.trim()) {
          xmIdsInCsv.add(row.xmid.trim());
        }
      }
      
      // 第二步:查询数据库中已存在的PL和XM用户
      const allIdsToCheck = [...plIdsInCsv, ...xmIdsInCsv];
      const existingUsersInDb = await prisma.user.findMany({
        where: {
          id: { in: allIdsToCheck },
        },
        select: {
          id: true,
          email: true,
        },
      });
      
      const existingUserMap = new Map<string, string>();
      for (const user of existingUsersInDb) {
        existingUserMap.set(user.id, user.email);
      }
      
      // 第三步:创建所有用户(不创建团队)
      for (const row of processedData) {
        // 确定用户角色
        let role = 'DEVELOPER';
        
        // 检查当前用户是否是PL(在CSV的plid字段中被引用)
        if (plIdsInCsv.has(row.id)) {
          role = 'PL';
        }
        // 检查当前用户是否是XM(在CSV的xmid字段中被引用)
        else if (xmIdsInCsv.has(row.id)) {
          role = 'XM';
        }

        // 如果角色是默认值DEVELOPER，检查CSV中是否配置了role列
        else if (role === 'DEVELOPER' && row.role && row.role.trim()) {
          role = row.role.trim();
        }
        
        // 检查用户ID是否已存在
        const existingUserById = await prisma.user.findUnique({
          where: { id: row.id },
        });
        
        if (existingUserById) {
          // 跳过ID已存在的用户,记录跳过的ID
          skippedIds.push(row.id);
          continue;
        }
        
        // 检查用户email是否已存在
        const existingUserByEmail = await prisma.user.findUnique({
          where: { email: row.email },
        });
        
        if (existingUserByEmail) {
          // 跳过email已存在的用户,记录跳过的email
          skippedEmails.push(row.email);
          continue;
        }
        
        // 创建新用户
        const newUser = await prisma.user.create({
          data: {
            id: row.id,
            username: row.username,
            email: row.email,
            role: role as any,
          },
        });
        
        insertedUsers.push(newUser);
      }
      
      // 第四步:创建所有团队(所有用户已导入完成)
      // 建立已导入用户的映射
      const insertedUserMap = new Map<string, string>();
      for (const user of insertedUsers) {
        insertedUserMap.set(user.id, user.email);
      }

      // 第四步:创建XMTeam和Group,并填充关联关系
      const insertedGroups: any[] = [];

      // 4.1 处理XMTeam - 为每个唯一的XM用户创建团队
      // 收集所有唯一的xmid
      const xmIdsSet = new Set<string>();
      for (const row of processedData) {
        if (row.xmid && row.xmid.trim()) {
          xmIdsSet.add(row.xmid.trim());
        }
      }

      // 为每个XM用户创建XMTeam
      for (const xmId of xmIdsSet) {
        // 查找XM用户的email
        let xmEmail: string | null = null;
        const xmEmailImported = insertedUserMap.get(xmId);

        if (xmEmailImported) {
          xmEmail = xmEmailImported;
        } else {
          const xmEmailFromDb = existingUserMap.get(xmId);
          if (xmEmailFromDb) {
            xmEmail = xmEmailFromDb;
          }
        }

        // 如果在CSV和数据库中都找不到对应的username和id，跳过这条数据的插入
        if (!xmEmail) {
          console.warn(`跳过XMTeam创建：在CSV和数据库中都找不到xmId=${xmId}对应的用户`);
          continue;
        }

        // 查找XM用户以获取username
        const xmUser = await prisma.user.findUnique({
          where: { email: xmEmail },
        });

        // 如果找不到用户，跳过这条数据的插入
        if (!xmUser) {
          console.warn(`跳过XMTeam创建：找不到email=${xmEmail}对应的用户信息`);
          continue;
        }

        // 检查XMTeam是否已存在
        const existingTeam = await prisma.xMTeam.findFirst({
          where: { xmId: xmEmail },
        });

        if (!existingTeam) {
          // 创建XMTeam,name为XM用户的username + "团队"
          const newTeam = await prisma.xMTeam.create({
            data: {
              name: `${xmUser.username}团队`,
              xmId: xmEmail,
            },
          });

          insertedTeams.push(newTeam);
        }
      }

      // 4.2 处理Group - 为每个唯一的PL用户创建责任组
      // 收集所有唯一的plid和对应的group名称及xmid
      const plGroupMap = new Map<string, { groupName: string; xmId?: string }>();
      for (const row of processedData) {
        if (row.plid && row.plid.trim() && row.group && row.group.trim()) {
          // 如果该plid还没有对应的group,则添加
          if (!plGroupMap.has(row.plid.trim())) {
            plGroupMap.set(row.plid.trim(), {
              groupName: row.group.trim(),
              xmId: row.xmid && row.xmid.trim() ? row.xmid.trim() : undefined,
            });
          }
        }
      }

      // 为每个PL用户创建Group
      for (const [plId, groupInfo] of plGroupMap) {
        // 查找PL用户的email
        let plEmail: string | null = null;
        const plEmailImported = insertedUserMap.get(plId);

        if (plEmailImported) {
          plEmail = plEmailImported;
        } else {
          const plEmailFromDb = existingUserMap.get(plId);
          if (plEmailFromDb) {
            plEmail = plEmailFromDb;
          }
        }

        // 如果在CSV和数据库中都找不到对应的username和id，跳过这条数据的插入
        if (!plEmail) {
          console.warn(`跳过Group创建：在CSV和数据库中都找不到plId=${plId}对应的用户`);
          continue;
        }

        // 检查Group是否已存在(通过plId匹配)
        const existingGroup = await prisma.group.findFirst({
          where: { plId: plEmail },
        });

        if (!existingGroup) {
          // 查找对应的XMTeam ID
          let xmteamId: number | undefined = undefined;
          if (groupInfo.xmId) {
            // 查找XM用户的email
            let xmEmail: string | null = null;
            const xmEmailImported = insertedUserMap.get(groupInfo.xmId);

            if (xmEmailImported) {
              xmEmail = xmEmailImported;
            } else {
              const xmEmailFromDb = existingUserMap.get(groupInfo.xmId);
              if (xmEmailFromDb) {
                xmEmail = xmEmailFromDb;
              }
            }

            // 如果找不到XM用户，记录警告但继续创建Group（xmteamId为可选字段）
            if (!xmEmail) {
              console.warn(`警告：在CSV和数据库中都找不到xmid=${groupInfo.xmId}对应的用户，Group将不关联XMTeam`);
            } else {
              // 查找XMTeam
              const xmTeam = await prisma.xMTeam.findFirst({
                where: { xmId: xmEmail },
              });

              if (xmTeam) {
                xmteamId = Number(xmTeam.id);
              } else {
                console.warn(`警告：找不到email=${xmEmail}对应的XMTeam，Group将不关联XMTeam`);
              }
            }
          }

          // 创建新的Group
          const newGroup = await prisma.group.create({
            data: {
              name: groupInfo.groupName,
              plId: plEmail,
              xmteamId: xmteamId,
            },
          });

          insertedGroups.push(newGroup);
        }
      }
      
      // 第五步:填充中间表关联关系
      // 5.1 User-Group关联(通过Group的plId)
      for (const group of insertedGroups) {
        if (group.plId) {
          // 查找对应的用户
          const user = await prisma.user.findUnique({
            where: { email: group.plId },
          });

          if (user) {
            // 使用Prisma的多对多关系更新
            await prisma.group.update({
              where: { id: group.id },
              data: {
                members: {
                  connect: { email: user.email },
                },
              },
            });
          }
        }
      }

      // 5.2 User-XMTeam关联(通过XMTeam的xmId)
      // XMTeam与User是一对一关系,通过xmId字段关联,不需要中间表
      
      return {
        success: true,
        importedCount: insertedUsers.length,
        skippedCount: skippedIds.length + skippedEmails.length,
        skippedIds: skippedIds,
        skippedEmails: skippedEmails,
      };
    });
    
    return results;
  }

  async export() {
    const users = await this.prisma.user.findMany();
    
    const data = users.map(user => ({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    }));
    
    const xlsx = require('xlsx');
    const worksheet = xlsx.utils.json_to_sheet(data);
    const workbook = xlsx.utils.book_new();
    workbook.SheetNames.push('Users');
    workbook.Sheets['Users'] = worksheet;
    
    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    return buffer;
  }

  /**
   * 获取用户简要信息（用于编辑回填）
   * 返回用户基本信息及其在各组中的角色
   */
  async getMiniProfile(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        role: true,
        // 作为PL的组
        groupsAsPL: {
          select: {
            id: true,
            name: true,
          },
        },
        // 作为SE的组
        groupsAsSE: {
          select: {
            id: true,
            name: true,
          },
        },
        // 作为属地SE的组
        groupsAsLocalChiefSE: {
          select: {
            id: true,
            name: true,
          },
        },
        // 作为普通成员的组
        groupsAsMember: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 组装组信息
    const groups: Array<{ name: string; roleInGroup: string }> = [];

    user.groupsAsPL.forEach((g) => {
      groups.push({ name: g.name, roleInGroup: 'PL' });
    });

    user.groupsAsSE.forEach((g) => {
      groups.push({ name: g.name, roleInGroup: 'SE' });
    });

    user.groupsAsLocalChiefSE.forEach((g) => {
      groups.push({ name: g.name, roleInGroup: '属地SE' });
    });

    user.groupsAsMember.forEach((g) => {
      groups.push({ name: g.name, roleInGroup: '成员' });
    });

    return {
      email: user.email,
      username: user.username,
      id: user.id,
      role: user.role,
      groups,
    };
  }

  /**
   * 批量修改用户角色
   * @param userEmails 用户邮箱列表(主键)
   * @param role 新角色
   * @returns 更新结果
   */
  async batchUpdateRole(userEmails: string[], role: string) {
    // 批量更新用户角色
    const result = await this.prisma.user.updateMany({
      where: {
        email: {
          in: userEmails,
        },
      },
      data: {
        role: role as any,
      },
    });

    return {
      success: true,
      updatedCount: result.count,
    };
  }

  /**
   * 重置用户密码（将密码设置为空）
   * @param email 用户邮箱(主键)
   * @returns 更新结果
   */
  async resetPassword(email: string) {
    // 检查用户是否存在
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new BadRequestException('用户不存在');
    }

    // 将密码设置为 null
    const updatedUser = await this.prisma.user.update({
      where: { email },
      data: {
        password: null,
      },
    });

    return {
      success: true,
      message: `用户 ${updatedUser.username} 的密码已成功重置`,
      user: {
        email: updatedUser.email,
        username: updatedUser.username,
        id: updatedUser.id,
      },
    };
  }

  /**
   * 删除用户
   * @param id 用户ID
   * @returns 删除结果
   */
  async remove(id: string) {
    // 检查用户是否存在
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 检查用户是否有关联数据（审计日志除外，审计日志会级联删除）
    const [
      mrRecordsCount,
      buildTasksCount,
      testResultsCount,
      approvalAsArchitectCount,
      approvalAsOwnerCount,
      reviewRecordReviewersCount,
      branchPMOwnersCount,
      tasksCount,
      feedbacksCount,
      compatCoveragesCount,
      aiAgentTasksCount,
    ] = await Promise.all([
      // MR记录数量
      this.prisma.mRRecord.count({ where: { createdBy: user.email } }),
      // 构建任务数量
      this.prisma.buildTask.count({ where: { createdBy: user.email } }),
      // 测试结果数量
      this.prisma.testResult.count({ where: { createdBy: user.email } }),
      // 作为架构师的审批记录数量
      this.prisma.approvalRecord.count({ where: { architectApproverId: user.email } }),
      // 作为Owner的审批记录数量
      this.prisma.approvalRecord.count({ where: { ownerApproverId: user.email } }),
      // 作为评审人的记录数量
      this.prisma.reviewRecordReviewer.count({ where: { reviewerId: user.email } }),
      // 作为分支PM Owner的记录数量
      this.prisma.reviewBranchPMOwner.count({ where: { pmOwnerId: user.email } }),
      // 任务数量
      this.prisma.taskStatus.count({ where: { createdBy: user.email } }),
      // 意见反馈数量
      this.prisma.feedback.count({ where: { createdBy: user.email } }),
      // 覆盖率记录数量
      this.prisma.compatCoverage.count({ where: { importedBy: user.email } }),
      // AI智能体任务数量
      this.prisma.aIAgentTask.count({ where: { createdBy: user.email } }),
    ]);

    // 如果有任何关联数据，则不允许删除
    const hasRelatedData =
      mrRecordsCount > 0 ||
      buildTasksCount > 0 ||
      testResultsCount > 0 ||
      approvalAsArchitectCount > 0 ||
      approvalAsOwnerCount > 0 ||
      reviewRecordReviewersCount > 0 ||
      branchPMOwnersCount > 0 ||
      tasksCount > 0 ||
      feedbacksCount > 0 ||
      compatCoveragesCount > 0 ||
      aiAgentTasksCount > 0;

    if (hasRelatedData) {
      const relatedDataInfo: string[] = [];
      if (mrRecordsCount > 0) relatedDataInfo.push(`MR记录 ${mrRecordsCount} 条`);
      if (buildTasksCount > 0) relatedDataInfo.push(`构建任务 ${buildTasksCount} 条`);
      if (testResultsCount > 0) relatedDataInfo.push(`测试结果 ${testResultsCount} 条`);
      if (approvalAsArchitectCount > 0) relatedDataInfo.push(`架构师审批记录 ${approvalAsArchitectCount} 条`);
      if (approvalAsOwnerCount > 0) relatedDataInfo.push(`Owner审批记录 ${approvalAsOwnerCount} 条`);
      if (reviewRecordReviewersCount > 0) relatedDataInfo.push(`评审记录 ${reviewRecordReviewersCount} 条`);
      if (branchPMOwnersCount > 0) relatedDataInfo.push(`分支PM Owner记录 ${branchPMOwnersCount} 条`);
      if (tasksCount > 0) relatedDataInfo.push(`任务 ${tasksCount} 条`);
      if (feedbacksCount > 0) relatedDataInfo.push(`意见反馈 ${feedbacksCount} 条`);
      if (compatCoveragesCount > 0) relatedDataInfo.push(`覆盖率记录 ${compatCoveragesCount} 条`);
      if (aiAgentTasksCount > 0) relatedDataInfo.push(`AI智能体任务 ${aiAgentTasksCount} 条`);

      throw new BadRequestException(
        `无法删除用户 "${user.username}"，该用户存在关联数据：${relatedDataInfo.join('、')}。请先处理相关数据后再删除用户。`
      );
    }

    // 删除用户
    await this.prisma.user.delete({
      where: { id },
    });

    return {
      success: true,
      message: `用户 ${user.username} 已成功删除`,
    };
  }
}

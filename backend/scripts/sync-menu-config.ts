#!/usr/bin/env node
import { PrismaClient } from '../generated/prisma/index.js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

interface MenuItem {
  key: string;
  label: string;
  parentKey?: string;
  sortOrder: number;
}

async function main() {
  console.log('开始同步菜单配置...\n');

  const mainLayoutPath = path.resolve(
    __dirname,
    '../../frontend/src/components/Layout/MainLayout.tsx'
  );

  if (!fs.existsSync(mainLayoutPath)) {
    console.error(`找不到文件: ${mainLayoutPath}`);
    process.exit(1);
  }

  const content = fs.readFileSync(mainLayoutPath, 'utf-8');

  const menuItemsMatch = content.match(/const menuItems\s*=\s*\[([\s\S]*?)\n  \]/);
  if (!menuItemsMatch) {
    console.error('无法找到 menuItems 定义');
    process.exit(1);
  }

  const menuContent = menuItemsMatch[1];
  const menuItems: MenuItem[] = [];
  let sortOrder = 0;

  let currentParent: string | null = null;
  let inChildrenArray = false;

  const lines = menuContent.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const childrenMatch = line.match(/children:\s*\[/);
    if (childrenMatch) {
      for (let j = i - 1; j >= Math.max(0, i - 20); j--) {
        const prevLine = lines[j];
        const parentKeyMatch = prevLine.match(/key:\s*['"`]([^'"`]+)['"`]/);
        if (parentKeyMatch) {
          currentParent = parentKeyMatch[1];
          break;
        }
      }
      
      if (currentParent) {
        for (let j = i - 1; j >= Math.max(0, i - 20); j--) {
          const prevLine = lines[j];
          const labelMatch = prevLine.match(/label:\s*['"`]([^'"`]+)['"`]/);
          if (labelMatch) {
            const existing = menuItems.find(m => m.key === currentParent);
            if (!existing) {
              menuItems.push({
                key: currentParent,
                label: labelMatch[1],
                sortOrder: sortOrder++,
              });
            }
            break;
          }
        }
      }
      inChildrenArray = true;
      continue;
    }

    if (inChildrenArray && line.includes('],')) {
      inChildrenArray = false;
      currentParent = null;
      continue;
    }

    if (inChildrenArray) {
      const childMatch = line.match(/key:\s*['"`]([^'"`]+)['"`]/);
      if (childMatch) {
        const fullLine = lines.slice(i, i + 3).join(' ');
        const labelMatch = fullLine.match(/label:\s*['"`]([^'"`]+)['"`]/);
        if (labelMatch && currentParent) {
          const childKey = childMatch[1];
          const existingInList = menuItems.find(m => m.key === childKey);
          if (!existingInList) {
            menuItems.push({
              key: childKey,
              label: labelMatch[1],
              parentKey: currentParent,
              sortOrder: sortOrder++,
            });
          } else {
            console.log(`⚠️  跳过重复key: ${childKey} (${labelMatch[1]})，已存在于: ${existingInList.label}`);
          }
        }
      }
      continue;
    }

    if (!inChildrenArray) {
      const keyMatch = line.match(/key:\s*['"`]([^'"`]+)['"`]/);
      if (keyMatch) {
        const nextLines = lines.slice(i, i + 10).join('\n');
        if (!nextLines.includes('children:')) {
          const labelMatch = nextLines.match(/label:\s*['"`]([^'"`]+)['"`]/);
          if (labelMatch) {
            const menuKey = keyMatch[1];
            const existingInList = menuItems.find(m => m.key === menuKey);
            if (!existingInList) {
              menuItems.push({
                key: menuKey,
                label: labelMatch[1],
                sortOrder: sortOrder++,
              });
            }
          }
        }
      }
    }
  }

  console.log(`从代码中解析到 ${menuItems.length} 个菜单项:\n`);
  menuItems.forEach(item => {
    const indent = item.parentKey ? '  └─ ' : '';
    console.log(
      `${indent}${item.key} (${item.label})${item.parentKey ? ` [父: ${item.parentKey}]` : ''}`
    );
  });
  console.log('');

  const existingConfigs = await prisma.menuConfig.findMany();
  console.log(`数据库中现有 ${existingConfigs.length} 条菜单配置\n`);

  const existingMap = new Map<string, typeof existingConfigs[0]>();
  existingConfigs.forEach(c => existingMap.set(c.menuKey, c));

  let added = 0;
  let updated = 0;
  let reactivated = 0;

  for (const item of menuItems) {
    const existing = existingMap.get(item.key);

    if (!existing) {
      await prisma.menuConfig.create({
        data: {
          menuKey: item.key,
          label: item.label,
          parentKey: item.parentKey || null,
          sortOrder: item.sortOrder,
          isActive: true,
        },
      });
      added++;
      console.log(`✅ 新增: ${item.key} (${item.label})`);
    } else {
      const needsUpdate =
        existing.label !== item.label ||
        existing.parentKey !== (item.parentKey || null) ||
        existing.sortOrder !== item.sortOrder ||
        !existing.isActive;

      if (needsUpdate) {
        await prisma.menuConfig.update({
          where: { menuKey: item.key },
          data: {
            label: item.label,
            parentKey: item.parentKey || null,
            sortOrder: item.sortOrder,
            isActive: true,
          },
        });
        if (!existing.isActive) {
          reactivated++;
          console.log(`🔄 重新激活: ${item.key} (${item.label})`);
        } else {
          updated++;
          console.log(`📝 更新: ${item.key} (${item.label})`);
        }
      }

      existingMap.delete(item.key);
    }
  }

  let deleted = 0;
  for (const [key, config] of existingMap) {
    if (config.isActive) {
      await prisma.menuConfig.update({
        where: { menuKey: key },
        data: { isActive: false },
      });
      deleted++;
      console.log(`❌ 停用: ${key} (${config.label})`);
    }
  }

  console.log('\n===================');
  console.log(`同步完成!`);
  console.log(`  新增: ${added}`);
  console.log(`  更新: ${updated}`);
  console.log(`  重新激活: ${reactivated}`);
  console.log(`  停用: ${deleted}`);
  console.log('===================\n');

  const finalConfigs = await prisma.menuConfig.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  });

  console.log('当前活跃菜单配置:');
  finalConfigs.forEach(c => {
    const indent = c.parentKey ? '  └─ ' : '';
    console.log(`${indent}${c.menuKey} (${c.label})`);
  });
}

main()
  .catch(e => {
    console.error('同步失败:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

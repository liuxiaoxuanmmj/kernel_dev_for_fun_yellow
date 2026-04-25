/**
 * 日期范围解析工具
 * 用于解析环境变量中的日期范围配置（如：2day, 6month, 1year）
 */

export interface DateRange {
  value: number;
  unit: 'day' | 'month' | 'year';
}

/**
 * 解析日期范围字符串
 * @param rangeStr 日期范围字符串，格式：数字+单位（如：2day, 6month, 1year）
 * @returns DateRange对象
 * @throws Error 如果格式无效
 */
export function parseDataRange(rangeStr: string): DateRange {
  if (!rangeStr || typeof rangeStr !== 'string') {
    throw new Error('日期范围配置无效：必须是非空字符串');
  }

  const trimmed = rangeStr.trim().toLowerCase();
  const match = trimmed.match(/^(\d+)(day|month|year)$/);

  if (!match) {
    throw new Error(
      `日期范围格式无效：${rangeStr}。正确格式：数字+单位（如：2day, 6month, 1year）`,
    );
  }

  const value = parseInt(match[1], 10);
  const unit = match[2] as 'day' | 'month' | 'year';

  if (value <= 0) {
    throw new Error('日期范围数值必须大于0');
  }

  return { value, unit };
}

/**
 * 根据日期范围计算起始时间
 * @param range 日期范围对象
 * @returns 起始时间Date对象
 */
export function calculateStartTime(range: DateRange): Date {
  const now = new Date();
  const startTime = new Date(now);

  switch (range.unit) {
    case 'day':
      startTime.setDate(now.getDate() - range.value);
      break;
    case 'month':
      startTime.setMonth(now.getMonth() - range.value);
      break;
    case 'year':
      startTime.setFullYear(now.getFullYear() - range.value);
      break;
  }

  return startTime;
}

/**
 * 从环境变量获取日期范围并计算起始时间
 * @param envValue 环境变量值
 * @param defaultValue 默认值（如果环境变量未设置）
 * @returns 起始时间Date对象
 */
export function getStartTimeFromEnv(
  envValue: string | undefined,
  defaultValue: string = '6month',
): Date {
  const rangeStr = envValue || defaultValue;
  const range = parseDataRange(rangeStr);
  return calculateStartTime(range);
}

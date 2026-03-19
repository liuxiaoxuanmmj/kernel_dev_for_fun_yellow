import React from 'react';
import { Select } from 'antd';
import { AgentType } from '../../../types/compatTest';

interface AgentSelectorProps {
  value: AgentType;
  onChange: (value: AgentType) => void;
  disabled?: boolean;
}

const { Option } = Select;

const agentOptions = [
  {
    label: '生成',
    value: AgentType.GENERATE,
    description: '自动生成测试用例',
  },
  {
    label: '检查',
    value: AgentType.CHECK,
    description: '检查测试用例完整性',
  },
  {
    label: '重构',
    value: AgentType.REFACTOR,
    description: '优化测试代码结构',
  },
  {
    label: '修复',
    value: AgentType.FIX,
    description: '修复发现的问题',
  },
];

export const AgentSelector: React.FC<AgentSelectorProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  return (
    <Select
      value={value}
      onChange={onChange}
      disabled={disabled}
      placeholder="请选择智能体类型"
      style={{ width: '100%' }}
      size="large"
    >
      {agentOptions.map((option) => (
        <Option key={option.value} value={option.value}>
          {option.label}
        </Option>
      ))}
    </Select>
  );
};

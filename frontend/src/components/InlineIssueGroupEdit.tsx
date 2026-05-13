import React, { useState, useEffect } from 'react';
import { Input, Tooltip, message, Spin } from 'antd';
import issueGroupService from '../services/issue-group.service';

interface InlineIssueGroupEditProps {
  value?: string;
  field: string;
  recordId: string;
  onSave: () => void;
  editing: boolean;
  setEditing: (editing: boolean) => void;
  size?: 'small' | 'middle' | 'large';
}

const InlineIssueGroupEdit: React.FC<InlineIssueGroupEditProps> = ({
  value,
  field,
  recordId,
  onSave,
  editing,
  setEditing,
  size = 'small',
}) => {
  const [inputValue, setInputValue] = useState(value || '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editing) {
      setInputValue(value || '');
    }
  }, [editing, value]);

  const handleSave = async () => {
    if (inputValue === (value || '')) {
      setEditing(false);
      return;
    }

    setLoading(true);
    try {
      await issueGroupService.updateField(recordId, {
        field,
        value: inputValue,
      });
      message.success('保存成功');
      onSave();
      setEditing(false);
    } catch (error: any) {
      message.error(error.response?.data?.message || '保存失败');
    } finally {
      setLoading(false);
    }
  };

  if (editing) {
    return (
      <Input
        size={size}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onPressEnter={handleSave}
        onBlur={handleSave}
        autoFocus
        suffix={loading ? <Spin size="small" /> : null}
        style={{ width: '100%' }}
      />
    );
  }

  return (
    <Tooltip title="双击单元格编辑">
      <span style={{ cursor: 'pointer', display: 'block', width: '100%', minHeight: '22px' }}>
        {value || '-'}
      </span>
    </Tooltip>
  );
};

export default InlineIssueGroupEdit;

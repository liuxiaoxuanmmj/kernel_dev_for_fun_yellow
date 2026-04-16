import React, { useState } from 'react';
import { Input, Button, message } from 'antd';
import { SaveOutlined, CloseOutlined } from '@ant-design/icons';
import issueService from '../services/issue.service';

interface ProgressEditorProps {
  issueId: string; // BigInt序列化为字符串
  currentProgress?: string;
  onSave: () => void;
}

const ProgressEditor: React.FC<ProgressEditorProps> = ({
  issueId,
  currentProgress,
  onSave,
}) => {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);

  const handleDoubleClick = () => {
    setEditing(true);
    setValue('');
  };

  const handleSave = async () => {
    if (!value.trim()) {
      message.warning('请输入进展内容');
      return;
    }

    setSaving(true);
    try {
      await issueService.createProgress(Number(issueId), value);
      message.success('保存成功');
      setEditing(false);
      setValue('');
      onSave();
    } catch (error: any) {
      console.error('保存失败:', error);
      message.error(error?.response?.data?.message || '保存失败,请检查后端服务是否启动');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setValue('');
  };

  if (editing) {
    return (
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <Input.TextArea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="请输入进展内容"
          maxLength={2000}
          autoFocus
          rows={3}
          style={{ 
            flex: 1, 
            fontSize: 12,
            minWidth: 200
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            loading={saving}
            onClick={handleSave}
            size="small"
          />
          <Button
            danger
            icon={<CloseOutlined />}
            onClick={handleCancel}
            size="small"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      onDoubleClick={handleDoubleClick}
      style={{ 
        cursor: 'pointer', 
        minHeight: 22,
        whiteSpace: 'normal',
        wordBreak: 'break-word',
        lineHeight: 1.5
      }}
    >
      {currentProgress || ''}
    </div>
  );
};

export default ProgressEditor;

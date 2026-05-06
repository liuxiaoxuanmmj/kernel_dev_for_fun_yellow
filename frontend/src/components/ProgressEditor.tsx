import React, { useState } from 'react';
import { Input, Button, message } from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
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

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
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
      <div style={{ 
        position: 'relative',
        zIndex: 1000,
        backgroundColor: '#fff',
        padding: 10,
        borderRadius: 6,
        boxShadow: '0 3px 10px rgba(0,0,0,0.12)',
        minWidth: 200,
        border: '1px solid #e8e8e8',
      }}>
        <div style={{ marginBottom: 5, fontWeight: 500, fontSize: 11, color: '#666' }}>
          编辑问题进展
        </div>
        <Input.TextArea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="请输入进展内容"
          maxLength={2000}
          autoFocus
          rows={3}
          style={{ 
            fontSize: 12,
            width: '100%',
            resize: 'none'
          }}
        />
        <div style={{ display: 'flex', gap: 5, justifyContent: 'flex-end', marginTop: 8 }}>
          <Button
            type="primary"
            icon={<CheckOutlined />}
            loading={saving}
            onClick={handleSave}
            size="small"
            style={{ fontSize: 10, height: 22, padding: '0 6px', minWidth: 22, backgroundColor: '#ff4d4f', borderColor: '#ff4d4f' }}
          />
          <Button
            icon={<CloseOutlined />}
            onClick={handleCancel}
            size="small"
            style={{ fontSize: 10, height: 22, padding: '0 6px', minWidth: 22, color: '#999', borderColor: '#d9d9d9' }}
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
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        lineHeight: 1.5
      }}
      title={currentProgress || ''}
    >
      {currentProgress || ''}
    </div>
  );
};

export default ProgressEditor;

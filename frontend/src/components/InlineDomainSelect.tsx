import React, { useState } from 'react';
import { Select, Button, message } from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';

interface InlineDomainSelectProps {
  value: string;
  onSave: (value: string[]) => Promise<void>;
}

const domainLabelMap: Record<string, string> = {
  'STORAGE': '存储',
  'PERFORMANCE': '性能',
  'STABILITY': '稳定性',
  'FUNCTION': '功能',
  'COMPATIBILITY': '兼容性',
  'RELIABILITY': '可靠性',
  'SECURITY': '安全',
  'OTHER': '其他',
};

const InlineDomainSelect: React.FC<InlineDomainSelectProps> = ({ value, onSave }) => {
  const [editing, setEditing] = useState(false);
  const [selectedValue, setSelectedValue] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditing(true);
    setSelectedValue(value || undefined);
  };

  const handleSave = async () => {
    if (!selectedValue) {
      message.warning('请选择领域');
      return;
    }

    setSaving(true);
    try {
      await onSave([selectedValue]);
      message.success('保存成功');
      setEditing(false);
    } catch (error: any) {
      console.error('保存失败:', error);
      message.error(error?.response?.data?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setSelectedValue(undefined);
  };

  const domainOptions = Object.entries(domainLabelMap).map(([key, label]) => ({
    value: key,
    label,
  }));

  if (editing) {
    return (
      <div style={{
        position: 'relative',
        zIndex: 1000,
        backgroundColor: '#fff',
        padding: 10,
        borderRadius: 6,
        boxShadow: '0 3px 10px rgba(0,0,0,0.12)',
        minWidth: 160,
        border: '1px solid #e8e8e8',
      }}>
        <div style={{ marginBottom: 5, fontWeight: 500, fontSize: 11, color: '#666' }}>
          编辑领域
        </div>
        <Select
          value={selectedValue}
          onChange={(val) => setSelectedValue(val)}
          options={domainOptions}
          style={{ width: '100%', fontSize: 12 }}
          placeholder="请选择领域"
          size="small"
          autoFocus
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
      }}
      title="双击编辑"
    >
      {domainLabelMap[value] || value || '-'}
    </div>
  );
};

export default InlineDomainSelect;

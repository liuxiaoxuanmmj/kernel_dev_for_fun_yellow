import React, { useState } from 'react';
import { DatePicker, Button, message } from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';

interface InlineDatePickerProps {
  value: string | null;
  onSave: (value: string | null) => Promise<void>;
}

const InlineDatePicker: React.FC<InlineDatePickerProps> = ({ value, onSave }) => {
  const [editing, setEditing] = useState(false);
  const [dateValue, setDateValue] = useState<Dayjs | null>(null);
  const [saving, setSaving] = useState(false);

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditing(true);
    if (value && value !== 'null' && value !== '' && value.trim() !== '') {
      try {
        const parsed = dayjs(value);
        if (parsed.isValid()) {
          setDateValue(parsed);
        } else {
          setDateValue(null);
        }
      } catch (error) {
        console.error('日期解析失败:', error);
        setDateValue(null);
      }
    } else {
      setDateValue(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(dateValue ? dateValue.toISOString() : null);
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
    setDateValue(null);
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
        minWidth: 160,
        border: '1px solid #e8e8e8',
      }}>
        <div style={{ marginBottom: 5, fontWeight: 500, fontSize: 11, color: '#666' }}>
          编辑计划解决时间
        </div>
        <DatePicker
          value={dateValue}
          onChange={(date) => setDateValue(date)}
          style={{ width: '100%', fontSize: 12 }}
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

  const displayValue = () => {
    if (!value || value === 'null' || value === '') return '-';
    const parsed = dayjs(value);
    return parsed.isValid() ? parsed.format('YYYY-MM-DD') : '-';
  };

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
      {displayValue()}
    </div>
  );
};

export default InlineDatePicker;

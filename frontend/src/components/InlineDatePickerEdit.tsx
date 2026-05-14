import React, { useState, useEffect, useRef } from 'react';
import { DatePicker, Tooltip, message, Spin } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import issueGroupService from '../services/issue-group.service';

interface InlineDatePickerEditProps {
  value?: string;
  recordId: string;
  onSave: () => void;
  editing: boolean;
  setEditing: (editing: boolean) => void;
}

const InlineDatePickerEdit: React.FC<InlineDatePickerEditProps> = ({
  value,
  recordId,
  onSave,
  editing,
  setEditing,
}) => {
  const [dateValue, setDateValue] = useState<Dayjs | null>(value ? dayjs(value) : null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const cellRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (editing) {
      if (value) {
        setDateValue(dayjs(value));
      }
      setOpen(true); // 编辑时自动打开DatePicker
    } else {
      setOpen(false);
    }
  }, [editing, value]);

  const handleSave = async (date: Dayjs | null) => {
    setLoading(true);
    try {
      const newValue = date ? date.toISOString() : null;
      await issueGroupService.updateField(recordId, {
        field: 'reviewTime',
        value: newValue,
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

  const handleOpenChange = (open: boolean) => {
    setOpen(open);
    if (!open) {
      setEditing(false);
    }
  };

  const handleChange = (date: Dayjs | null) => {
    setDateValue(date);
    if (date) {
      handleSave(date);
    }
  };

  const getPlacement = (): 'topLeft' | 'bottomLeft' => {
    if (!cellRef.current) return 'bottomLeft';
    
    const cellRect = cellRef.current.getBoundingClientRect();
    const windowHeight = window.innerHeight;
    const datePickerHeight = 350;
    
    const spaceBelow = windowHeight - cellRect.bottom;
    const spaceAbove = cellRect.top;
    
    if (spaceBelow < datePickerHeight && spaceAbove > spaceBelow) {
      return 'topLeft';
    }
    return 'bottomLeft';
  };

  if (editing) {
    return (
      <DatePicker
        size="small"
        open={open}
        value={dateValue}
        onChange={handleChange}
        format="YYYY-MM-DD"
        placement={getPlacement()}
        onOpenChange={handleOpenChange}
        style={{ width: '100%' }}
        suffixIcon={loading ? <Spin size="small" /> : null}
        getPopupContainer={() => document.body}
      />
    );
  }

  return (
    <Tooltip title="双击单元格编辑">
      <span
        ref={cellRef}
        style={{ cursor: 'pointer', display: 'block', width: '100%', minHeight: '22px' }}
      >
        {value ? dayjs(value).format('YYYY-MM-DD') : '-'}
      </span>
    </Tooltip>
  );
};

export default InlineDatePickerEdit;

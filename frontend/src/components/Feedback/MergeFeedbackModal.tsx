import React, { useState } from 'react';
import { Modal, Form, Input, Button, message, InputNumber } from 'antd';
import { feedbackService } from '../../services/feedback.service';

const { TextArea } = Input;

interface MergeFeedbackModalProps {
  visible: boolean;
  feedbackId: number;
  onCancel: () => void;
  onSuccess: () => void;
}

export const MergeFeedbackModal: React.FC<MergeFeedbackModalProps> = ({
  visible,
  feedbackId,
  onCancel,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      await feedbackService.mergeFeedback(feedbackId, {
        targetId: values.targetId,
        note: values.note,
      });

      message.success('意见归并成功');
      form.resetFields();
      onSuccess();
      onCancel();
    } catch (error: any) {
      console.error('归并意见失败:', error);
      const errorMsg = error.response?.data?.message || error.message || '归并意见失败';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="归并意见"
      open={visible}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          取消
        </Button>,
        <Button key="submit" type="primary" loading={loading} onClick={handleSubmit}>
          确认归并
        </Button>,
      ]}
      width={500}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          label="目标意见ID"
          name="targetId"
          rules={[{ required: true, message: '请输入目标意见ID' }]}
          extra="请输入要归并到的目标意见的ID"
        >
          <InputNumber style={{ width: '100%' }} min={1} placeholder="请输入目标意见ID" />
        </Form.Item>

        <Form.Item
          label="归并说明"
          name="note"
          rules={[{ required: true, message: '请输入归并说明' }]}
        >
          <TextArea
            rows={4}
            placeholder="请说明归并原因，例如：与意见#XXX重复"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

import React, { useState } from 'react';
import { Modal, Form, Input, Button, message } from 'antd';
import { feedbackService } from '../../services/feedback.service';

const { TextArea } = Input;

interface RejectFeedbackModalProps {
  visible: boolean;
  feedbackId: number;
  onCancel: () => void;
  onSuccess: () => void;
}

export const RejectFeedbackModal: React.FC<RejectFeedbackModalProps> = ({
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

      await feedbackService.rejectFeedback(feedbackId, {
        reason: values.reason,
      });

      message.success('意见已拒绝');
      form.resetFields();
      onSuccess();
      onCancel();
    } catch (error: any) {
      console.error('拒绝意见失败:', error);
      const errorMsg = error.response?.data?.message || error.message || '拒绝意见失败';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="拒绝意见"
      open={visible}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          取消
        </Button>,
        <Button key="submit" type="primary" danger loading={loading} onClick={handleSubmit}>
          确认拒绝
        </Button>,
      ]}
      width={500}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          label="拒绝原因"
          name="reason"
          rules={[
            { required: true, message: '请输入拒绝原因' },
            { min: 10, message: '拒绝原因至少需要10个字符' },
          ]}
          extra="请详细说明拒绝原因，至少10个字符"
        >
          <TextArea
            rows={4}
            placeholder="请详细说明拒绝原因，例如：意见描述不清楚，无法定位问题，请补充详细信息"
            showCount
            minLength={10}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

import React, { useState } from 'react';
import { Modal, Form, Input, Button, message } from 'antd';
import { feedbackService } from '../../services/feedback.service';

const { TextArea } = Input;

interface CloseFeedbackModalProps {
  visible: boolean;
  feedbackId: number;
  onCancel: () => void;
  onSuccess: () => void;
}

export const CloseFeedbackModal: React.FC<CloseFeedbackModalProps> = ({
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

      await feedbackService.closeFeedback(feedbackId, {
        mrLink: values.mrLink,
        description: values.description,
      });

      message.success('意见已关闭');
      form.resetFields();
      onSuccess();
      onCancel();
    } catch (error: any) {
      console.error('关闭意见失败:', error);
      const errorMsg = error.response?.data?.message || error.message || '关闭意见失败';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="关闭意见"
      open={visible}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          取消
        </Button>,
        <Button key="submit" type="primary" loading={loading} onClick={handleSubmit}>
          确认关闭
        </Button>,
      ]}
      width={600}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          label="修复MR链接"
          name="mrLink"
          rules={[
            { required: true, message: '请输入修复MR链接' },
            { type: 'url', message: '请输入有效的URL' },
          ]}
          extra="请提供修复此问题的Merge Request链接"
        >
          <Input placeholder="https://gitlab.com/project/merge_requests/123" />
        </Form.Item>

        <Form.Item
          label="修复描述"
          name="description"
          rules={[{ required: true, message: '请输入修复描述' }]}
          extra="请描述如何修复此问题"
        >
          <TextArea
            rows={4}
            placeholder="请描述修复内容，例如：修复了登录页面样式问题，调整了按钮位置等"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

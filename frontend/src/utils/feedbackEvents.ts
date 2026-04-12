// 意见相关事件工具函数

/**
 * 触发意见变更事件
 * 用于通知模块配置页面更新意见数量
 */
export const triggerFeedbackChanged = () => {
  window.dispatchEvent(new CustomEvent('feedbackChanged'));
};

/**
 * 监听意见变更事件
 * @param callback 回调函数
 * @returns 清理函数
 */
export const listenFeedbackChanged = (callback: () => void) => {
  window.addEventListener('feedbackChanged', callback);
  return () => {
    window.removeEventListener('feedbackChanged', callback);
  };
};

import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { App, Spin } from 'antd';
import { useAuth } from '../contexts/AuthContext';

function OAuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setToken } = useAuth();
  const { message } = App.useApp();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // 防止在 React StrictMode 下重复执行
    if (hasProcessed.current) {
      return;
    }
    hasProcessed.current = true;

    const token = searchParams.get('token');
    const error = searchParams.get('error');

    if (error) {
      message.error('OAuth登录失败: ' + error);
      navigate('/login');
      return;
    }

    if (token) {
      localStorage.setItem('token', token);
      setToken(token);
      message.success('登录成功！');
      navigate('/dashboard');
    } else {
      message.error('未获取到登录凭证');
      navigate('/login');
    }
  }, [searchParams, navigate, setToken, message]);

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column',
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '100vh',
      background: '#f0f2f5'
    }}>
      <Spin size="large" />
      <div style={{ marginTop: 16, color: '#666' }}>正在处理登录...</div>
    </div>
  );
}

export default OAuthCallback;

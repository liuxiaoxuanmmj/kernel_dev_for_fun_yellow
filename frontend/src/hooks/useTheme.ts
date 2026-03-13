import { useState, useEffect } from 'react';

type Theme = 'light' | 'dark';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    // 初始化主题
    const savedMode = localStorage.getItem('loginDarkMode');
    if (savedMode) {
      setTheme(savedMode === 'true' ? 'dark' : 'light');
    }

    // 监听 storage 变化
    const handleStorageChange = () => {
      const mode = localStorage.getItem('loginDarkMode');
      if (mode) {
        setTheme(mode === 'true' ? 'dark' : 'light');
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // 轮询检查（用于同一窗口内的变化）
    const interval = setInterval(() => {
      const mode = localStorage.getItem('loginDarkMode');
      const newTheme = mode === 'true' ? 'dark' : 'light';
      if (newTheme !== theme) {
        setTheme(newTheme);
      }
    }, 500);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, [theme]);

  return {
    theme,
    isDark: theme === 'dark',
    isLight: theme === 'light',
    setTheme,
  };
}

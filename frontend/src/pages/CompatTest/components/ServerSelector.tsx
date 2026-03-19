import React, { useEffect, useState } from 'react';
import { Select, Spin } from 'antd';
import { compatTestService } from '../../../services/compatTest.service';
import type { Server } from '../../../types/compatTest';

interface ServerSelectorProps {
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export const ServerSelector: React.FC<ServerSelectorProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const [servers, setServers] = useState<Server[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadServers();
  }, []);

  const loadServers = async () => {
    setLoading(true);
    try {
      const data = await compatTestService.getServers();
      setServers(data);
    } catch (error) {
      console.error('Failed to load servers:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginBottom: 24 }}>
      <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
        选择运行服务器
      </label>
      <Select
        value={value}
        onChange={onChange}
        disabled={disabled}
        loading={loading}
        placeholder="请选择运行服务器"
        style={{ width: '100%' }}
        options={servers.map((server) => ({
          label: `${server.serverName} (${server.serverUrl})`,
          value: server.serverId,
        }))}
      />
    </div>
  );
};

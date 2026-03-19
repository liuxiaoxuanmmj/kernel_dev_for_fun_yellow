import React, { useEffect, useState } from 'react';
import { Select, Spin } from 'antd';
import { compatTestService } from '../../../services/compatTest.service';
import type { Device } from '../../../types/compatTest';

interface DeviceSelectorProps {
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export const DeviceSelector: React.FC<DeviceSelectorProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async () => {
    setLoading(true);
    try {
      const data = await compatTestService.getDevices();
      setDevices(data);
    } catch (error) {
      console.error('Failed to load devices:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginBottom: 24 }}>
      <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
        选择设备
      </label>
      <Select
        value={value}
        onChange={onChange}
        disabled={disabled}
        loading={loading}
        placeholder="请选择设备"
        style={{ width: '100%' }}
        options={devices.map((device) => ({
          label: `${device.deviceName} (${device.deviceSn})`,
          value: device.deviceId,
        }))}
      />
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Select, Spin } from 'antd';
import { compatTestService } from '../../../services/compatTest.service';
import type { Version } from '../../../types/compatTest';

interface VersionSelectorProps {
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export const VersionSelector: React.FC<VersionSelectorProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadVersions();
  }, []);

  const loadVersions = async () => {
    setLoading(true);
    try {
      const data = await compatTestService.getVersions();
      setVersions(data);
    } catch (error) {
      console.error('Failed to load versions:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginBottom: 24 }}>
      <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
        选择版本
      </label>
      <Select
        value={value}
        onChange={onChange}
        disabled={disabled}
        loading={loading}
        placeholder="请选择版本"
        style={{ width: '100%' }}
        options={versions.map((version) => ({
          label: `${version.version} - ${version.description}`,
          value: version.version,
        }))}
      />
    </div>
  );
};

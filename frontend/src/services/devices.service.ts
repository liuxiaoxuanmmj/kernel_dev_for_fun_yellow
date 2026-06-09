import api from './api'

export interface Device {
  device_id: string
  device_sn: string
  device_name?: string
  device_model?: string
  ip_address: string
  status: string
  forwarder_id?: string
}

export interface RemoteDevice extends Device {
  forwarder_id: string
  device_name: string
  device_model: string
}

export interface LocalDevice extends Device {
  device_name?: string
  device_model?: string
  cpu?: string
  ram?: string
  rom?: string
  storageDevice?: string
  ohosVersion?: string
  internalVersion?: string
  batteryLevel?: number
  assetCode?: string
}

export interface Forwarder {
  forwarder_id: string
  name: string
  host: string
  port: number
  supertest_port: number
  callback_url: string
  devices: RemoteDevice[]
  status: string
  registered_at: string
  last_heartbeat: string
}

export interface ForwarderResponse {
  forwarders: Forwarder[]
  total: number
  online: number
}

export interface DevicePoolInfo {
  device_model: string
  total_count: number
  available_count: number
  busy_count: number
  offline_count: number
  error_count: number
}

export interface DevicePoolWithType {
  device_pools: DevicePoolInfo[]
  total_devices: number
  total_available: number
  pool_type: 'remote' | 'local'
}

export interface DevicePoolResponse {
  device_pools: DevicePoolInfo[]
  total_devices: number
  total_available: number
  pools: DevicePoolWithType[]
}

export interface DevicePoolDetail extends DevicePoolInfo {
  devices: Device[]
}

const devicesService = {
  getLocalDevices: async (): Promise<LocalDevice[]> => {
    try {
      const response = await api.post('/dispatcher/devices/local/')
      const data = response.data
      if (data.success && Array.isArray(data.devices)) {
        return data.devices
      } else {
        console.warn('Invalid local devices response:', data.error)
        return []
      }
    } catch (err) {
      console.error('Error fetching local devices:', err)
      return []
    }
  },

  checkDevicesStatus: async (deviceSns: string[]): Promise<Record<string, { in_pool: boolean; status: string }>> => {
    try {
      const response = await api.post('/dispatcher/devices/check-status', { device_sns: deviceSns })
      const data = response.data
      if (data.success && data.device_statuses) {
        return data.device_statuses
      } else {
        console.warn('Invalid device status response:', data.error)
        return {}
      }
    } catch (err) {
      console.error('Error checking devices status:', err)
      return {}
    }
  },

  getRemoteDevices: async (): Promise<RemoteDevice[]> => {
    try {
      const response = await api.get<ForwarderResponse>('/dispatcher/forwarder/')
      const allDevices: RemoteDevice[] = []
      response.data.forwarders.forEach(forwarder => {
        forwarder.devices.forEach(device => {
          allDevices.push({
            ...device,
            forwarder_id: forwarder.forwarder_id
          })
        })
      })
      return allDevices
    } catch (err) {
      console.error('Error fetching remote devices:', err)
      return []
    }
  },

  getDevicePool: async (): Promise<DevicePoolResponse> => {
    try {
      const response = await api.get<DevicePoolResponse>('/dispatcher/device-pool/')
      return response.data
    } catch (err) {
      console.error('Error fetching device pool:', err)
      return {
        device_pools: [],
        total_devices: 0,
        total_available: 0,
        pools: []
      }
    }
  },

  getDevicePoolByModel: async (model: string): Promise<{ success: boolean; data?: DevicePoolDetail; message?: string }> => {
    try {
      const response = await api.get(`/dispatcher/device-pool/${encodeURIComponent(model)}/`)
      return response.data
    } catch (err) {
      console.error('Error fetching device pool by model:', err)
      return {
        success: false,
        message: '获取设备详情失败',
      }
    }
  },

  checkDevicesInfo: async (clientIp: string, deviceSns: string[]): Promise<{
    success: boolean
    results: Array<{ sn: string; updated: boolean; info?: Record<string, any> }>
  }> => {
    try {
      const response = await api.post('/dispatcher/devices/check-info', { clientIp, deviceSns })
      return response.data
    } catch (err) {
      console.error('Error checking devices info:', err)
      return { success: false, results: [] }
    }
  },

  getDevicesByModel: async (
    model: string,
    params?: { status?: string; skip?: number; take?: number }
  ): Promise<{ success: boolean; devices: Device[]; total: number; message?: string }> => {
    try {
      const queryParams = new URLSearchParams()
      if (params?.status) queryParams.append('status', params.status)
      if (params?.skip !== undefined) queryParams.append('skip', String(params.skip))
      if (params?.take !== undefined) queryParams.append('take', String(params.take))
      
      const queryString = queryParams.toString()
      const url = `/dispatcher/device-pool/${encodeURIComponent(model)}/devices/${queryString ? '?' + queryString : ''}`
      const response = await api.get(url)
      return response.data
    } catch (err) {
      console.error('Error fetching devices by model:', err)
      return {
        success: false,
        devices: [],
        total: 0,
        message: '获取设备列表失败',
      }
    }
  },
}

export default devicesService

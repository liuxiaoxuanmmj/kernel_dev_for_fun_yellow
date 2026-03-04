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

const devicesService = {
  /**
   * 获取本地设备列表
   * 
   * @returns Promise<LocalDevice[]>
   * 后端需要返回的数据结构:
   * {
   *   success: boolean,       // 请求是否成功
   *   devices: [              // 本地设备列表数组
   *     {
   *       device_id: string,        // 设备唯一标识符
   *       device_sn: string,        // 设备序列号
   *       device_name?: string,     // 设备名称 (可选)
   *       device_model?: string,    // 设备型号 (可选)
   *       ip_address: string,       // 设备IP地址
   *       status: string            // 设备状态 (online/offline/busy等)
   *     }
   *   ],
   *   ip_address: string,     // 本地IP地址
   *   error?: string          // 错误信息 (可选)
   * }
   */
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

  /**
   * 获取远程设备列表（通过forwarder）
   * 
   * @returns Promise<RemoteDevice[]>
   * 后端需要返回的数据结构:
   * {
   *   forwarders: [           // Forwarder列表数组
   *     {
   *       forwarder_id: string,    // Forwarder唯一标识符
   *       name: string,            // Forwarder名称
   *       host: string,            // 主机地址
   *       port: number,            // 端口号
   *       supertest_port: number,  // Supertest端口
   *       callback_url: string,    // 回调URL
   *       devices: [               // 该Forwarder下的设备列表
   *         {
   *           device_id: string,        // 设备唯一标识符
   *           device_sn: string,        // 设备序列号
   *           device_name: string,      // 设备名称
   *           device_model: string,     // 设备型号
   *           ip_address: string,       // 设备IP地址
   *           status: string,           // 设备状态
   *           forwarder_id: string      // 所属Forwarder ID
   *         }
   *       ],
   *       status: string,          // Forwarder状态 (online/offline)
   *       registered_at: string,   // 注册时间 (ISO 8601格式)
   *       last_heartbeat: string   // 最后心跳时间 (ISO 8601格式)
   *     }
   *   ],
   *   total: number,         // Forwarder总数
   *   online: number         // 在线Forwarder数量
   * }
   */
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
  }
}

export default devicesService

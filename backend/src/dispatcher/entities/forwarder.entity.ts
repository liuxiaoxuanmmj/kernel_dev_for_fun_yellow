export class ForwarderEntity {
  id: string;
  name: string;
  host: string;
  port: number;
  supertestPort: number;
  callbackUrl: string;
  status: string;
  registeredAt: Date;
  lastHeartbeat: Date;
  devices: DeviceEntity[];

  constructor(data: Partial<ForwarderEntity>) {
    Object.assign(this, data);
    this.devices = data.devices || [];
  }
}

// 转发器设备实体
class DeviceEntity {
  id: string;
  name: string;
  model: string;
  sn: string;
  ip: string;
  status: string;

  constructor(data: Partial<DeviceEntity>) {
    Object.assign(this, data);
  }
}

export class DeviceEntity {
  id: string;
  sn: string;
  model: string;
  ip: string;
  status: string;
  isLocal: boolean;
  forwarderId?: string;
  registeredAt: Date;
  lastHeartbeat: Date;

  constructor(data: Partial<DeviceEntity>) {
    Object.assign(this, data);
  }
}

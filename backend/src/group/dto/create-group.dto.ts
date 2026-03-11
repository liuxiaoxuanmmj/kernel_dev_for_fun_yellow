export class CreateGroupDto {
  name: string;
  plId?: string;
  seId?: string;
  xmteamId?: number;
  description?: string;
  memberIds?: string[];
}

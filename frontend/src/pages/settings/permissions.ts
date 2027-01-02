import type { Permission } from '../../api/orgs';

export const permissionLabels: Record<Permission, string> = {
  OWNER: 'Owner',
  EDITOR: 'Editor',
  VIEWER: 'Viewer',
};

export const permissionOptions = Object.entries(permissionLabels) as [Permission, string][];

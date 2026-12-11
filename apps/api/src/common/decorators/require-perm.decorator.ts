import { SetMetadata } from '@nestjs/common';

export const REQUIRED_PERMISSIONS_METADATA_KEY = 'required_permissions';
export const IS_PUBLIC_METADATA_KEY = 'is_public';

export const RequirePerm = (...perms: string[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_METADATA_KEY, perms);

export const Public = () => SetMetadata(IS_PUBLIC_METADATA_KEY, true);

import { SetMetadata } from '@nestjs/common';
export const ACCOUNT_RESOURCE_KEY = 'account:resource-action';
/** Apply only to authenticated, single-result, costly human API operations. */
export const AccountResource = (action: string) => SetMetadata(ACCOUNT_RESOURCE_KEY, action);

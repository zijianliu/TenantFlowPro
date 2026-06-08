import { SetMetadata } from '@nestjs/common';

export const DATA_SCOPE_KEY = 'dataScope';
export const DataScope = (scope: 'self' | 'department' | 'department_and_sub' | 'tenant' | 'all') =>
  SetMetadata(DATA_SCOPE_KEY, scope);

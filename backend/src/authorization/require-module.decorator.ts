import { SetMetadata } from '@nestjs/common';

export const CHECK_MODULE_ACCESS = 'checkModuleAccess';
export const CHECK_MODULE_ACCESS_PARAM = 'checkModuleAccessParam';

export const checkModuleAccess = (moduleName: string) =>
  SetMetadata(CHECK_MODULE_ACCESS, moduleName);

export const checkModuleAccessParam = (parameterName: string) =>
  SetMetadata(CHECK_MODULE_ACCESS_PARAM, parameterName);

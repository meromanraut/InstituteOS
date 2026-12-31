import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../common/enum/user.role.enum.js';
export const Roles = (...roles: UserRole[]) => SetMetadata('roles', roles);

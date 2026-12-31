import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Req,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UpdateUserDto } from './dto/update.user.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { Roles } from '../auth/decorators/role.decorator.js';
import { UserRole } from '../common/enum/user.role.enum.js';
import {
  UserResponseDto,
  UserListResponseDto,
} from './dto/userResponse.dto.js';
import { RoleGuard } from '../auth/guards/role.guard.js';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}
  @ApiOperation({
    summary: 'Get all users',
    description:
      'Returns users stored in the system. Requires ADMIN or TEACHER role.',
  })
  @ApiOkResponse({
    description: 'Users fetched successfully.',
    type: UserListResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid access token.',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient role permissions.',
  })
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Get('me')
  @UseGuards(JwtAuthGuard, RoleGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: "Get the currently logged-in user's own profile" })
  @ApiResponse({
    status: 200,
    description: 'Returns the profile of the authenticated user',
    type: UserResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid access token' })
  @ApiResponse({ status: 404, description: 'User not found' })
  getMe(
    @Req() req: Request & { user: { id: string } },
  ): Promise<{ message: string; userList: UserResponseDto }> {
    return this.usersService.findMe(req.user.id);
  }

  @ApiOperation({
    summary: 'Get user by ID',
    description: 'Returns a single user. Requires ADMIN role.',
  })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'User found successfully.',
    type: UserResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid access token.',
  })
  @ApiForbiddenResponse({
    description: 'Requires ADMIN role.',
  })
  @ApiNotFoundResponse({
    description: 'User not found.',
  })
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(UserRole.ADMIN)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @ApiOperation({
    summary: 'Update user by ID',
    description: 'Updates user details. Requires ADMIN role.',
  })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'User updated successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid update data.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid access token.',
  })
  @ApiForbiddenResponse({
    description: 'Requires ADMIN role.',
  })
  @ApiNotFoundResponse({
    description: 'User not found.',
  })
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @ApiOperation({
    summary: 'Delete user by ID',
    description: 'Deletes a user. Requires ADMIN role.',
  })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'User deleted successfully.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid access token.',
  })
  @ApiForbiddenResponse({
    description: 'Requires ADMIN role.',
  })
  @ApiNotFoundResponse({
    description: 'User not found.',
  })
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}

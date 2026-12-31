import { UserRole } from '../../common/enum/user.role.enum.js';
import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty({ example: 5 })
  id: string;

  @ApiProperty({ example: 'Roman Raut' })
  user_name: string;

  @ApiProperty({ example: 'roman@gmail.com' })
  email: string;

  @ApiProperty({ enum: UserRole })
  role: UserRole;

  @ApiProperty({ example: '9800000000' })
  phone: string;

  @ApiProperty()
  created_at: Date;

  @ApiProperty()
  updated_at: Date;
}

export class UserListResponseDto {
  @ApiProperty({
    example: 'Users fetched successfully',
  })
  message: string;

  @ApiProperty({
    type: [UserResponseDto],
  })
  userList: UserResponseDto[];
}

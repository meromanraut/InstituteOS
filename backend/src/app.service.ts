import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'InstituteOS API';
  }

  example(Body: any): any {
    const user = Body;
    if (Object.keys(user).length === 0) {
      throw new NotFoundException('User not found');
    }

    return {
      success: true,
      message: 'User found successfully',
      data: user,
    };
  }
}

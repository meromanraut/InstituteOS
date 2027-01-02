import { paginate, UsersQuery } from '../common/list.js';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../entity/user.entity.js';
import { UpdateUserDto } from './dto/update.user.dto.js';

import { removePassword } from '../utils/remove.password.js';
import { UserResponseDto } from './dto/userResponse.dto.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findAll(q: UsersQuery) {
    const qb = this.userRepository.createQueryBuilder('r');
    if (q.role) qb.andWhere('r.role = :role', { role: q.role });
    return paginate(
      qb,
      q,
      ['user_name', 'email', 'role', 'created_at', 'updated_at', 'id'],
      ['r.user_name', 'r.email', 'r.phone'],
    );
  }
  async findMe(
    id: string,
  ): Promise<{ message: string; userList: UserResponseDto }> {
    const user = await this.userRepository.findOne({
      where: { id: id },
    });
    if (!user) throw new NotFoundException('User not found');
    const safeUser = removePassword(user);
    return { message: 'User Profile:', userList: safeUser };
  }

  async findOne(
    id: string,
  ): Promise<{ message: string; userList: UserResponseDto }> {
    const user = await this.userRepository.findOne({
      where: { id: id },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    const safeUser = removePassword(user);
    return { message: 'User Found Successfully', userList: safeUser };
  }

  async update(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { id: id },
    });

    if (!user) {
      throw new NotFoundException('No User Found');
    }

    await this.userRepository.update(id, updateUserDto);

    return {
      message: 'User Updated Successfully',
    };
  }

  async remove(id: string): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { id: id },
    });

    if (!user) {
      throw new NotFoundException('No User Found');
    }

    await this.userRepository.delete(user.id);

    return {
      message: 'User deleted successfully',
    };
  }
}

import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import type { RegisterUserDto } from '../auth/dto/register.dto.js';
import { UserEntity } from './entities/user.entity.js';

export type PublicUser = Pick<
  UserEntity,
  'id' | 'name' | 'email' | 'role' | 'createdAt'
>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async registerUser(payload: RegisterUserDto): Promise<PublicUser> {
    const email = payload.email.trim().toLowerCase();
    if (await this.findOne(email)) {
      throw new ConflictException('User with this email already exists');
    }

    const user = this.userRepository.create({
      name: payload.name,
      email,
    });
    user.password = payload.password;

    try {
      const savedUser = await this.userRepository.save(user);
      return {
        id: savedUser.id,
        name: savedUser.name,
        email: savedUser.email,
        role: savedUser.role,
        createdAt: savedUser.createdAt,
      };
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException('User with this email already exists');
      }
      throw error;
    }
  }

  findOne(email: string): Promise<UserEntity | null> {
    return this.userRepository.findOne({
      where: { email },
    });
  }
}

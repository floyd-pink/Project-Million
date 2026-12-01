import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service.js';
import type { PublicUser } from '../users/users.service.js';
import type { LoginUserDto } from './dto/login.dto.js';
import type { RegisterUserDto } from './dto/register.dto.js';

export interface LoginResponse {
  accessToken: string;
  user: {
    name: string;
    email: string;
    role: string;
  };
}
@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterUserDto): Promise<{
    user: PublicUser;
  }> {
    const user = await this.usersService.registerUser(dto);
    return { user };
  }

  async login(dto: LoginUserDto): Promise<LoginResponse> {
    const user = await this.usersService.findOne(dto.email.trim().toLowerCase());
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('User not found');
    }

    const accessToken = await this.createAccessToken(user.id);
    return {
      accessToken: accessToken,
      user: {
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  private createAccessToken(userId: number): Promise<string> {
    return this.jwtService.signAsync({ sub: userId });
  }
}

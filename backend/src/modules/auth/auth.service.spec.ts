import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service.js';
import type { UsersService } from '../users/users.service.js';
import type { UserEntity } from '../users/entities/user.entity.js';

describe('AuthService', () => {});

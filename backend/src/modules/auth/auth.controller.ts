import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { LoginUserDto } from './dto/login.dto.js';
import { RegisterUserDto } from './dto/register.dto.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { SetMetadata, UseGuards } from '@nestjs/common';
import {
  AUTH_RATE_LIMIT_ACTION,
  AuthRateLimitGuard,
} from './guards/auth-rate-limit.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @UseGuards(AuthRateLimitGuard)
  @SetMetadata(AUTH_RATE_LIMIT_ACTION, 'register')
  register(@Body() dto: RegisterUserDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @UseGuards(AuthRateLimitGuard)
  @SetMetadata(AUTH_RATE_LIMIT_ACTION, 'login')
  login(@Body() dto: LoginUserDto) {
    return this.authService.login(dto);
  }
}

import {
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { RedisService } from '../../redis/redis.service.js';

export const AUTH_RATE_LIMIT_ACTION = 'authRateLimitAction';

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  private readonly max: number;
  private readonly windowSeconds: number;

  constructor(
    private readonly redis: RedisService,
    private readonly reflector: Reflector,
    config: ConfigService,
  ) {
    this.max = Number(config.getOrThrow<string>('AUTH_RATE_LIMIT_MAX'));
    this.windowSeconds = Number(
      config.getOrThrow<string>('AUTH_RATE_LIMIT_WINDOW_SECONDS'),
    );

    if (!Number.isInteger(this.max) || this.max < 1) {
      throw new Error('AUTH_RATE_LIMIT_MAX must be a positive integer');
    }
    if (!Number.isInteger(this.windowSeconds) || this.windowSeconds < 1) {
      throw new Error(
        'AUTH_RATE_LIMIT_WINDOW_SECONDS must be a positive integer',
      );
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const action = this.reflector.get<'login' | 'register'>(
      AUTH_RATE_LIMIT_ACTION,
      context.getHandler(),
    );
    if (!action) throw new Error('Missing auth rate-limit action');

    const request = context.switchToHttp().getRequest<Request>();
    const ip = request.ip ?? request.socket.remoteAddress;
    if (!ip) throw new ServiceUnavailableException('Client IP unavailable');

    let count: number;
    try {
      count = await this.redis.incrementWithWindow(
        `ratelimit:${action}:${ip}`,
        this.windowSeconds,
      );
    } catch {
      throw new ServiceUnavailableException('Rate limiter unavailable');
    }

    if (count > this.max) {
      throw new HttpException(
        'Too many requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}

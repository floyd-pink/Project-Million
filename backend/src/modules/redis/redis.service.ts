import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis;

  constructor(config: ConfigService) {
    const host = config.getOrThrow<string>('REDIS_HOST');
    const port = Number(config.getOrThrow<string>('REDIS_PORT'));

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('REDIS_PORT must be a valid port');
    }

    this.client = new Redis({
      host,
      port,
      connectTimeout: Number(
        config.getOrThrow<string>('REDIS_CONNECT_TIMEOUT_MS'),
      ),
      enableOfflineQueue: false,
    });
  }

  get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    await this.client.set(key, value, 'EX', ttlSeconds);
  }

  async delete(key: string): Promise<void> {
    await this.client.del(key);
  }
  async incrementWithWindow(
    key: string,
    windowSeconds: number,
  ): Promise<number> {
    const result = await this.client.eval(
      `local count = redis.call('INCR', KEYS[1])
     if count == 1 then
       redis.call('EXPIRE', KEYS[1], ARGV[1])
     end
     return count`,
      1,
      key,
      windowSeconds,
    );

    if (typeof result !== 'number') {
      throw new Error('Redis counter returned a non-number');
    }

    return result;
  }
  onModuleDestroy(): void {
    this.client.disconnect();
  }
}

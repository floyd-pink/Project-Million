import { ConflictException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { UsersService } from './users.service.js';
import { UserEntity } from './entities/user.entity.js';

describe('UsersService', () => {
  const repository = {
    findOne: vi.fn(),
    create: vi.fn((value: Partial<UserEntity>) => Object.assign(new UserEntity(), value)),
    save: vi.fn(async (user: UserEntity) => {
      await user.hashPassword();
      return Object.assign(user, { id: 1, role: 'USER' as const, createdAt: new Date() });
    }),
  };
  let service: UsersService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new UsersService(repository as unknown as Repository<UserEntity>);
  });

  it('creates a user without exposing the password hash', async () => {
    repository.findOne.mockResolvedValue(null);
    const result = await service.registerUser({
      name: 'Sam',
      email: 'SAM@example.com',
      password: 'correct-password',
    });

    expect(result.email).toBe('sam@example.com');
    expect(result).not.toHaveProperty('passwordHash');
    expect(repository.save.mock.calls[0][0].passwordHash).toMatch(/^\$2/);
  });

  it('rejects a duplicate email', async () => {
    repository.findOne.mockResolvedValue({ id: 1 });
    await expect(
      service.registerUser({ name: 'Sam', email: 'sam@example.com', password: 'password' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(repository.save).not.toHaveBeenCalled();
  });
});

import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { IProfileRepository } from '../interfaces/profile.repository.interface';
import type { ProfileEntity, UserRole } from '../interfaces/types';
import type { Profile } from '@prisma/client';

/**
 * Prisma implementation of IProfileRepository
 */
export class PrismaProfileRepository extends BasePrismaRepository implements IProfileRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async getById(id: string): Promise<ProfileEntity | null> {
    const profile: Profile | null = await this.db.profile.findUnique({
      where: { id },
    });

    if (!profile) return null;

    return {
      id: profile.id,
      role: profile.role as UserRole,
      createdAt: profile.createdAt,
    };
  }
}

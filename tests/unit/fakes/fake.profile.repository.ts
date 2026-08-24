import type { IProfileRepository } from '@/lib/repositories/interfaces/profile.repository.interface';
import type { ProfileEntity } from '@/lib/repositories/interfaces/types';

export class FakeProfileRepository implements IProfileRepository {
  private profiles: Map<string, ProfileEntity> = new Map();

  async getById(id: string): Promise<ProfileEntity | null> {
    return this.profiles.get(id) ?? null;
  }

  // Test helper
  seed(profile: ProfileEntity): void {
    this.profiles.set(profile.id, profile);
  }

  clear(): void {
    this.profiles.clear();
  }
}

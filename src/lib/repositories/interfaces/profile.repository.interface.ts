import type { ProfileEntity } from './types';

/**
 * Interface for User Profile Data Access
 */
export interface IProfileRepository {
  /**
   * Retrieves profile by Supabase Auth user ID (UUID).
   */
  getById(id: string): Promise<ProfileEntity | null>;
}

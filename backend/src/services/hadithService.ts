import { FilterQuery } from 'mongoose';
import { Hadith, IHadith } from '../models/Hadith';

export interface HadithListParams {
  category?: string;
  page?: number;
  limit?: number;
}

export interface HadithSearchParams {
  query: string;
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Abstraction over "where hadith content comes from". The default
 * implementation reads from the local MongoDB Hadith collection, which is
 * populated ONLY via:
 *  - scripts/seed-hadith.ts (a tiny, explicitly-marked placeholder set), or
 *  - scripts/import-hadith.ts (a stub for a future verified/licensed import,
 *    e.g. from the sunnah.com API or a vetted dataset).
 *
 * Never generate hadith text from model memory. This interface exists so a
 * real verified-source-backed implementation can be swapped in later
 * without touching controllers.
 */
export interface HadithProvider {
  list(params: HadithListParams): Promise<PaginatedResult<IHadith>>;
  getById(id: string): Promise<IHadith | null>;
  search(params: HadithSearchParams): Promise<PaginatedResult<IHadith>>;
  listCategories(): Promise<string[]>;
}

export class MongoHadithProvider implements HadithProvider {
  async list({ category, page = 1, limit = 20 }: HadithListParams): Promise<PaginatedResult<IHadith>> {
    const filter: FilterQuery<IHadith> = {};
    if (category) filter.category = category;

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Hadith.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Hadith.countDocuments(filter),
    ]);

    return { items, total, page, limit };
  }

  async getById(id: string): Promise<IHadith | null> {
    return Hadith.findById(id);
  }

  async search({ query, page = 1, limit = 20 }: HadithSearchParams): Promise<PaginatedResult<IHadith>> {
    const filter: FilterQuery<IHadith> = query
      ? { $text: { $search: query } }
      : {};

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Hadith.find(filter).skip(skip).limit(limit),
      Hadith.countDocuments(filter),
    ]);

    return { items, total, page, limit };
  }

  async listCategories(): Promise<string[]> {
    return Hadith.distinct('category');
  }
}

let providerInstance: HadithProvider = new MongoHadithProvider();

export function getHadithProvider(): HadithProvider {
  return providerInstance;
}

export function setHadithProvider(provider: HadithProvider): void {
  providerInstance = provider;
}

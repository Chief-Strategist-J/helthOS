import { Pool } from 'pg';
import { ICD10Code, ICD10SearchParams } from './types';
import { rowToCamel } from '../../shared/utils';
import { DatabaseError } from '../../shared/errors';

export class ICD10Repository {
  constructor(private readonly pool: Pool) {}

  async search(params: ICD10SearchParams): Promise<ICD10Code[]> {
    try {
      const result = await this.pool.query(
        `SELECT * FROM icd10_codes
         WHERE description ILIKE $1 OR code ILIKE $2
         ORDER BY
           CASE WHEN code ILIKE $2 THEN 0 ELSE 1 END,
           code ASC
         LIMIT $3`,
        [`%${params.query}%`, `${params.query}%`, params.limit]
      );
      return result.rows.map((r) => rowToCamel<ICD10Code>(r));
    } catch (err) {
      throw new DatabaseError('Failed to search ICD-10 codes', err);
    }
  }

  async findByCode(code: string): Promise<ICD10Code | null> {
    try {
      const result = await this.pool.query(
        'SELECT * FROM icd10_codes WHERE code = $1',
        [code.toUpperCase()]
      );
      if (result.rows.length === 0) return null;
      return rowToCamel<ICD10Code>(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to find ICD-10 code', err);
    }
  }
}

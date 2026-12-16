import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

// Escapes LIKE wildcards so user input is matched literally.
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

// Adds a "column contains value" condition when value is set.
// Case-insensitive (ILIKE) by default.
export function andWhereContains<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  column: string,
  param: string,
  value: string | undefined,
  operator: 'ILIKE' | 'LIKE' = 'ILIKE',
): SelectQueryBuilder<T> {
  if (!value) return qb;

  return qb.andWhere(`${column} ${operator} :${param}`, {
    [param]: `%${escapeLike(value)}%`,
  });
}

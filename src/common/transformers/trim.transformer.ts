import { Transform } from 'class-transformer';

// Trims string query params and turns blank values into undefined, so
// services can treat "not provided" and "   " the same way.
export function TrimToUndefined(): PropertyDecorator {
  return Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  });
}

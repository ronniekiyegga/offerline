const DURATION_UNITS = ["ms", "s", "m", "h", "d", "w", "y"] as const;

function isDigits(value: string): boolean {
  if (value.length === 0) return false;
  for (const character of value) {
    if (character < "0" || character > "9") return false;
  }
  return true;
}

export function isValidJwtExpiresIn(value: string): boolean {
  if (isDigits(value)) return true;
  for (const unit of DURATION_UNITS) {
    if (!value.endsWith(unit)) continue;
    return isDigits(value.slice(0, -unit.length));
  }
  return false;
}

export function resolveJwtExpiresIn(value: string | undefined): string | number {
  const expiry = value?.trim();
  if (!expiry) return "7d";
  if (isDigits(expiry)) return Number(expiry);
  return expiry;
}

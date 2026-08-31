const KEY_PREFIX_REGEX = /^[A-Za-z]{2}$/;
const TICKET_KEY_REGEX = /^([A-Za-z]{2})-(\d+)$/;

export function normalizeKeyPrefix(prefix: string): string {
  return prefix.trim().toUpperCase();
}

export function isValidKeyPrefix(prefix: string): boolean {
  return KEY_PREFIX_REGEX.test(prefix.trim());
}

export function formatTicketKey(keyPrefix: string, ticketNumber: number): string {
  return `${normalizeKeyPrefix(keyPrefix)}-${ticketNumber}`;
}

export function parseTicketKeySearch(search: string): { ticketNumber: number } | null {
  const trimmed = search.trim();
  const directNumber = /^\d+$/.test(trimmed) ? parseInt(trimmed, 10) : NaN;
  if (!Number.isNaN(directNumber)) {
    return { ticketNumber: directNumber };
  }

  const match = trimmed.match(TICKET_KEY_REGEX);
  if (!match) return null;

  return { ticketNumber: parseInt(match[2], 10) };
}

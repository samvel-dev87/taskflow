export function formatTicketKey(keyPrefix: string, ticketNumber: number): string {
  return `${keyPrefix.toUpperCase()}-${ticketNumber}`;
}

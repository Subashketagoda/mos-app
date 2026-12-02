export type SalonBranch = 'Nawala' | 'Negombo';

export const SALON_BRANCHES: SalonBranch[] = ['Nawala', 'Negombo'];

export interface ParsedBookingNotes {
  branch?: SalonBranch;
  service: string;
}

/**
 * Extracts an optional leading `[Nawala]` / `[Negombo]` branch tag and service text
 * from an appointment's `notes` string so branch selection works without schema changes.
 */
export function parseBookingNotes(rawNotes: string): ParsedBookingNotes {
  const trimmed = rawNotes.trim();
  const match = /^\[(Nawala|Negombo)\]\s*(.*)$/is.exec(trimmed);
  if (!match) {
    return { service: trimmed };
  }
  const branch: SalonBranch =
    match[1].toLowerCase() === 'nawala' ? 'Nawala' : 'Negombo';
  return {
    branch,
    service: match[2].trim(),
  };
}

/**
 * Formats the selected salon branch and service text into `appointment.notes`.
 */
export function formatBookingNotes(branch: SalonBranch | '', service: string): string {
  const cleanService = service.trim();
  if (!branch) return cleanService;
  return cleanService ? `[${branch}] ${cleanService}` : `[${branch}]`;
}

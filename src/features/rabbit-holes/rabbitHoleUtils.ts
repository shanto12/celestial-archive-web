import type { DomainId } from "../../types/data";

export const ALL_DOMAIN_IDS: DomainId[] = [
  "01-channeling",
  "02-remote-viewing",
  "03-ufo-crashes",
  "04-contact-abduction",
  "05-ancient-myth",
  "06-esotericism",
  "07-afterlife-nde",
  "08-modern-lore",
  "09-interviews-social",
  "10-psychedelics-shamanism",
  "11-megaliths-anomalies",
  "12-consciousness-physics",
  "13-mysticism-astral-energy",
  "14-alchemy-sound-healing",
  "15-cycles-memory-nonlocal",
];

const KNOWN_DOMAINS = new Set<string>(ALL_DOMAIN_IDS);

export interface WhyInterestingSegment {
  domainId: DomainId | null;
  text: string;
}

/**
 * Parses "[02-remote-viewing] Some rationale. [05-ancient-myth] Another rationale."
 * into clean per-domain attribution segments.
 */
export function parseWhyInteresting(raw: string): WhyInterestingSegment[] {
  const regex = /\[([0-9]{2}-[a-z-]+)\]\s*/g;
  const matches: Array<{ index: number; len: number; tag: string }> = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    matches.push({ index: match.index, len: match[0].length, tag: match[1] });
  }

  if (matches.length === 0) {
    return raw.trim() ? [{ domainId: null, text: raw.trim() }] : [];
  }

  const segments: WhyInterestingSegment[] = [];
  if (matches[0].index > 0) {
    const lead = raw.slice(0, matches[0].index).trim();
    if (lead) segments.push({ domainId: null, text: lead });
  }

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const start = m.index + m.len;
    const end = i + 1 < matches.length ? matches[i + 1].index : raw.length;
    const text = raw.slice(start, end).trim();
    if (text) {
      segments.push({
        domainId: KNOWN_DOMAINS.has(m.tag) ? (m.tag as DomainId) : null,
        text,
      });
    }
  }
  return segments;
}

export function isCanonicalSourceId(value: string): boolean {
  return /^src-[a-z0-9-]+$/.test(value.trim());
}

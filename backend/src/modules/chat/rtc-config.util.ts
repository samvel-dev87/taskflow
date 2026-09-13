export type IceServerConfig = {
  urls: string | string[];
  username?: string;
  credential?: string;
};

const GOOGLE_STUN = "stun:stun.l.google.com:19302";
const METERED_STUN = "stun:stun.relay.metered.ca:80";

/** Expand a single Metered URL into UDP/TCP/TLS relays, or keep comma-separated URLs as-is. */
export function expandTurnUrls(turnUrl: string): string[] {
  const configured = turnUrl
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);
  if (configured.length > 1) return configured;

  const single = configured[0];
  if (!single) return [];

  const hostMatch = single.match(/([a-z0-9.-]*relay\.metered\.ca)/i);
  if (hostMatch?.[1]) {
    const host = hostMatch[1];
    return [
      `turn:${host}:80`,
      `turn:${host}:80?transport=tcp`,
      `turn:${host}:443`,
      `turns:${host}:443?transport=tcp`,
    ];
  }

  return [single];
}

export function buildIceServers(
  turnUrl?: string,
  username?: string,
  credential?: string,
): IceServerConfig[] {
  const iceServers: IceServerConfig[] = [{ urls: GOOGLE_STUN }];
  if (!turnUrl) return iceServers;

  const urls = expandTurnUrls(turnUrl);
  if (urls.length === 0) return iceServers;

  if (urls.some((url) => /metered\.ca/i.test(url))) {
    iceServers.push({ urls: METERED_STUN });
  }

  iceServers.push({
    urls: urls.length === 1 ? urls[0]! : urls,
    ...(username ? { username } : {}),
    ...(credential ? { credential } : {}),
  });

  return iceServers;
}

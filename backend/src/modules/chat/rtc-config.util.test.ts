import { buildIceServers, expandTurnUrls } from "./rtc-config.util";

describe("expandTurnUrls", () => {
  it("expands a single Metered URL into UDP, TCP, and TLS relays", () => {
    expect(expandTurnUrls("turns:global.relay.metered.ca:443?transport=tcp")).toEqual([
      "turn:global.relay.metered.ca:80",
      "turn:global.relay.metered.ca:80?transport=tcp",
      "turn:global.relay.metered.ca:443",
      "turns:global.relay.metered.ca:443?transport=tcp",
    ]);
  });

  it("keeps comma-separated URLs as-is", () => {
    expect(expandTurnUrls("turn:example.com:3478, turns:example.com:443")).toEqual([
      "turn:example.com:3478",
      "turns:example.com:443",
    ]);
  });

  it("keeps a non-Metered single URL", () => {
    expect(expandTurnUrls("turn:my-vps.example.com:3478")).toEqual([
      "turn:my-vps.example.com:3478",
    ]);
  });
});

describe("buildIceServers", () => {
  it("returns Google STUN when TURN is not configured", () => {
    expect(buildIceServers()).toEqual([{ urls: "stun:stun.l.google.com:19302" }]);
  });

  it("includes Metered STUN plus all relay URLs with credentials", () => {
    expect(
      buildIceServers(
        "turns:global.relay.metered.ca:443?transport=tcp",
        "user-1",
        "secret+plus",
      ),
    ).toEqual([
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun.relay.metered.ca:80" },
      {
        urls: [
          "turn:global.relay.metered.ca:80",
          "turn:global.relay.metered.ca:80?transport=tcp",
          "turn:global.relay.metered.ca:443",
          "turns:global.relay.metered.ca:443?transport=tcp",
        ],
        username: "user-1",
        credential: "secret+plus",
      },
    ]);
  });
});

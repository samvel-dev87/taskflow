import { markUserJoinedWorkspace, markUserLeftWorkspace, getOnlineUserIds, resetPresenceStore } from "./presence.store";

describe("presence.store", () => {
  beforeEach(() => {
    resetPresenceStore();
  });

  it("tracks user as online after first join", () => {
    expect(markUserJoinedWorkspace("ws1", "u1")).toBe(true);
    expect(getOnlineUserIds("ws1")).toEqual(["u1"]);
  });

  it("does not duplicate online state for multiple sockets", () => {
    expect(markUserJoinedWorkspace("ws1", "u1")).toBe(true);
    expect(markUserJoinedWorkspace("ws1", "u1")).toBe(false);
    expect(markUserLeftWorkspace("ws1", "u1")).toBe(false);
    expect(markUserLeftWorkspace("ws1", "u1")).toBe(true);
    expect(getOnlineUserIds("ws1")).toEqual([]);
  });
});

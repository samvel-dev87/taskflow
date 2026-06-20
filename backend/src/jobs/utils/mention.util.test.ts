import { parseMentions } from "./mention.util";

describe("parseMentions", () => {
  const members = [
    { id: "u1", name: "Alice Smith", email: "alice@example.com" },
    { id: "u2", name: "Bob Jones", email: "bob@example.com" },
  ];

  it("matches @email mentions", () => {
    const ids = parseMentions("Hey @bob@example.com please review", members);
    expect(ids).toEqual(["u2"]);
  });

  it("matches @name mentions (case insensitive)", () => {
    const ids = parseMentions("@alice smith can you help?", members);
    expect(ids).toEqual(["u1"]);
  });

  it("returns unique ids and ignores unknown mentions", () => {
    const ids = parseMentions("@Unknown Person @Alice Smith @alice@example.com", members);
    expect(ids.sort()).toEqual(["u1"]);
  });
});

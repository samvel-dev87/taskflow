export function parseMentions(
  content: string,
  members: Array<{ id: string; name: string; email: string }>,
): string[] {
  const mentionedIds = new Set<string>();
  const lowerContent = content.toLowerCase();

  for (const member of members) {
    if (content.includes(`@${member.email}`)) {
      mentionedIds.add(member.id);
    }

    if (lowerContent.includes(`@${member.name.toLowerCase()}`)) {
      mentionedIds.add(member.id);
    }
  }

  return [...mentionedIds];
}

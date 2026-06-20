import { Avatar } from "antd";
import type { AvatarProps } from "antd";

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: AvatarProps["size"];
  style?: React.CSSProperties;
  isOnline?: boolean;
}

function dotSize(size: AvatarProps["size"]): number {
  if (typeof size === "number") return Math.max(8, Math.round(size * 0.28));
  if (size === "large") return 12;
  if (size === "default") return 10;
  return 8;
}

export default function UserAvatar({
  name,
  avatarUrl,
  size = "small",
  style,
  isOnline,
}: UserAvatarProps) {
  const src = avatarUrl?.trim() ? avatarUrl : undefined;
  const badgeSize = dotSize(size);

  const avatar = (
    <Avatar src={src} size={size} style={{ background: "#6366f1", flexShrink: 0, ...style }}>
      {name.charAt(0).toUpperCase()}
    </Avatar>
  );

  if (isOnline === undefined) return avatar;

  return (
    <span style={{ position: "relative", display: "inline-flex", flexShrink: 0 }}>
      {avatar}
      {isOnline && (
        <span
          aria-label="Online"
          style={{
            position: "absolute",
            right: 0,
            bottom: 0,
            width: badgeSize,
            height: badgeSize,
            borderRadius: "50%",
            background: "#22c55e",
            border: "2px solid #fff",
            boxSizing: "border-box",
          }}
        />
      )}
    </span>
  );
}

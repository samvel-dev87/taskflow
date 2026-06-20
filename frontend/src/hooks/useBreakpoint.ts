import { Grid } from "antd";

export interface BreakpointState {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  xs: boolean;
  sm: boolean;
  md: boolean;
  lg: boolean;
  xl: boolean;
}

export function useBreakpoint(): BreakpointState {
  const screens = Grid.useBreakpoint();

  const lg = screens.lg ?? false;
  const md = screens.md ?? false;
  const sm = screens.sm ?? false;
  const xs = screens.xs ?? true;

  return {
    xs,
    sm,
    md,
    lg,
    xl: screens.xl ?? false,
    isMobile: !md,
    isTablet: md && !lg,
    isDesktop: lg,
  };
}

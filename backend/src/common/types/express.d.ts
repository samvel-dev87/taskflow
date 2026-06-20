import type { JwtPayload, WorkspaceMemberContext } from "./index";

declare global {
  namespace Express {
    // Overrides passport's Express.User with our JWT payload shape
    interface User extends JwtPayload {}

    interface Request {
      workspaceMember?: WorkspaceMemberContext;
    }
  }
}

export {};

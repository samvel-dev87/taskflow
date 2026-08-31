/** Set to true when Google OAuth is configured and ready to use. */
export const GOOGLE_AUTH_ENABLED = false;

export const GOOGLE_AUTH_URL = `${import.meta.env["VITE_API_URL"] ?? "/api/v1"}/auth/google`;

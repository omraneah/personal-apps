import { createAuthClient } from "better-auth/react";
import { AUTH_BASE_PATH } from "./auth-config";

// Same-origin; auth API lives under AUTH_BASE_PATH.
export const authClient = createAuthClient({ basePath: AUTH_BASE_PATH });

import { createAuthClient } from "better-auth/react";
import { JOURNAL_AUTH_BASE_PATH } from "./auth-config";

// Same-origin; the journal's auth API is namespaced under JOURNAL_AUTH_BASE_PATH.
export const authClient = createAuthClient({ basePath: JOURNAL_AUTH_BASE_PATH });

// Pull to refresh: per-user data is reloaded, and content only if it changed.

import { checkContentVersion } from "./content";
import { invalidate } from "./memo";

export async function refreshAll() {
  invalidate();
  await checkContentVersion(true);
}

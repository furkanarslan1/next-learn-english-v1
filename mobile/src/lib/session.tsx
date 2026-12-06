import type { Session } from "@supabase/supabase-js";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { getProfile, type Profile } from "./api";
import { invalidate } from "./memo";
import { clearReminders } from "./notifications";
import { identifyPurchaser, syncPlanIfChanged } from "./purchases";
import { effectivePlan } from "./shared";
import { supabase } from "./supabase";

type SessionState = {
  /** false until the stored session (and its profile) has been read. */
  ready: boolean;
  session: Session | null;
  /** null: signed out or no profile row; undefined: couldn't be loaded (offline). */
  profile: Profile | null | undefined;
  /** Re-reads the profile (after a nickname change, a finished session ...). */
  refreshProfile: () => Promise<void>;
};

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null | undefined>(null);

  const refreshProfile = useCallback(async () => {
    try {
      setProfile(await getProfile());
    } catch {
      // Offline: keep what we have.
    }
  }, []);

  useEffect(() => {
    let alive = true;

    const apply = async (next: Session | null) => {
      if (!alive) return;
      if (next) {
        // Session and profile change together, so a signed-in user without a
        // loaded profile never flashes the nickname screen.
        let p: Profile | null | undefined;
        try {
          p = await getProfile();
        } catch {
          p = undefined; // offline: unknown, not "no nickname"
        }
        if (!alive) return;
        setSession(next);
        setProfile(p);
        // Store purchases belong to this user; catch up on renewals/cancellations.
        void identifyPurchaser(next.user.id)
          .then(() => (p ? syncPlanIfChanged(effectivePlan(p)) : false))
          .then(async (changed) => {
            if (changed && alive) setProfile(await getProfile());
          })
          .catch(() => {});
      } else {
        setSession(null);
        setProfile(null);
        // Another account on this phone must not get this one's reminders.
        void clearReminders().catch(() => {});
        void identifyPurchaser(null).catch(() => {});
      }
      if (alive) setReady(true);
    };

    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      // Token refreshes don't change who is signed in. The profile query runs
      // outside the callback: awaiting Supabase calls inside it can deadlock.
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        // Another account must never see the previous one's cached progress.
        if (event !== "USER_UPDATED") invalidate();
        setTimeout(() => apply(next), 0);
      }
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return (
    <SessionContext value={{ ready, session, profile, refreshProfile }}>{children}</SessionContext>
  );
}

export function useSession() {
  const value = use(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}

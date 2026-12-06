import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

type LoadState<T> = {
  data: T | undefined;
  error: string | null;
  loading: boolean;
  /** Loads again; `silent` keeps the current data on screen while it loads. */
  reload: (silent?: boolean) => Promise<void>;
};

/**
 * Loads data when the screen gains focus (so coming back from a study session
 * shows fresh progress). Content itself is cached on the device (lib/content),
 * so a refocus mostly costs one small progress query.
 */
export function useLoad<T>(load: () => Promise<T>, key = ""): LoadState<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const loadRef = useRef(load);
  const hasData = useRef(false);

  useEffect(() => {
    loadRef.current = load;
  });

  const reload = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const next = await loadRef.current();
      hasData.current = true;
      setData(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload(hasData.current);
      // `key` reloads when the screen's parameters change.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reload, key]),
  );

  return { data, error, loading, reload };
}

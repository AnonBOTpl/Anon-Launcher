import i18n from "@/lib/i18n";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { InstanceManifest } from "@/types/instance";

interface UseInstancesResult {
  instances: InstanceManifest[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

interface InstancesSnapshot {
  instances: InstanceManifest[];
  loading: boolean;
  error: string | null;
}

let snapshot: InstancesSnapshot = { instances: [], loading: true, error: null };
let cache: InstanceManifest[] | null = null;
let inflight: Promise<InstanceManifest[]> | null = null;
const listeners = new Set<() => void>();

function setSnapshot(next: InstancesSnapshot): void {
  snapshot = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): InstancesSnapshot {
  return snapshot;
}

function fetchInstances(force = false): Promise<InstanceManifest[]> {
  if (inflight) {
    return force
      ? inflight.then(
          () => fetchInstances(true),
          () => fetchInstances(true),
        )
      : inflight;
  }
  if (cache && !force) {
    return Promise.resolve(cache);
  }

  inflight = (async () => {
    setSnapshot({ instances: cache ?? [], loading: true, error: null });
    try {
      const result = await invoke<InstanceManifest[]>("list_instances");
      cache = result;
      setSnapshot({ instances: result, loading: false, error: null });
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : i18n.t("errors.loadFailed");
      setSnapshot({ instances: cache ?? [], loading: false, error: message });
      throw err;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

export function useInstances(): UseInstancesResult {
  const { instances, loading, error } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getSnapshot,
  );

  useEffect(() => {
    if (!cache) {
      fetchInstances().catch(() => {});
    }
  }, []);

  const refresh = useCallback(() => {
    fetchInstances(true).catch(() => {});
  }, []);

  return { instances, loading, error, refresh };
}

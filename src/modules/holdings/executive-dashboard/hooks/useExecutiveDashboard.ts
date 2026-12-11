import { useState, useEffect, useCallback, useRef } from "react";
import { ExecutiveDashboardResponse } from "@/modules/holdings/executive-dashboard/types/executive-dashboard.schema";

const CLIENT_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes
let cachedDashboardData: {
  data: ExecutiveDashboardResponse;
  expiresAt: number;
} | null = null;

export function useExecutiveDashboard() {
  const [data, setData] = useState<ExecutiveDashboardResponse | null>(() =>
    cachedDashboardData && cachedDashboardData.expiresAt > Date.now()
      ? cachedDashboardData.data
      : null
  );
  const [isLoading, setIsLoading] = useState(
    () => !(cachedDashboardData && cachedDashboardData.expiresAt > Date.now())
  );
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async (force = true) => {
    if (!force && cachedDashboardData && cachedDashboardData.expiresAt > Date.now()) {
      setData(cachedDashboardData.data);
      setIsLoading(false);
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    if (!cachedDashboardData) {
      setIsLoading(true);
    }
    setError(null);
    try {
      const res = await fetch("/api/holdings/executive-dashboard", {
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error("Failed to fetch dashboard data");
      }
      const json: ExecutiveDashboardResponse = await res.json();
      if (!controller.signal.aborted) {
        cachedDashboardData = {
          data: json,
          expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
        };
        setData(json);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (!controller.signal.aborted) {
        setError((err as Error).message || "An unknown error occurred");
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void refresh(false);
    return () => {
      controllerRef.current?.abort();
    };
  }, [refresh]);

  return { data, isLoading, error, refresh };
}

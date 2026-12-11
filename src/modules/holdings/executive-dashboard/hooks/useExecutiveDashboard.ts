import { useState, useEffect, useCallback, useRef } from "react";
import { ExecutiveDashboardResponse } from "@/modules/holdings/executive-dashboard/types/executive-dashboard.schema";

export function useExecutiveDashboard() {
  const [data, setData] = useState<ExecutiveDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/holdings/executive-dashboard", {
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error("Failed to fetch dashboard data");
      }
      const json = await res.json();
      if (!controller.signal.aborted) {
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
    refresh();
    return () => {
      controllerRef.current?.abort();
    };
  }, [refresh]);

  return { data, isLoading, error, refresh };
}

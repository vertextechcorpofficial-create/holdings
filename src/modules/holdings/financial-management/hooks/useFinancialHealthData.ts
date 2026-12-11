"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CompanyOption,
  FinancialHealthMonthly,
} from "../types/financial-health.schema";

interface UseFinancialHealthDataOptions {
  companyId?: string; // "all" or numeric string
  from?: string;
  to?: string;
}

const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

let companiesCache: { data: CompanyOption[]; expiresAt: number } | null = null;
const recordsCache = new Map<string, { data: FinancialHealthMonthly[]; expiresAt: number }>();

function getRecordsCacheKey(companyId?: string, from?: string, to?: string): string {
  return `${companyId || "all"}|${from || ""}|${to || ""}`;
}

function invalidateRecordsCache() {
  recordsCache.clear();
}

export function useFinancialHealthData(options?: UseFinancialHealthDataOptions) {
  const companyId = options?.companyId;
  const from = options?.from;
  const to = options?.to;
  const cacheKey = getRecordsCacheKey(companyId, from, to);

  const [companies, setCompanies] = useState<CompanyOption[]>(() =>
    companiesCache && companiesCache.expiresAt > Date.now() ? companiesCache.data : []
  );
  const [records, setRecords] = useState<FinancialHealthMonthly[]>(() => {
    const cached = recordsCache.get(cacheKey);
    return cached && cached.expiresAt > Date.now() ? cached.data : [];
  });
  const [loading, setLoading] = useState(() => {
    const cached = recordsCache.get(cacheKey);
    return !(cached && cached.expiresAt > Date.now());
  });
  const [companiesLoading, setCompaniesLoading] = useState(
    () => !(companiesCache && companiesCache.expiresAt > Date.now())
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (companiesCache && companiesCache.expiresAt > Date.now()) {
      setCompanies(companiesCache.data);
      setCompaniesLoading(false);
      return;
    }

    const controller = new AbortController();
    const loadCompanies = async () => {
      setCompaniesLoading(true);
      try {
        const res = await fetch("/api/holdings/management/subsidiary", {
          cache: "no-store",
          signal: controller.signal,
        });
        const json = await res.json();
        if (controller.signal.aborted) return;
        if (json?.success && Array.isArray(json.data)) {
          const mapped: CompanyOption[] = json.data
            .filter((c: Record<string, unknown>) => typeof c.company_id === "number")
            .map((c: Record<string, unknown>) => ({
              company_id: Number(c.company_id),
              company_name: (c.company_name as string | null) ?? null,
              company_code: String(c.company_code ?? ""),
            }));
          companiesCache = {
            data: mapped,
            expiresAt: Date.now() + CACHE_TTL_MS,
          };
          setCompanies(mapped);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("Failed to fetch companies:", err);
      } finally {
        if (!controller.signal.aborted) setCompaniesLoading(false);
      }
    };
    loadCompanies();
    return () => {
      controller.abort();
    };
  }, []);

  const fetchRecords = useCallback(
    async (opts?: { signal?: AbortSignal; force?: boolean }) => {
      const { signal, force = false } = opts ?? {};
      const key = getRecordsCacheKey(companyId, from, to);

      if (!force) {
        const cached = recordsCache.get(key);
        if (cached && cached.expiresAt > Date.now()) {
          setRecords(cached.data);
          setLoading(false);
          setError(null);
          return;
        }
      }

      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams();
        if (companyId && companyId !== "all") qs.set("company_id", companyId);
        if (from) qs.set("from", from);
        if (to) qs.set("to", to);

        const url = `/api/holdings/financial-management/monthly-inputs${
          qs.toString() ? `?${qs.toString()}` : ""
        }`;
        const res = await fetch(url, { cache: "no-store", signal });
        const json = await res.json();

        if (signal?.aborted) return;
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || "Failed to load monthly financial inputs");
        }

        const list: FinancialHealthMonthly[] = Array.isArray(json.data) ? json.data : [];
        recordsCache.set(key, {
          data: list,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
        setRecords(list);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load data");
        setRecords([]);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [companyId, from, to]
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchRecords({ signal: controller.signal, force: false });
    return () => {
      controller.abort();
    };
  }, [fetchRecords]);

  const createRecord = useCallback(
    async (payload: Omit<FinancialHealthMonthly, "id" | "created_at" | "updated_at">) => {
      const res = await fetch("/api/holdings/financial-management/monthly-inputs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to save monthly input");
      }
      invalidateRecordsCache();
      await fetchRecords({ force: true });
      return json.data as FinancialHealthMonthly;
    },
    [fetchRecords]
  );

  const updateRecord = useCallback(
    async (id: number, payload: Partial<FinancialHealthMonthly>) => {
      const res = await fetch(`/api/holdings/financial-management/monthly-inputs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to update monthly input");
      }
      invalidateRecordsCache();
      await fetchRecords({ force: true });
      return json.data as FinancialHealthMonthly;
    },
    [fetchRecords]
  );

  const deleteRecord = useCallback(
    async (id: number) => {
      const res = await fetch(`/api/holdings/financial-management/monthly-inputs/${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to delete monthly input");
      }
      invalidateRecordsCache();
      await fetchRecords({ force: true });
    },
    [fetchRecords]
  );

  const refresh = useCallback(() => {
    invalidateRecordsCache();
    void fetchRecords({ force: true });
  }, [fetchRecords]);

  return {
    companies,
    companiesLoading,
    records,
    loading,
    error,
    refresh,
    createRecord,
    updateRecord,
    deleteRecord,
  };
}

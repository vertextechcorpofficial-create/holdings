import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function ExecutiveDashboardLoading() {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-6 md:p-10">
        <div className="mx-auto max-w-7xl space-y-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="space-y-2">
              <Skeleton className="h-3 w-48" />
              <Skeleton className="h-9 w-72" />
              <Skeleton className="h-3 w-80" />
            </div>
            <Skeleton className="h-12 w-full max-w-md rounded-2xl" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-[260px] w-full rounded-2xl" />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// Lightweight mount-stagger queue so visible preview cards mount in small
// batches instead of saturating the browser's 6-connection HTTP pool.
// Keeping connections free ensures sidebar navigation to other pages is instant.
const pendingQueue: Array<() => void> = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
const BATCH_SIZE = 2;
const BATCH_DELAY_MS = 180;

function scheduleMount(cb: () => void): () => void {
  pendingQueue.push(cb);
  if (!flushTimer) {
    flushNextBatch();
  }
  return () => {
    const idx = pendingQueue.indexOf(cb);
    if (idx >= 0) pendingQueue.splice(idx, 1);
  };
}

function flushNextBatch() {
  const batch = pendingQueue.splice(0, BATCH_SIZE);
  batch.forEach((fn) => fn());

  if (pendingQueue.length > 0) {
    flushTimer = setTimeout(flushNextBatch, BATCH_DELAY_MS);
  } else {
    flushTimer = null;
  }
}

interface LazyPreviewCardProps {
  title?: string;
  category?: string;
  children: React.ReactNode;
}

export function LazyPreviewCard({ title, category, children }: LazyPreviewCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    if (shouldRender) return;
    const node = containerRef.current;
    if (!node) return;

    let cancelScheduled: (() => void) | null = null;

    if (typeof IntersectionObserver === "undefined") {
      cancelScheduled = scheduleMount(() => setShouldRender(true));
      return () => {
        cancelScheduled?.();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          cancelScheduled = scheduleMount(() => setShouldRender(true));
        }
      },
      { rootMargin: "120px 0px", threshold: 0.01 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      cancelScheduled?.();
    };
  }, [shouldRender]);

  if (shouldRender) {
    return <>{children}</>;
  }

  return (
    <div ref={containerRef} className="h-full min-h-[260px]">
      <Card className="flex h-full min-h-[260px] flex-col overflow-hidden rounded-2xl border border-border/50 bg-card shadow-sm">
        <CardHeader className="border-b border-border/40 bg-muted/10 pb-4 pt-5 px-6">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1.5">
              <p className="text-sm font-bold tracking-tight text-foreground/80">
                {title || "Loading module..."}
              </p>
              {category && (
                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  {category}
                </p>
              )}
            </div>
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col justify-between gap-4 p-6">
          <div className="space-y-2.5">
            <Skeleton className="h-7 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

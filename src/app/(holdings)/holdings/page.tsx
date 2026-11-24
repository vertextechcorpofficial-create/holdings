import React from "react";
import { Metadata } from "next";
import { cookies } from "next/headers";
import { Building2, Compass, ShieldCheck, Sparkles } from "lucide-react";
import { COOKIE_NAME, decodeJwtPayload } from "@/lib/auth-utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TopHeader } from "./financial-management/_components/top-header";

export const metadata: Metadata = {
  title: "Welcome | Holdings",
  description: "Welcome to the VOS Holdings Management Portal.",
};

async function getUserDisplayName(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    const payload = decodeJwtPayload(token);
    if (!payload) return null;
    const name = [payload.FirstName, payload.LastName]
      .map((v) => String(v ?? "").trim())
      .filter(Boolean)
      .join(" ");
    return name || payload.email || null;
  } catch {
    return null;
  }
}

export default async function HoldingsRootPage() {
  const displayName = await getUserDisplayName();
  const todayLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <TopHeader />
      <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6 md:p-10">
          {/* Hero Welcome Banner */}
          <Card className="border-primary/20 bg-gradient-to-br from-primary/10 via-background to-background">
            <CardHeader className="space-y-3 pb-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs font-medium">
                  <Building2 className="h-3.5 w-3.5 text-primary" />
                  VOS Holdings Portal
                </Badge>
                <span className="text-xs text-muted-foreground">{todayLabel}</span>
              </div>
              <CardTitle className="text-3xl font-bold tracking-tight md:text-4xl">
                {displayName ? `Welcome back, ${displayName}` : "Welcome to VOS Holdings"}
              </CardTitle>
              <CardDescription className="max-w-2xl text-sm leading-relaxed md:text-base">
                Your centralized workspace for group oversight, financial health monitoring,
                subsidiary operations, and corporate coordination. Select any authorized module from
                the navigation sidebar to get started.
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Guidance Cards (Permission-Safe, Sidebar-Driven) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Compass className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">Navigate via Sidebar</CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-muted-foreground">
                Use the sidebar on the left to open your assigned modules, or press{" "}
                <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                  /
                </kbd>{" "}
                to quickly search available pages.
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">Group-Wide Visibility</CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-muted-foreground">
                Track subsidiary performance, monthly financial health, permits, schedules, and
                shared resources from one unified portal.
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">Role-Based Access</CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-muted-foreground">
                Only modules authorized for your role are displayed in the sidebar. Contact your
                system administrator if you need access to additional sections.
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { TotalmodWidget } from "@/components/totalmod-widget";
import { getMode } from "@/lib/mode";
import { weeklyViewFeature } from "@/lib/scripted-feature";
import { getSession, getTenant } from "@/lib/view/tenant";
import "./globals.css";

// Every page reads the session cookie and the API; nothing is prerendered at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await getTenant();
  return { title: tenant.branding.productName, description: "Work orders, assets and sites." };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const mock = getMode() === "mock";
  const [tenant, { user }] = await Promise.all([getTenant(), getSession()]);
  const { branding, features, labels } = tenant;
  const weeklyView = user ? await weeklyViewFeature(user) : null;
  const brand = {
    "--brand": branding.primaryColor,
    "--brand-accent": branding.accentColor,
  } as CSSProperties;

  return (
    <html lang="en" style={brand}>
      <body>
        {mock && (
          <p className="banner" role="status">
            Preview with mock data. Nothing here is real, and nothing you do here reaches
            production.
          </p>
        )}
        <header className="header">
          <a href="/" className="brand">
            {branding.logoUrl ? (
              // biome-ignore lint/performance/noImgElement: the logo URL is per tenant, from the API.
              <img src={branding.logoUrl} alt="" className="logo-img" />
            ) : (
              <span className="logo" aria-hidden="true">
                {branding.logoText}
              </span>
            )}
            {branding.productName}
          </a>
          {user && (
            <nav className="nav" aria-label="Main">
              <a href="/work-orders">Work orders</a>
              {features.sitesOverview && <a href="/sites">Sites</a>}
              {weeklyView && <a href="/weekly-maintenance">Weekly maintenance</a>}
            </nav>
          )}
          {user && (
            <div className="who">
              <span>
                {user.name} <span className="muted">· {labels.userRole[user.role]}</span>
              </span>
              <SignOutButton />
            </div>
          )}
        </header>
        <main className="main">{children}</main>
        {user && !mock && <TotalmodWidget />}
      </body>
    </html>
  );
}

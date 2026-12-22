import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { currentUser } from "@/lib/session";

/** The product itself: pages that know who is logged in. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader user={await currentUser()} />
      <main id="main"><div className="container">{children}</div></main>
    </>
  );
}

import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";

/** Public, prerendered pages: the blog and guides. They must not read cookies. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main"><div className="container">{children}</div></main>
    </>
  );
}

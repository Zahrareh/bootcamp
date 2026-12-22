import { SiteHeader } from "@/components/site-header";
import { NotFoundView } from "@/components/states";

/** Unknown URLs render outside the route groups, so this brings its own header. */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main"><div className="container"><NotFoundView /></div></main>
    </>
  );
}

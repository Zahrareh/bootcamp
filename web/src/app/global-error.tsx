"use client";

import "vazirmatn/Vazirmatn-Variable-font-face.css";
import "./tokens.css";
import "./globals.css";
import { ErrorView } from "@/components/error-view";

/** Used only when the root layout itself fails, so it renders its own <html>. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <main id="main"><div className="container"><ErrorView error={error} retry={retry} /></div></main>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";
import { safePath } from "@/lib/session";

export const metadata: Metadata = { title: "ورود" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <div className="stack-large narrow">
      <h1>ورود</h1>
      <LoginForm next={safePath((await searchParams).next)} />
    </div>
  );
}

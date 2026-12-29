import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/auth/LoginPage";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({ meta: [{ title: "تسجيل الدخول — SHAHEEN PUBLISHER" }] }),
  component: LoginPage,
});
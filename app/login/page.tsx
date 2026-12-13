import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import AuthForm from "@/components/AuthForm";
import PageLoading from "@/components/PageLoading";

async function LoginContent() {
  // Already logged in? Go straight to the users page
  if (await getCurrentUser()) redirect("/");

  return <AuthForm mode="login" />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <LoginContent />
    </Suspense>
  );
}

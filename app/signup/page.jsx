import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import AuthForm from "@/components/AuthForm";
import PageLoading from "@/components/PageLoading";

async function SignupContent() {
  // Already logged in? Go straight to the users page
  if (await getCurrentUser()) redirect("/");

  return <AuthForm mode="signup" />;
}

export default function SignupPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <SignupContent />
    </Suspense>
  );
}

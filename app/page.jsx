import { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { publicUserFields } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";
import UsersManager from "@/components/UsersManager";
import PageLoading from "@/components/PageLoading";

// This part needs the logged-in user and the database, so it runs on every request
async function UsersContent() {
  const user = await getCurrentUser();

  // Not logged in? Go to the login page
  if (!user) redirect("/login");

  // READ: load the users on the server, so the list is there when the page opens
  const users = await prisma.user.findMany({
    select: publicUserFields,
    orderBy: { id: "asc" },
  });

  return <UsersManager currentUser={user} initialUsers={users} />;
}

export default function Home() {
  return (
    <Suspense fallback={<PageLoading />}>
      <UsersContent />
    </Suspense>
  );
}

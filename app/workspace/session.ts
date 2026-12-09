import { redirect } from "next/navigation";
import { auth, authAvailable, signOut } from "../../auth";

export async function requireSession() {
  if (!authAvailable()) redirect("/login");
  const session = await auth();
  if (!session?.user.id) redirect("/login");
  return session;
}

export async function logout() {
  "use server";
  await requireSession();
  await signOut({ redirectTo: "/" });
}

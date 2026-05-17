import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return (
    <div className="flex flex-1 min-h-screen">
      <Sidebar email={session.user.email} />
      <main className="flex-1 p-6 overflow-auto">{children}</main>
    </div>
  );
}

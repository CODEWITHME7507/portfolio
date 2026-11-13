import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";

async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<p className="p-8 text-muted">Checking access…</p>}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
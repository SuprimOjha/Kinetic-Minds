import { Suspense } from "react";
import CaseDetailClient from "./CaseDetailClient";

async function CaseContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CaseDetailClient id={id} />;
}

export default function CaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<main className="p-6 type-body text-slate-500">Loading case…</main>}>
      <CaseContent params={params} />
    </Suspense>
  );
}

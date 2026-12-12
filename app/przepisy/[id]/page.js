import { Suspense } from "react";
import RecipeDetail from "@/components/RecipeDetail";

async function Detail({ params }) {
  const { id } = await params;
  return <RecipeDetail id={id} />;
}

export default function RecipeDetailPage({ params }) {
  return (
    <Suspense fallback={<div className="text-muted text-center py-4">Ładowanie…</div>}>
      <Detail params={params} />
    </Suspense>
  );
}

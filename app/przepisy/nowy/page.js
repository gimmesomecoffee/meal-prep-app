import Link from "next/link";
import RecipeForm from "@/components/RecipeForm";

export default function NewRecipePage() {
  return (
    <>
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link href="/przepisy">Przepisy</Link></li>
          <li className="breadcrumb-item active" aria-current="page">Nowy</li>
        </ol>
      </nav>
      <div className="row">
        <div className="col-12 col-lg-8">
          <h1 className="mb-4">Nowy przepis</h1>
          <div className="card">
            <div className="card-body p-4">
              <RecipeForm />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

import { redirect } from "next/navigation";

// Old path: batch pages live at /batch/<id>.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/batch/${id}`);
}

import { redirect } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

/** Old edit link: shops are now edited on their details page. */
export default async function EditShopPage({ params }: Props) {
  const { id } = await params;
  redirect(`/shops/${id}?edit=1`);
}

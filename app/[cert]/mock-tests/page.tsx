import { redirect } from "next/navigation";

type Props = {
  params: Promise<{ cert: string }>;
};

// Redirect old mock tests route to new selection page
export default async function MockTestsPage({ params }: Props) {
  const { cert } = await params;
  redirect(`/mock-tests/${cert}`);
}

import { JoinEvent } from "@/components/join-event";

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <JoinEvent code={code.toUpperCase()} />;
}

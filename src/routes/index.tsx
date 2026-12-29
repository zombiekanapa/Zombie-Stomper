import { createFileRoute } from "@tanstack/react-router";
import { Stomper } from "@/components/stomper";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <Stomper />;
}

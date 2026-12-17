import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/without")({ component: () => <h1>without</h1> });

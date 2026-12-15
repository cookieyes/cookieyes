import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/spa")({ component: () => <h1>spa</h1> });

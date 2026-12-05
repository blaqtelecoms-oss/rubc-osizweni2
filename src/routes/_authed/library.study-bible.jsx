import { createFileRoute, redirect } from "@tanstack/react-router";

// The Study Bible is now the main Bible page; keep old links working.
export const Route = createFileRoute("/_authed/library/study-bible")({
  beforeLoad: () => {
    throw redirect({ to: "/bible", replace: true });
  },
});

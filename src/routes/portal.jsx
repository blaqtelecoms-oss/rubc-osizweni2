import { createFileRoute, redirect } from "@tanstack/react-router";

// The portal chooser is retired: "/" is the single sign-in page for members and
// the office. Old links and bookmarks land there instead of the old screen.
export const Route = createFileRoute("/portal")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});

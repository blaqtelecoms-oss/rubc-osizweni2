import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Backdrop } from "@/components/brand/Backdrop";
import Logo from "@/components/brand/Logo";
import SwipeToStart from "@/components/brand/SwipeToStart";
import { useAuth } from "@/lib/AuthContext";

const SERVICE_PHOTO = "/brand/welcome-service.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rise-Up Bible Church" },
      {
        name: "description",
        content:
          "Read the Word aloud, watch sermons, keep notes, follow events and give — raising the Lord's Army for the end-time harvest.",
      },
    ],
  }),
  component: SplashPage,
});

function SplashPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoadingAuth } = useAuth();

  // Signed-in visitors go straight to their portal.
  useEffect(() => {
    if (isLoadingAuth || !isAuthenticated) return;
    navigate({ to: "/home", replace: true });
  }, [isAuthenticated, isLoadingAuth, user, navigate]);

  const start = () => navigate({ to: "/portal" });

  return (
    <main className="relative min-h-[100dvh] w-full overflow-hidden">
      <Backdrop />

      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col px-6 pb-8 pt-[max(28px,env(safe-area-inset-top))] lg:grid lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-10 lg:pb-16">
        <div className="flex flex-1 flex-col justify-end lg:justify-center lg:py-16">
          <div className="mb-7 flex items-center gap-3.5">
            <Logo size={76} />
          </div>

          <p className="mb-3 flex items-center gap-2.5 text-[9px] font-semibold uppercase tracking-[0.28em] text-[var(--brand)]">
            <span className="h-px w-7 bg-[var(--brand)]" aria-hidden="true" />
            Raising the Lord&rsquo;s Army
          </p>
          <h1 className="gold-title h-display max-w-[16ch] text-[34px] sm:text-[40px] lg:text-[54px]">
            Your church family, always within reach.
          </h1>
          <p className="mt-4 max-w-md text-[13px] leading-relaxed text-mu lg:text-[15px]">
            Preaching, teaching and small-group discipleship — the Word, sermons, notes, events
            and giving, all in one place.
          </p>

          <div className="mt-9 hidden items-center gap-3 lg:flex">
            <button type="button" onClick={start} className="btn-primary !w-auto px-8">
              Get started
            </button>
            <Link
              to="/login"
              className="pill-btn h-[48px] px-6 no-underline"
              aria-label="Go to sign in"
            >
              Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-7 lg:mt-0">
          <div className="splash-photo -mx-6 lg:mx-0">
            <img
              src={SERVICE_PHOTO}
              alt="A pastor and a member sharing a moment at the pulpit during a Rise-Up service"
            />
          </div>

          <div className="splash-card -mt-10 p-5 lg:-mt-16 lg:p-7">
            <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-mu">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--brand-strong)]"
                aria-hidden="true"
              />
              Welcome home
            </p>
            <p className="mb-5 font-serifd text-[22px] leading-snug text-cream lg:text-[26px]">
              Two doors, one family — the members’ companion and the church office.
            </p>
            <SwipeToStart onComplete={start} />
            <p className="mt-4 border-t border-[var(--line-soft)] pt-3.5 text-[11px] text-mu">
              Psalm 119:105 · KJV
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

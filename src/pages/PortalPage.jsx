import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, ShieldCheck, UserRound } from "lucide-react";
import { Backdrop } from "@/components/brand/Backdrop";
import Logo from "@/components/brand/Logo";

const SERVICE_PHOTO = "/brand/portal-service.jpg";

function PortalCard({ icon: Icon, title, copy, to = "/login", returnTo }) {
  return (
    <Link
      to={to}
      search={returnTo ? { returnTo } : {}}
      className="group flex items-center gap-3.5 rounded-[14px] border border-white/10 bg-[linear-gradient(150deg,#211c14,#0a0a0a_72%)] px-4 py-3.5 text-[#f5f1e7] no-underline shadow-[0_24px_46px_-42px_rgba(20,17,12,0.9)] transition-all hover:border-[rgba(201,167,107,0.5)]"
    >
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full border border-[rgba(201,167,107,0.35)] bg-[rgba(201,167,107,0.1)] text-[#ff8a3d]">
        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="font-serifd text-[18px] font-normal leading-tight tracking-[-0.02em]">
          {title}
        </div>
        <div className="mt-1 text-[10.5px] leading-snug text-[#b3b3b3]">{copy}</div>
      </div>
      <ChevronRight
        className="ml-auto h-4 w-4 flex-none text-[#8a8a8a] transition-transform group-hover:translate-x-1 group-hover:text-[#ff8a3d]"
        aria-hidden="true"
      />
    </Link>
  );
}

export function PortalPage() {
  return (
    <main className="relative min-h-[100dvh] w-full overflow-hidden">
      <Backdrop />

      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col px-6 pb-10 pt-[max(24px,env(safe-area-inset-top))] lg:grid lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-10 lg:py-16">
        <div className="contents lg:block">
          <div className="order-1">
            <div className="mb-6 flex items-center justify-between lg:hidden">
              <Link to="/" aria-label="Back to welcome" className="icon-btn no-underline">
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Logo size={40} withWordmark={false} />
            </div>
            <div className="mb-6 hidden lg:block">
              <Logo size={64} />
            </div>
            <h1 className="gold-title h-display text-[36px] lg:text-[52px]">Welcome home</h1>
            <p className="mt-2 text-[12.5px] text-mu lg:text-[14px]">
              Choose how you want to enter.
            </p>
            <p className="mt-5 hidden max-w-sm text-[12px] leading-relaxed text-mu lg:block">
              Members read and listen to the Word, keep notes, follow the calendar and give. The
              church office manages members, library, media, events and finance — everything
              published appears in the member app straight away.
            </p>
          </div>

          <div className="order-3 mt-auto space-y-3 pt-6 lg:order-none lg:mt-8 lg:pt-0">
            <PortalCard
              icon={UserRound}
              title="Members portal"
              copy="Bible, sermons, notes, events and giving"
              returnTo="/home"
            />
            <PortalCard
              icon={ShieldCheck}
              title="Admin portal"
              copy="Password required — members, library, media, calendar and finance"
              to="/admin"
            />
            <p className="pt-2 text-center text-[11px] text-mu">
              Rise-Up Bible Church · Psalm 119:105
            </p>
          </div>
        </div>

        <div className="portal-photo order-2 -mx-6 mt-6 lg:order-none lg:mx-0 lg:mt-0">
          <img
            src={SERVICE_PHOTO}
            alt="A pastor and a member standing together at the pulpit during a Rise-Up service"
          />
        </div>
      </div>
    </main>
  );
}

export default PortalPage;

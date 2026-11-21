import { Link } from "@tanstack/react-router";
import { FilePlus2, Home, Mic, Search } from "lucide-react";
import { useApp } from "@/lib/store";
import type { TKey } from "@/lib/i18n";
import { Logo } from "./Logo";
import { LanguageToggle } from "./LanguageToggle";

const NAV: { to: "/" | "/speak" | "/complaint" | "/track"; key: TKey; icon: typeof Home }[] = [
  { to: "/", key: "nav.home", icon: Home },
  { to: "/speak", key: "nav.speak", icon: Mic },
  { to: "/complaint", key: "nav.register", icon: FilePlus2 },
  { to: "/track", key: "nav.track", icon: Search },
];

export function SiteHeader() {
  const { t } = useApp();
  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="h-1 tricolor-bar" aria-hidden />
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" aria-label="OneVoice India home">
            <Logo by={t("brand.by")} className="min-w-0" />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label={t("nav.main")}>
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: true }}
                className="rounded-lg px-3.5 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary data-[status=active]:bg-primary-soft data-[status=active]:text-primary"
              >
                {t(n.key)}
              </Link>
            ))}
          </nav>
          <LanguageToggle />
        </div>
      </header>

      {/* Mobile bottom navigation */}
      <nav
        aria-label={t("nav.main")}
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-4">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="group flex flex-col items-center gap-1 py-2.5 text-[0.72rem] font-semibold text-muted-foreground data-[status=active]:text-primary"
            >
              <span className="grid h-7 w-12 place-items-center rounded-full transition-colors group-data-[status=active]:bg-primary-soft">
                <n.icon className="size-5" />
              </span>
              {t(n.key)}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}

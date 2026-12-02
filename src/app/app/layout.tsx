import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { AccessBanner } from "@/components/layout/access-banner";
import { AppNav, AppNavList } from "@/components/layout/app-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/session";

const SessionBanner = async () => <AccessBanner access={(await getSession()).access} />;

const SessionUserMenu = async () => {
  const session = await getSession();
  return <UserMenu name={session.name} email={session.email} isAdmin={session.isAdmin} />;
};

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <Suspense fallback={null}>
        <SessionBanner />
      </Suspense>
      <div className="flex flex-1">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-background p-4 lg:flex">
          <Link href="/app" className="mb-6 rounded-xl px-2 py-1">
            <Logo />
          </Link>
          <div className="flex-1 overflow-y-auto">
            <Suspense fallback={<AppNavList pathname="" />}>
              <AppNav />
            </Suspense>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
            <MobileNav />
            <Link href="/app" className="rounded-xl lg:hidden">
              <Logo className="[&>span:nth-child(2)]:hidden min-[380px]:[&>span:nth-child(2)]:inline" />
            </Link>
            <div className="ml-auto flex items-center gap-1.5">
              <ThemeToggle />
              <Suspense fallback={<Skeleton className="size-10 rounded-full" />}>
                <SessionUserMenu />
              </Suspense>
            </div>
          </header>
          <main id="conteudo" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}

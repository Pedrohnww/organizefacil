import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="rounded-xl" aria-label="OrganizeFácil, página inicial">
            <Logo />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Principal">
            <Button asChild variant="ghost" className="hidden lg:inline-flex">
              <Link href="/#recursos">Recursos</Link>
            </Button>
            <Button asChild variant="ghost" className="hidden lg:inline-flex">
              <Link href="/#preco">Preço</Link>
            </Button>
            <Button asChild variant="ghost" className="hidden md:inline-flex">
              <Link href="/depoimentos">Depoimentos</Link>
            </Button>
            <ThemeToggle />
            <Button asChild variant="ghost" className="hidden sm:inline-flex">
              <Link href="/login">Entrar</Link>
            </Button>
            <Button asChild>
              <Link href="/teste">Testar grátis</Link>
            </Button>
          </nav>
        </div>
      </header>
      <main id="conteudo" className="flex-1">
        {children}
      </main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 OrganizeFácil</p>
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Rodapé">
            <Link href="/#preco" className="hover:text-foreground">Preço</Link>
            <Link href="/#perguntas" className="hover:text-foreground">Perguntas</Link>
            <Link href="/depoimentos" className="hover:text-foreground">Depoimentos</Link>
            <Link href="/termos" className="hover:text-foreground">Termos de uso</Link>
            <Link href="/privacidade" className="hover:text-foreground">Privacidade</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

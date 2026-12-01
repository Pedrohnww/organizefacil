"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { AppNav } from "@/components/layout/app-nav";
import { Button } from "@/components/ui/button";

export const MobileNav = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="lg:hidden">
      <Button variant="ghost" size="icon" aria-label="Abrir menu" aria-expanded={open} onClick={() => setOpen(true)}>
        <Menu className="size-5" aria-hidden />
      </Button>
      {open && (
        <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-black/40" aria-label="Fechar menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85%] overflow-y-auto bg-background p-4 shadow-xl">
            <div className="mb-4 flex justify-end">
              <Button variant="ghost" size="icon" aria-label="Fechar menu" onClick={() => setOpen(false)} autoFocus>
                <X className="size-5" aria-hidden />
              </Button>
            </div>
            <AppNav onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
};

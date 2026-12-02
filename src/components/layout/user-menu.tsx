"use client";

import * as Dropdown from "@radix-ui/react-dropdown-menu";
import {
  BadgeCheck,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  MessageSquareQuote,
  ShieldCheck,
  Tags,
} from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

const itemClass =
  "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-muted";

export const UserMenu = ({
  name,
  email,
  isAdmin = false,
}: {
  name: string;
  email: string;
  isAdmin?: boolean;
}) => {
  const signOutForm = useRef<HTMLFormElement>(null);
  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || email[0]?.toUpperCase();

  return (
    <>
      <form ref={signOutForm} action="/auth/sair" method="post" hidden />
      <Dropdown.Root>
        <Dropdown.Trigger
          className="grid size-10 place-items-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground"
          aria-label="Abrir menu da conta"
        >
          {initials}
        </Dropdown.Trigger>
        <Dropdown.Portal>
          <Dropdown.Content
            align="end"
            sideOffset={8}
            className="z-50 w-64 rounded-2xl border bg-card p-1.5 shadow-lg"
          >
            <div className="px-2.5 py-2">
              <p className="truncate text-sm font-semibold">
                {name || "Sua conta"}
              </p>
              <p className="truncate text-xs text-muted-foreground">{email}</p>
            </div>
            <Dropdown.Separator className="my-1 h-px bg-border" />
            <Dropdown.Item asChild className={itemClass}>
              <Link href="/app/assinatura">
                <BadgeCheck className="size-4" aria-hidden /> Assinatura
              </Link>
            </Dropdown.Item>
            <Dropdown.Item asChild className={itemClass}>
              <Link href="/app/configuracoes/seguranca">
                <ShieldCheck className="size-4" aria-hidden /> Segurança e
                acesso
              </Link>
            </Dropdown.Item>
            <Dropdown.Item asChild className={itemClass}>
              <Link href="/app/configuracoes/categorias">
                <Tags className="size-4" aria-hidden /> Categorias
              </Link>
            </Dropdown.Item>
            <Dropdown.Item asChild className={itemClass}>
              <Link href="/app/depoimento">
                <MessageSquareQuote className="size-4" aria-hidden /> Meu
                depoimento
              </Link>
            </Dropdown.Item>
            {isAdmin && (
              <>
                <Dropdown.Item asChild className={itemClass}>
                  <Link href="/app/admin">
                    <LayoutDashboard className="size-4" aria-hidden /> Painel
                    admin
                  </Link>
                </Dropdown.Item>
                <Dropdown.Item asChild className={itemClass}>
                  <Link href="/app/admin/depoimentos">
                    <ClipboardCheck className="size-4" aria-hidden /> Moderar
                    depoimentos
                  </Link>
                </Dropdown.Item>
              </>
            )}
            <Dropdown.Separator className="my-1 h-px bg-border" />
            {/* O formulário fica fora do menu: o menu some ao clicar e o navegador cancelaria o envio. */}
            <Dropdown.Item
              className={itemClass}
              onSelect={(event) => {
                event.preventDefault();
                signOutForm.current?.requestSubmit();
              }}
            >
              <LogOut className="size-4" aria-hidden /> Sair
            </Dropdown.Item>
          </Dropdown.Content>
        </Dropdown.Portal>
      </Dropdown.Root>
    </>
  );
};

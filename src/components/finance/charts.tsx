"use client";

import { Bar, BarChart, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { formatCents } from "@/lib/format";

const compactBRL = new Intl.NumberFormat("pt-BR", { notation: "compact", style: "currency", currency: "BRL", maximumFractionDigits: 1 });

type Slice = { id: string; name: string; color: string; total: number };

/** Rosca de gastos por categoria, com lista ao lado (a lista também serve como alternativa acessível). */
export const CategoryDonut = ({ data }: { data: Slice[] }) => {
  const total = data.reduce((sum, d) => sum + d.total, 0);
  const top = data.slice(0, 6);
  const rest = data.slice(6).reduce((sum, d) => sum + d.total, 0);
  const slices = rest > 0 ? [...top, { id: "outros", name: "Outras", color: "#94a3b8", total: rest }] : top;

  return (
    <div className="grid items-center gap-4 sm:grid-cols-[180px_1fr]">
      <div className="relative mx-auto size-[180px]" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={slices} dataKey="total" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={2} stroke="none" isAnimationActive={false}>
              {slices.map((slice) => (
                <Cell key={slice.id} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-sm font-bold tabular">{formatCents(total)}</p>
          </div>
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        {slices.map((slice) => (
          <li key={slice.id} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: slice.color }} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{slice.name}</span>
            <span className="tabular text-muted-foreground">{total ? Math.round((slice.total / total) * 100) : 0}%</span>
            <span className="w-24 text-right font-semibold tabular">{formatCents(slice.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

type Point = { label: string; income: number; expense: number };

export const EvolutionChart = ({ data }: { data: Point[] }) => (
  <div className="h-64 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={64}
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          tickFormatter={(value: number) => compactBRL.format(value / 100)}
        />
        <Tooltip
          formatter={(value, name) => [formatCents(Number(value)), name === "income" ? "Receitas" : "Despesas"]}
          contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" }}
          labelStyle={{ color: "var(--foreground)", fontWeight: 600, textTransform: "capitalize" }}
        />
        <Legend formatter={(value) => (value === "income" ? "Receitas" : "Despesas")} wrapperStyle={{ fontSize: 13 }} />
        <Line type="monotone" dataKey="income" stroke="var(--income)" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
        <Line type="monotone" dataKey="expense" stroke="var(--expense)" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

type WealthPoint = { label: string; netWorth: number; accumulated: number };

/** Patrimônio (soma das contas) e economia acumulada mês a mês. */
export const WealthChart = ({ data }: { data: WealthPoint[] }) => (
  <div className="h-72 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={64}
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          tickFormatter={(value: number) => compactBRL.format(value / 100)}
        />
        <Tooltip
          formatter={(value, name) => [formatCents(Number(value)), name === "netWorth" ? "Patrimônio" : "Economia acumulada"]}
          contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" }}
          labelStyle={{ color: "var(--foreground)", fontWeight: 600, textTransform: "capitalize" }}
        />
        <Legend formatter={(value) => (value === "netWorth" ? "Patrimônio" : "Economia acumulada")} wrapperStyle={{ fontSize: 13 }} />
        <Line type="monotone" dataKey="netWorth" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
        <Line type="monotone" dataKey="accumulated" stroke="var(--warning)" strokeDasharray="5 4" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

type BarPoint = { label: string; value: number };

/** Colunas simples para o painel do admin (cadastros por dia ou receita por mês). */
export const SimpleBarChart = ({ data, money = false, name }: { data: BarPoint[]; money?: boolean; name: string }) => (
  <div className="h-56 w-full" aria-hidden>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={12} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={money ? 64 : 32}
          allowDecimals={false}
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          tickFormatter={(value: number) => (money ? compactBRL.format(value / 100) : String(value))}
        />
        <Tooltip
          cursor={{ fill: "var(--muted)" }}
          formatter={(value) => [money ? formatCents(Number(value)) : String(value), name]}
          contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" }}
          labelStyle={{ color: "var(--foreground)", fontWeight: 600, textTransform: "capitalize" }}
        />
        <Bar dataKey="value" fill="var(--primary)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

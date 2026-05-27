import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, TrendingUp, TrendingDown, PiggyBank, AlertTriangle, Flame, Target, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/")({
  component: DashboardPage,
});

const fmt = (n: number | string | null | undefined) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(n ?? 0));

const cores = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

// Componente de Pizza
function PizzaChart({ data, total }: { data: { name: string; value: number }[]; total: number }) {
  if (data.length === 0) {
    return <div className="text-center py-8 text-muted-foreground">Nenhum dado disponível</div>;
  }
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-48 h-48">
        {data.map((item, idx) => {
          const percentage = (item.value / total) * 360;
          let accumulated = 0;
          for (let i = 0; i < idx; i++) accumulated += (data[i].value / total) * 360;
          const start = accumulated - 90;
          const startRad = (start * Math.PI) / 180;
          const endRad = startRad + (percentage * Math.PI) / 180;
          const x1 = 50 + 50 * Math.cos(startRad);
          const y1 = 50 + 50 * Math.sin(startRad);
          const x2 = 50 + 50 * Math.cos(endRad);
          const y2 = 50 + 50 * Math.sin(endRad);
          const largeArc = percentage > 180 ? 1 : 0;
          const d = `M 50 50 L ${x1} ${y1} A 50 50 0 ${largeArc} 1 ${x2} ${y2} Z`;
          return <svg key={idx} className="absolute inset-0 w-full h-full"><path d={d} fill={cores[idx % cores.length]} stroke="#1f2937" strokeWidth="2" /></svg>;
        })}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-16 h-16 bg-background rounded-full flex items-center justify-center border">
            <span className="text-xs font-bold">R$ {total}</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1 mt-3 w-full">
        {data.map((item, idx) => (
          <div key={idx} className="flex items-center gap-1 text-xs">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cores[idx % cores.length] }} />
            <span>{item.name}: R$ {item.value.toFixed(2)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardPage() {
  const { tenant, user, isAdmin } = useAuth();
  
  // Dados mockados - depois conectamos com o Supabase real
  const [dados, setDados] = useState({
    saldo: 0,
    entradasMes: 0,
    saidasMes: 0,
    lucro: 0,
    previsto: 0,
    recebido: 0,
    entradasPorTipo: [],
    despesasPorCategoria: [],
  });

  // Aqui você vai buscar os dados do Supabase depois

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
          <Flame className="h-3 w-3 text-primary" /> Pataco da Casa
        </div>
        <h1 className="mt-2 font-display text-3xl text-primary md:text-4xl">
          Saravá, {user?.email?.split("@")[0]}!
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{tenant?.name} · Painel financeiro</p>
      </header>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-5"><div className="flex justify-between"><div><div className="text-[10px] uppercase">Saldo atual</div><div className="mt-2 font-display text-2xl">{fmt(dados.saldo)}</div></div><Wallet className="h-7 w-7 opacity-80" /></div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex justify-between"><div><div className="text-[10px] uppercase">Entradas do mês</div><div className="mt-2 font-display text-2xl">{fmt(dados.entradasMes)}</div></div><TrendingUp className="h-7 w-7 opacity-80" /></div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex justify-between"><div><div className="text-[10px] uppercase">Saídas do mês</div><div className="mt-2 font-display text-2xl">{fmt(dados.saidasMes)}</div></div><TrendingDown className="h-7 w-7 opacity-80" /></div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex justify-between"><div><div className="text-[10px] uppercase">Lucro do mês</div><div className="mt-2 font-display text-2xl">{fmt(dados.lucro)}</div></div><PiggyBank className="h-7 w-7 opacity-80" /></div></CardContent></Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card><CardContent className="p-5"><div className="flex justify-between"><div><div className="text-[10px] uppercase">Previsto (mensalidades)</div><div className="mt-2 font-display text-2xl">{fmt(dados.previsto)}</div></div><Target className="h-7 w-7 opacity-80" /></div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex justify-between"><div><div className="text-[10px] uppercase">Recebido no mês</div><div className="mt-2 font-display text-2xl">{fmt(dados.recebido)}</div></div><CheckCircle2 className="h-7 w-7 opacity-80" /></div></CardContent></Card>
      </div>

      {/* DOIS GRÁFICOS DE PIZZA */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>🥧 Entradas por Tipo</CardTitle></CardHeader><CardContent><PizzaChart data={dados.entradasPorTipo} total={dados.entradasMes} /></CardContent></Card>
        <Card><CardHeader><CardTitle>🥧 Despesas por Categoria</CardTitle></CardHeader><CardContent><PizzaChart data={dados.despesasPorCategoria} total={dados.saidasMes} /></CardContent></Card>
      </div>

      {/* Inadimplência */}
      {isAdmin && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-destructive" /> Inadimplência <span className="ml-2 rounded-full bg-destructive/10 px-2 py-0.5 text-xs">somente administradores</span></CardTitle></CardHeader>
          <CardContent><p className="text-sm text-muted-foreground">Nenhum médium em atraso.</p><div className="mt-4"><Link to="/financeiro/mensalidades" className="text-sm text-primary hover:underline">Gerenciar mensalidades →</Link></div></CardContent>
        </Card>
      )}
    </div>
  );
}
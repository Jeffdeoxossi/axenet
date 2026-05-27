import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, TrendingUp, TrendingDown, PiggyBank, AlertTriangle, Flame, Target, CheckCircle2, Plus, Edit2, Trash2, X, Save } from "lucide-react";

export const Route = createFileRoute("/_authenticated/financeiro/")({
  component: FinanceiroDashboard,
});

const fmt = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);

const cores = [
  '#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', 
  '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#14b8a6',
  '#d946ef', '#f43f5e', '#0ea5e9', '#eab308', '#a855f7'
];

function PizzaChart({ data, total }: { data: { name: string; value: number }[]; total: number }) {
  if (!data || data.length === 0) {
    return <div className="text-center py-8 text-gray-400">Nenhum dado disponível</div>;
  }

  let acumulado = 0;
  const fatias = data.map((item, idx) => {
    const percentual = (item.value / total) * 100;
    const startAngle = (acumulado / 100) * 360;
    acumulado += percentual;
    const endAngle = (acumulado / 100) * 360;
    return { ...item, idx, startAngle, endAngle, cor: cores[idx % cores.length], percentual };
  });

  const gradientStops = fatias.map(fatia => `${fatia.cor} ${fatia.startAngle}deg ${fatia.endAngle}deg`).join(', ');

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-48 h-48">
        <div className="w-full h-full rounded-full shadow-lg" style={{ background: `conic-gradient(from -90deg, ${gradientStops})` }} />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-md border border-gray-300">
            <span className="text-xs font-bold text-black">R$ {total}</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-4 w-full">
        {data.map((item, idx) => (
          <div key={idx} className="flex items-center gap-2 text-sm">
            <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: cores[idx % cores.length] }} />
            <span className="text-sm text-black font-bold truncate">{item.name}: R$ {item.value.toFixed(2)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LancamentoForm({ onSave, onCancel, editando, categoriasEntrada, categoriasSaida }: any) {
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    kind: 'income',
    category_id: '',
    occurred_on: new Date().toISOString().split('T')[0],
  });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (editando) {
      setFormData({
        description: editando.description || '',
        amount: editando.amount.toString(),
        kind: editando.kind,
        category_id: editando.category_id || '',
        occurred_on: editando.occurred_on,
      });
    }
  }, [editando]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.category_id) {
      setErro('Selecione uma categoria');
      return;
    }
    setSalvando(true);
    setErro('');
    
    try {
      await onSave({
        description: formData.description,
        amount: parseFloat(formData.amount),
        kind: formData.kind,
        category_id: formData.category_id,
        occurred_on: formData.occurred_on,
      });
    } catch (err: any) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  };

  const categoriasDisponiveis = formData.kind === 'income' ? categoriasEntrada : categoriasSaida;

  return (
    <div className="bg-gray-800 p-5 rounded-lg mb-4 border border-gray-700">
      <h3 className="text-lg font-bold text-white mb-4">{editando ? '✏️ Editar Lançamento' : '➕ Novo Lançamento'}</h3>
      {erro && <div className="bg-red-900/50 text-red-300 p-2 rounded mb-3 text-sm">{erro}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Tipo</label>
            <select
              value={formData.kind}
              onChange={(e) => setFormData({ ...formData, kind: e.target.value, category_id: '' })}
              className="w-full bg-gray-700 rounded-lg px-3 py-2 text-white border border-gray-600 focus:border-purple-500 focus:outline-none"
            >
              <option value="income">💰 Entrada (Doação, Mensalidade...)</option>
              <option value="expense">📉 Saída (Velas, Luz, Água...)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Valor (R$)</label>
            <input
              type="number"
              step="0.01"
              placeholder="0,00"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="w-full bg-gray-700 rounded-lg px-3 py-2 text-white border border-gray-600 focus:border-purple-500 focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Data</label>
            <input
              type="date"
              value={formData.occurred_on}
              onChange={(e) => setFormData({ ...formData, occurred_on: e.target.value })}
              className="w-full bg-gray-700 rounded-lg px-3 py-2 text-white border border-gray-600 focus:border-purple-500 focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              {formData.kind === 'income' ? 'Categoria da Entrada' : 'Categoria da Despesa'}
            </label>
            <select
              value={formData.category_id}
              onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
              className="w-full bg-gray-700 rounded-lg px-3 py-2 text-white border border-gray-600 focus:border-purple-500 focus:outline-none"
              required
            >
              <option value="">Selecione uma categoria</option>
              {categoriasDisponiveis.map((cat: any) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-300 mb-1">Descrição adicional</label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Ex: Doação da Maria, Compra na loja X..."
              className="w-full bg-gray-700 rounded-lg px-3 py-2 text-white border border-gray-600 focus:border-purple-500 focus:outline-none"
            />
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onCancel} className="bg-gray-600 hover:bg-gray-700 px-4 py-2 rounded-lg text-sm transition text-white">
            <X className="w-4 h-4 inline mr-1" /> Cancelar
          </button>
          <button type="submit" disabled={salvando} className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-sm transition text-white disabled:opacity-50">
            <Save className="w-4 h-4 inline mr-1" /> {salvando ? 'Salvando...' : (editando ? 'Atualizar' : 'Salvar')}
          </button>
        </div>
      </form>
    </div>
  );
}

function FinanceiroDashboard() {
  const { tenant, user, isAdmin, isSuperAdmin } = useAuth();
  const podeEditar = isAdmin || isSuperAdmin;
  
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [transacoes, setTransacoes] = useState([]);
  const [categoriasEntrada, setCategoriasEntrada] = useState([]);
  const [categoriasSaida, setCategoriasSaida] = useState([]);
  const [dados, setDados] = useState({
    saldo: 0,
    entradasMes: 0,
    saidasMes: 0,
    lucro: 0,
    previsto: 0,
    recebido: 0,
    entradasPorTipo: [] as { name: string; value: number }[],
    despesasPorCategoria: [] as { name: string; value: number }[],
  });

  useEffect(() => {
    if (!tenant) return;
    carregarDados();
    carregarCategorias();
  }, [tenant]);

  async function carregarCategorias() {
    const { data: categorias } = await supabase
      .from('finance_categories')
      .select('*')
      .eq('tenant_id', tenant.id);
    
    if (categorias) {
      setCategoriasEntrada(categorias.filter(c => c.kind === 'income'));
      setCategoriasSaida(categorias.filter(c => c.kind === 'expense'));
    }
  }

  async function carregarDados() {
    setLoading(true);
    
    const hoje = new Date();
    const primeiroDia = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const ultimoDia = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
    const primeiroDiaStr = primeiroDia.toISOString().split('T')[0];
    const ultimoDiaStr = ultimoDia.toISOString().split('T')[0];

    const { data: transacoesData } = await supabase
      .from('finance_transactions')
      .select('*, finance_categories(name, color)')
      .eq('tenant_id', tenant.id)
      .order('occurred_on', { ascending: false });

    setTransacoes(transacoesData || []);

    const transacoesMes = transacoesData?.filter(t => 
      t.occurred_on >= primeiroDiaStr && t.occurred_on <= ultimoDiaStr
    ) || [];

    const entradas = transacoesMes.filter(t => t.kind === 'income');
    const despesas = transacoesMes.filter(t => t.kind === 'expense');

    const totalEntradas = entradas.reduce((s, e) => s + e.amount, 0);
    const totalDespesas = despesas.reduce((s, d) => s + d.amount, 0);
    const saldo = totalEntradas - totalDespesas;

    const entradasPorTipoMap: { [key: string]: number } = {};
    entradas.forEach(e => {
      const nome = e.finance_categories?.name || e.description || 'Entrada';
      entradasPorTipoMap[nome] = (entradasPorTipoMap[nome] || 0) + e.amount;
    });

    const despesasPorCategoriaMap: { [key: string]: number } = {};
    despesas.forEach(d => {
      const nome = d.finance_categories?.name || d.description || 'Despesa';
      despesasPorCategoriaMap[nome] = (despesasPorCategoriaMap[nome] || 0) + d.amount;
    });

    setDados({
      saldo,
      entradasMes: totalEntradas,
      saidasMes: totalDespesas,
      lucro: saldo,
      previsto: 0,
      recebido: totalEntradas,
      entradasPorTipo: Object.entries(entradasPorTipoMap).map(([name, value]) => ({ name, value })),
      despesasPorCategoria: Object.entries(despesasPorCategoriaMap).map(([name, value]) => ({ name, value })),
    });
    setLoading(false);
  }

  async function salvarTransacao(data: any) {
    if (!tenant) return;

    const { data: userData } = await supabase.auth.getUser();
    const userId = userData?.user?.id;

    const payload = {
      tenant_id: tenant.id,
      description: data.description,
      amount: data.amount,
      kind: data.kind,
      category_id: data.category_id,
      occurred_on: data.occurred_on,
      created_by: userId,
    };

    let error;
    if (editando) {
      const { error: updateError } = await supabase
        .from('finance_transactions')
        .update(payload)
        .eq('id', editando.id);
      error = updateError;
    } else {
      const { error: insertError } = await supabase
        .from('finance_transactions')
        .insert([payload]);
      error = insertError;
    }

    if (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao salvar: ' + error.message);
      throw error;
    }

    setShowForm(false);
    setEditando(null);
    await carregarDados();
  }

  async function excluirTransacao(id: string) {
    if (!confirm('Tem certeza que deseja excluir este lançamento?')) return;
    
    const { error } = await supabase
      .from('finance_transactions')
      .delete()
      .eq('id', id);
    
    if (error) {
      alert('Erro ao excluir: ' + error.message);
      return;
    }
    
    await carregarDados();
  }

  function editarTransacao(transacao: any) {
    setEditando(transacao);
    setShowForm(true);
  }

  if (loading) {
    return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-700"></div></div>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-purple-400">
          <Flame className="h-3 w-3" /> Pataco da Casa
        </div>
        <div className="flex justify-between items-center flex-wrap gap-2">
          <h1 className="mt-2 font-display text-3xl text-purple-400 md:text-4xl">
            Saravá, {user?.email?.split("@")[0]}!
          </h1>
          {podeEditar && !showForm && (
            <button onClick={() => { setShowForm(true); setEditando(null); }} className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition text-white font-semibold">
              <Plus className="w-4 h-4" /> Novo Lançamento
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-400">{tenant?.name} · Painel financeiro</p>
      </header>

      {showForm && (
        <LancamentoForm
          onSave={salvarTransacao}
          onCancel={() => { setShowForm(false); setEditando(null); }}
          editando={editando}
          categoriasEntrada={categoriasEntrada}
          categoriasSaida={categoriasSaida}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gradient-to-br from-purple-600/20 to-purple-500/10 border-purple-500/30 shadow-lg">
          <CardContent className="p-5">
            <div className="flex justify-between items-start">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-purple-300 font-semibold">Saldo atual</div>
                <div className="mt-2 font-black text-3xl text-purple-400 drop-shadow-lg">{fmt(dados.saldo)}</div>
              </div>
              <Wallet className="h-7 w-7 text-purple-400 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-green-600/20 to-green-500/10 border-green-500/30 shadow-lg">
          <CardContent className="p-5">
            <div className="flex justify-between items-start">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-green-300 font-semibold">Entradas do mês</div>
                <div className="mt-2 font-black text-3xl text-green-400 drop-shadow-lg">{fmt(dados.entradasMes)}</div>
              </div>
              <TrendingUp className="h-7 w-7 text-green-400 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-red-600/20 to-red-500/10 border-red-500/30 shadow-lg">
          <CardContent className="p-5">
            <div className="flex justify-between items-start">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-red-300 font-semibold">Saídas do mês</div>
                <div className="mt-2 font-black text-3xl text-red-400 drop-shadow-lg">{fmt(dados.saidasMes)}</div>
              </div>
              <TrendingDown className="h-7 w-7 text-red-400 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card className={`bg-gradient-to-br shadow-lg ${dados.lucro >= 0 ? 'from-emerald-600/20 to-emerald-500/10 border-emerald-500/30' : 'from-rose-600/20 to-rose-500/10 border-rose-500/30'}`}>
          <CardContent className="p-5">
            <div className="flex justify-between items-start">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">Lucro/Prejuízo</div>
                <div className={`mt-2 font-black text-3xl drop-shadow-lg ${dados.lucro >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmt(dados.lucro)}</div>
              </div>
              <PiggyBank className="h-7 w-7 text-amber-400 opacity-80" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="bg-gradient-to-br from-amber-600/20 to-amber-500/10 border-amber-500/30 shadow-lg">
          <CardContent className="p-5">
            <div className="flex justify-between items-start">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">Previsto (mensalidades)</div>
                <div className="mt-2 font-black text-2xl text-amber-400 drop-shadow-lg">{fmt(dados.previsto)}</div>
              </div>
              <Target className="h-7 w-7 text-amber-400 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-cyan-600/20 to-cyan-500/10 border-cyan-500/30 shadow-lg">
          <CardContent className="p-5">
            <div className="flex justify-between items-start">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-cyan-300 font-semibold">Recebido no mês</div>
                <div className="mt-2 font-black text-2xl text-cyan-400 drop-shadow-lg">{fmt(dados.recebido)}</div>
              </div>
              <CheckCircle2 className="h-7 w-7 text-cyan-400 opacity-80" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos de Pizza com TÍTULOS EM NEGRITO E PRETO */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-gradient-to-br from-indigo-500/10 to-indigo-500/5 border-indigo-500/20 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-black font-extrabold text-lg">
              🥧 Entradas por Categoria
            </CardTitle>
          </CardHeader>
          <CardContent><PizzaChart data={dados.entradasPorTipo} total={dados.entradasMes} /></CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500/10 to-amber-500/5 border-amber-500/20 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-black font-extrabold text-lg">
              🥧 Despesas por Categoria
            </CardTitle>
          </CardHeader>
          <CardContent><PizzaChart data={dados.despesasPorCategoria} total={dados.saidasMes} /></CardContent>
        </Card>
      </div>

      {/* Lista de lançamentos */}
      <Card className="shadow-lg">
        <CardHeader><CardTitle className="flex items-center gap-2 text-white font-bold">📋 Últimos Lançamentos</CardTitle></CardHeader>
        <CardContent>
          {transacoes.length === 0 ? (
            <p className="text-center text-gray-400 py-8">Nenhum lançamento cadastrado</p>
          ) : (
            <div className="space-y-2">
              {transacoes.slice(0, 10).map((t: any) => (
                <div key={t.id} className="flex justify-between items-center p-3 bg-gray-800/50 rounded-lg hover:bg-gray-800 transition">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-base font-bold ${t.kind === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                        {t.kind === 'income' ? '+ R$' : '- R$'} {t.amount.toFixed(2)}
                      </span>
                      <span className="text-sm text-gray-200 font-medium">{t.finance_categories?.name || t.description}</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">{new Date(t.occurred_on).toLocaleDateString('pt-BR')}</div>
                  </div>
                  {podeEditar && (
                    <div className="flex gap-2">
                      <button onClick={() => editarTransacao(t)} className="text-blue-400 hover:text-blue-300 transition p-1">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => excluirTransacao(t.id)} className="text-red-400 hover:text-red-300 transition p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {isAdmin && (
        <Card className="border-amber-500/30 bg-amber-500/5 shadow-lg">
          <CardHeader><CardTitle className="flex items-center gap-2 text-white font-bold"><AlertTriangle className="h-5 w-5 text-amber-500" /> Inadimplência <span className="ml-2 rounded-full bg-amber-500/20 px-2 py-0.5 text-xs text-amber-400">somente administradores</span></CardTitle></CardHeader>
          <CardContent><p className="text-sm text-gray-400">Nenhum médium em atraso. 🎉</p></CardContent>
        </Card>
      )}
    </div>
  );
}
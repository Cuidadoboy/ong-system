import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api";

export default function Cotacoes() {
  const { rfqId } = useParams();
  const navigate = useNavigate();
  const [rfq, setRfq] = useState(null);
  const [cotacoes, setCotacoes] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    fornecedor_id: "", valor_total: "", moeda: "MZN",
    prazo_entrega_dias: "", condicoes_pagamento: "", validade_dias: "30", observacoes: ""
  });
  const [itens, setItens] = useState([{ descricao: "", quantidade: 1, unidade: "Un", valor_unitario: "" }]);

  const carregar = () => {
    api.get(`/api/rfq/${rfqId}`).then((r) => setRfq(r.data));
    api.get(`/api/cotacoes/rfq/${rfqId}`).then((r) => setCotacoes(r.data));
    api.get("/api/fornecedores/").then((r) => setFornecedores(r.data));
  };
  useEffect(() => { carregar(); }, [rfqId]);

  const totalItens = itens.reduce((s, i) => s + (parseFloat(i.quantidade) || 0) * (parseFloat(i.valor_unitario) || 0), 0);

  const updateItem = (idx, field, val) => {
    const novos = [...itens];
    novos[idx][field] = val;
    setItens(novos);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      await api.post("/api/cotacoes/", {
        rfq_id: parseInt(rfqId),
        fornecedor_id: parseInt(form.fornecedor_id),
        valor_total: totalItens || parseFloat(form.valor_total),
        moeda: form.moeda,
        prazo_entrega_dias: parseInt(form.prazo_entrega_dias) || null,
        condicoes_pagamento: form.condicoes_pagamento || null,
        validade_dias: parseInt(form.validade_dias) || null,
        observacoes: form.observacoes || null,
        itens: itens.map((i) => ({
          descricao: i.descricao,
          quantidade: parseFloat(i.quantidade),
          unidade: i.unidade,
          valor_unitario: parseFloat(i.valor_unitario),
        })),
      });
      setMostrarForm(false);
      carregar();
    } catch (err) {
      setErro(err.response?.data?.detail || "Erro ao registar cotação");
    } finally {
      setLoading(false);
    }
  };

  if (!rfq) return <div className="p-8 text-center text-gray-400">A carregar...</div>;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate("/rfq")} className="text-gray-400 hover:text-gray-600">← Voltar</button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-800">{rfq.numero_rfq}</h2>
          <p className="text-gray-500 text-sm">{rfq.titulo}</p>
        </div>
        <span className="text-sm text-gray-500">Prazo: {new Date(rfq.data_limite).toLocaleDateString("pt-MZ")}</span>
        {rfq.status === "Aberto" && (
          <button onClick={() => setMostrarForm(!mostrarForm)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
            {mostrarForm ? "Cancelar" : "+ Registar Cotação"}
          </button>
        )}
      </div>

      {mostrarForm && (
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h3 className="font-semibold text-gray-700 mb-4">Registar Cotação de Fornecedor</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fornecedor *</label>
                <select required value={form.fornecedor_id} onChange={(e) => setForm({ ...form, fornecedor_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  <option value="">Selecionar fornecedor</option>
                  {fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Moeda</label>
                <select value={form.moeda} onChange={(e) => setForm({ ...form, moeda: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  {["MZN", "USD", "EUR"].map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prazo de Entrega (dias)</label>
                <input type="number" value={form.prazo_entrega_dias}
                  onChange={(e) => setForm({ ...form, prazo_entrega_dias: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  placeholder="Ex: 7" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Condições de Pagamento</label>
                <input value={form.condicoes_pagamento}
                  onChange={(e) => setForm({ ...form, condicoes_pagamento: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  placeholder="Ex: 30 dias, pronto pagamento" />
              </div>
            </div>

            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-gray-700">Itens da Proposta</h4>
                <button type="button" onClick={() => setItens([...itens, { descricao: "", quantidade: 1, unidade: "Un", valor_unitario: "" }])}
                  className="text-blue-600 text-xs hover:underline">+ Adicionar</button>
              </div>
              {itens.map((item, idx) => (
                <div key={idx} className="grid grid-cols-4 gap-2 mb-2">
                  <input value={item.descricao} onChange={(e) => updateItem(idx, "descricao", e.target.value)}
                    placeholder="Descrição" required
                    className="col-span-2 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-300" />
                  <input type="number" value={item.quantidade} onChange={(e) => updateItem(idx, "quantidade", e.target.value)}
                    placeholder="Qtd" required min="0.01" step="0.01"
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-300" />
                  <input type="number" value={item.valor_unitario} onChange={(e) => updateItem(idx, "valor_unitario", e.target.value)}
                    placeholder="Valor unit." required min="0" step="0.01"
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-300" />
                </div>
              ))}
              {totalItens > 0 && (
                <div className="text-right mt-2 text-sm font-semibold text-blue-700">
                  Total: {totalItens.toLocaleString("pt-MZ")} {form.moeda}
                </div>
              )}
            </div>

            {erro && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{erro}</div>}
            <div className="flex justify-end">
              <button type="submit" disabled={loading}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {loading ? "A guardar..." : "Guardar Cotação"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow p-5">
        <h3 className="font-semibold text-gray-700 mb-4">Cotações Recebidas ({cotacoes.length})</h3>
        {cotacoes.length === 0 ? (
          <p className="text-gray-400 text-sm">Nenhuma cotação registada ainda.</p>
        ) : (
          <div className="space-y-3">
            {cotacoes.map((c) => (
              <div key={c.id} className={`border rounded-lg p-4 ${c.selecionada ? "border-green-400 bg-green-50" : "border-gray-200"}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-gray-800">{c.fornecedor?.nome}</span>
                    {c.selecionada && <span className="ml-2 text-xs bg-green-600 text-white px-2 py-0.5 rounded-full">ADJUDICADO</span>}
                    <div className="text-xs text-gray-500 mt-0.5">
                      {c.prazo_entrega_dias && `Entrega: ${c.prazo_entrega_dias} dias`}
                      {c.condicoes_pagamento && ` • Pagamento: ${c.condicoes_pagamento}`}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-blue-700">{c.valor_total.toLocaleString("pt-MZ")}</div>
                    <div className="text-xs text-gray-500">{c.moeda}</div>
                  </div>
                </div>
                {rfq.status === "Aberto" && !c.selecionada && (
                  <button
                    onClick={async () => {
                      await api.put(`/api/cotacoes/${c.id}/selecionar`);
                      carregar();
                    }}
                    className="mt-3 text-xs bg-green-600 hover:bg-green-700 text-white px-4 py-1.5 rounded-lg transition">
                    Adjudicar este Fornecedor
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

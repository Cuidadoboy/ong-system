import { useEffect, useState } from "react";
import api from "../api";

const tipos = ["Operacional", "Capital", "Pessoal", "Viagem", "Formação", "Outro"];
const statusCor = {
  Pendente: "bg-yellow-100 text-yellow-700",
  Aprovado: "bg-green-100 text-green-700",
  Rejeitado: "bg-red-100 text-red-700",
};

export default function Despesas() {
  const [despesas, setDespesas] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [budgetLines, setBudgetLines] = useState([]);
  const [projetos, setProjetos] = useState([]);
  const [projetoSel, setProjetoSel] = useState("");
  const [mostrarForm, setMostrarForm] = useState(false);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const podeAprovar = ["Finance Manager", "Country Director"].includes(user.role);

  const [form, setForm] = useState({
    descricao: "", budget_line_id: "", fornecedor_id: "",
    valor: "", moeda: "MZN", data_despesa: "", tipo: "Operacional", referencia: "", observacoes: ""
  });

  const carregar = () => api.get("/api/orcamento/despesas/").then((r) => setDespesas(r.data));
  useEffect(() => {
    carregar();
    api.get("/api/fornecedores/").then((r) => setFornecedores(r.data));
    api.get("/api/projetos/").then((r) => setProjetos(r.data));
  }, []);

  useEffect(() => {
    if (!projetoSel) { setBudgetLines([]); return; }
    api.get(`/api/orcamento/budget-lines/?projeto_id=${projetoSel}`).then((r) => setBudgetLines(r.data));
  }, [projetoSel]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      await api.post("/api/orcamento/despesas/", {
        ...form,
        valor: parseFloat(form.valor),
        budget_line_id: form.budget_line_id ? parseInt(form.budget_line_id) : null,
        fornecedor_id: form.fornecedor_id ? parseInt(form.fornecedor_id) : null,
        data_despesa: new Date(form.data_despesa).toISOString(),
      });
      setMostrarForm(false);
      setForm({ descricao: "", budget_line_id: "", fornecedor_id: "", valor: "", moeda: "MZN", data_despesa: "", tipo: "Operacional", referencia: "", observacoes: "" });
      carregar();
    } catch (err) {
      setErro(err.response?.data?.detail || "Erro ao registar despesa");
    } finally {
      setLoading(false);
    }
  };

  const aprovar = async (id) => {
    await api.put(`/api/orcamento/despesas/${id}/aprovar`);
    carregar();
  };

  const exportarExcel = () => {
    api.get("/api/relatorios/excel/despesas", { responseType: "blob" }).then((r) => {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(r.data);
      link.download = "despesas.xlsx";
      link.click();
    });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Despesas</h2>
          <p className="text-gray-500 text-sm">Registo e aprovação de despesas</p>
        </div>
        <div className="flex gap-2">
        <button onClick={exportarExcel}
          className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg font-medium">
          📊 Excel
        </button>
        <button onClick={() => setMostrarForm(!mostrarForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
          {mostrarForm ? "Cancelar" : "+ Registar Despesa"}
        </button>
        </div>
      </div>

      {mostrarForm && (
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h3 className="font-semibold text-gray-700 mb-4">Nova Despesa</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Descrição *</label>
              <input required value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Descrição da despesa" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Projeto (para Budget Line)</label>
              <select value={projetoSel} onChange={(e) => setProjetoSel(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                <option value="">Selecionar projeto</option>
                {projetos.map((p) => <option key={p.id} value={p.id}>{p.codigo} — {p.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Budget Line</label>
              <select value={form.budget_line_id} onChange={(e) => setForm({ ...form, budget_line_id: e.target.value })}
                disabled={!projetoSel}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:bg-gray-100">
                <option value="">Sem budget line</option>
                {budgetLines.map((bl) => <option key={bl.id} value={bl.id}>{bl.codigo} — {bl.descricao}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fornecedor</label>
              <select value={form.fornecedor_id} onChange={(e) => setForm({ ...form, fornecedor_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                <option value="">Sem fornecedor</option>
                {fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
              <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                {tipos.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Valor *</label>
              <input required type="number" min="0" step="0.01" value={form.valor}
                onChange={(e) => setForm({ ...form, valor: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="0.00" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Moeda</label>
              <select value={form.moeda} onChange={(e) => setForm({ ...form, moeda: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                {["MZN", "USD", "EUR"].map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data da Despesa *</label>
              <input required type="date" value={form.data_despesa}
                onChange={(e) => setForm({ ...form, data_despesa: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Referência / Fatura</label>
              <input value={form.referencia} onChange={(e) => setForm({ ...form, referencia: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Nº da fatura ou recibo" />
            </div>
            {erro && <div className="col-span-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{erro}</div>}
            <div className="col-span-2 flex justify-end">
              <button type="submit" disabled={loading}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {loading ? "A guardar..." : "Registar Despesa"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow">
        {despesas.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhuma despesa registada</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">Número</th>
                <th className="px-4 py-3 text-left">Descrição</th>
                <th className="px-4 py-3 text-left">Budget Line</th>
                <th className="px-4 py-3 text-left">Data</th>
                <th className="px-4 py-3 text-right">Valor</th>
                <th className="px-4 py-3 text-center">Status</th>
                {podeAprovar && <th className="px-4 py-3 text-center">Ação</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {despesas.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-blue-700">{d.numero}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">{d.descricao}</div>
                    <div className="text-xs text-gray-400">{d.tipo} {d.referencia && `• ${d.referencia}`}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">{d.budget_line?.codigo || "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{new Date(d.data_despesa).toLocaleDateString("pt-MZ")}</td>
                  <td className="px-4 py-3 text-right font-semibold">{d.valor.toLocaleString("pt-MZ")} <span className="text-xs text-gray-400">{d.moeda}</span></td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusCor[d.status] || ""}`}>{d.status}</span>
                  </td>
                  {podeAprovar && (
                    <td className="px-4 py-3 text-center">
                      {d.status === "Pendente" && (
                        <button onClick={() => aprovar(d.id)}
                          className="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded transition">
                          Aprovar
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

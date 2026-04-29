import { useEffect, useState } from "react";
import api from "../api";

export default function Projetos() {
  const [projetos, setProjetos] = useState([]);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const podeCriar = ["Finance Manager", "Country Director"].includes(user.role);

  const [form, setForm] = useState({
    codigo: "", nome: "", doador: "", orcamento_total: "",
    data_inicio: "", data_fim: "", local: ""
  });

  const carregar = () => api.get("/api/projetos/").then((r) => setProjetos(r.data));
  useEffect(() => { carregar(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      await api.post("/api/projetos/", { ...form, orcamento_total: parseFloat(form.orcamento_total) });
      setMostrarForm(false);
      setForm({ codigo: "", nome: "", doador: "", orcamento_total: "", data_inicio: "", data_fim: "", local: "" });
      carregar();
    } catch (err) {
      setErro(err.response?.data?.detail || "Erro ao criar projeto");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Projetos</h2>
          <p className="text-gray-500 text-sm">Gestão de projetos e doadores</p>
        </div>
        {podeCriar && (
          <button
            onClick={() => setMostrarForm(!mostrarForm)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            {mostrarForm ? "Cancelar" : "+ Novo Projeto"}
          </button>
        )}
      </div>

      {mostrarForm && (
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h3 className="font-semibold text-gray-700 mb-4">Novo Projeto</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Código *</label>
              <input required value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Ex: PRJ-2024-001" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
              <input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Nome do projeto" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Doador *</label>
              <input required value={form.doador} onChange={(e) => setForm({ ...form, doador: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Ex: USAID, EU, ECHO" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Orçamento Total (MZN) *</label>
              <input required type="number" value={form.orcamento_total} onChange={(e) => setForm({ ...form, orcamento_total: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="0.00" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data Início</label>
              <input type="date" value={form.data_inicio} onChange={(e) => setForm({ ...form, data_inicio: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data Fim</label>
              <input type="date" value={form.data_fim} onChange={(e) => setForm({ ...form, data_fim: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Local de Implementação</label>
              <input value={form.local} onChange={(e) => setForm({ ...form, local: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Ex: Cabo Delgado, Maputo" />
            </div>
            {erro && <div className="col-span-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">{erro}</div>}
            <div className="col-span-2 flex justify-end">
              <button type="submit" disabled={loading}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {loading ? "A guardar..." : "Guardar Projeto"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {projetos.map((p) => (
          <div key={p.id} className="bg-white rounded-xl shadow p-5">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded">{p.codigo}</span>
                <h4 className="font-semibold text-gray-800 mt-2">{p.nome}</h4>
                <p className="text-sm text-gray-500">Doador: <strong>{p.doador}</strong></p>
                {p.local && <p className="text-xs text-gray-400 mt-1">📍 {p.local}</p>}
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-blue-700">{p.orcamento_total.toLocaleString("pt-MZ")}</p>
                <p className="text-xs text-gray-400">MZN</p>
              </div>
            </div>
            {(p.data_inicio || p.data_fim) && (
              <div className="mt-3 pt-3 border-t text-xs text-gray-400 flex gap-4">
                {p.data_inicio && <span>Início: {new Date(p.data_inicio).toLocaleDateString("pt-MZ")}</span>}
                {p.data_fim && <span>Fim: {new Date(p.data_fim).toLocaleDateString("pt-MZ")}</span>}
              </div>
            )}
          </div>
        ))}
        {projetos.length === 0 && (
          <div className="col-span-2 text-center text-gray-400 py-8">Nenhum projeto criado ainda.</div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

const statusCor = {
  Aberto: "bg-green-100 text-green-700",
  Fechado: "bg-gray-100 text-gray-600",
  Adjudicado: "bg-blue-100 text-blue-700",
};

export default function RFQ() {
  const [rfqs, setRfqs] = useState([]);
  const [prsAprovadas, setPrsAprovadas] = useState([]);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ pr_id: "", titulo: "", descricao: "", data_limite: "" });

  const carregar = () => {
    api.get("/api/rfq/").then((r) => setRfqs(r.data));
    api.get("/api/purchase-requests/").then((r) =>
      setPrsAprovadas(r.data.filter((pr) => pr.status === "Aprovado"))
    );
  };
  useEffect(() => { carregar(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      await api.post("/api/rfq/", {
        ...form,
        pr_id: parseInt(form.pr_id),
        data_limite: new Date(form.data_limite).toISOString(),
      });
      setMostrarForm(false);
      setForm({ pr_id: "", titulo: "", descricao: "", data_limite: "" });
      carregar();
    } catch (err) {
      setErro(err.response?.data?.detail || "Erro ao criar RFQ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">RFQ — Pedidos de Cotação</h2>
          <p className="text-gray-500 text-sm">Request for Quotation</p>
        </div>
        <button onClick={() => setMostrarForm(!mostrarForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
          {mostrarForm ? "Cancelar" : "+ Novo RFQ"}
        </button>
      </div>

      {mostrarForm && (
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h3 className="font-semibold text-gray-700 mb-4">Criar RFQ</h3>
          {prsAprovadas.length === 0 && (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-2 rounded-lg text-sm mb-4">
              Não há PRs aprovadas disponíveis. Aprove uma PR primeiro.
            </div>
          )}
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">PR Associada *</label>
              <select required value={form.pr_id} onChange={(e) => setForm({ ...form, pr_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                <option value="">Selecione a PR aprovada</option>
                {prsAprovadas.map((pr) => (
                  <option key={pr.id} value={pr.id}>{pr.numero_pr} — {pr.titulo}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data Limite de Resposta *</label>
              <input type="date" required value={form.data_limite}
                onChange={(e) => setForm({ ...form, data_limite: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
              <input required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Ex: Cotação para equipamentos informáticos" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Descrição / Requisitos</label>
              <textarea rows={3} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Especifique os requisitos para os fornecedores..." />
            </div>
            {erro && <div className="col-span-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{erro}</div>}
            <div className="col-span-2 flex justify-end">
              <button type="submit" disabled={loading || prsAprovadas.length === 0}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {loading ? "A criar..." : "Criar RFQ"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow">
        {rfqs.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhum RFQ criado ainda</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">Número</th>
                <th className="px-4 py-3 text-left">Título</th>
                <th className="px-4 py-3 text-left">PR</th>
                <th className="px-4 py-3 text-left">Data Limite</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rfqs.map((rfq) => (
                <tr key={rfq.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono font-medium text-blue-700">{rfq.numero_rfq}</td>
                  <td className="px-4 py-3 text-gray-800">{rfq.titulo}</td>
                  <td className="px-4 py-3 text-gray-500">{rfq.purchase_request?.numero_pr}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(rfq.data_limite).toLocaleDateString("pt-MZ")}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusCor[rfq.status] || "bg-gray-100 text-gray-600"}`}>
                      {rfq.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center space-x-2">
                    <Link to={`/rfq/${rfq.id}/cotacoes`}
                      className="text-blue-600 hover:underline text-xs">
                      Cotações
                    </Link>
                    {rfq.status === "Aberto" && (
                      <Link to={`/rfq/${rfq.id}/comparar`}
                        className="text-green-600 hover:underline text-xs">
                        Comparar
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

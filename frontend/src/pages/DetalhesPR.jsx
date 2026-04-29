import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api";

const statusCor = {
  Rascunho: "bg-gray-100 text-gray-600",
  Pendente: "bg-yellow-100 text-yellow-700",
  Aprovado: "bg-green-100 text-green-700",
  Rejeitado: "bg-red-100 text-red-700",
  "Em Cotação": "bg-blue-100 text-blue-700",
  Concluído: "bg-purple-100 text-purple-700",
};

export default function DetalhesPR() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [pr, setPr] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aprovando, setAprovando] = useState(false);
  const [observacao, setObservacao] = useState("");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const podeAprovar = ["Finance Manager", "Country Director", "Project Manager"].includes(user.role);

  useEffect(() => {
    api.get(`/api/purchase-requests/${id}`).then((r) => {
      setPr(r.data);
      setLoading(false);
    });
  }, [id]);

  const handleAprovacao = async (novoStatus) => {
    setAprovando(true);
    try {
      const res = await api.put(`/api/purchase-requests/${id}/aprovacao`, {
        status: novoStatus,
        observacao,
      });
      setPr(res.data);
      setObservacao("");
    } catch (err) {
      alert(err.response?.data?.detail || "Erro na aprovação");
    } finally {
      setAprovando(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-400">A carregar...</div>;
  if (!pr) return <div className="p-8 text-center text-gray-400">PR não encontrado</div>;

  const total = pr.itens.reduce(
    (acc, i) => acc + (i.quantidade || 0) * (i.valor_unitario_estimado || 0),
    0
  );

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate("/purchase-requests")} className="text-gray-400 hover:text-gray-600">
          ← Voltar
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-800">{pr.numero_pr}</h2>
          <p className="text-gray-500 text-sm">{pr.titulo}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusCor[pr.status] || ""}`}>
          {pr.status}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="md:col-span-2 bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-700 mb-4 pb-2 border-b">Detalhes</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><span className="text-gray-500">Projeto:</span> <span className="font-medium">{pr.projeto?.nome}</span></div>
            <div><span className="text-gray-500">Doador:</span> <span className="font-medium">{pr.projeto?.doador}</span></div>
            <div><span className="text-gray-500">Budget Line:</span> <span className="font-medium">{pr.budget_line || "—"}</span></div>
            <div><span className="text-gray-500">Prioridade:</span> <span className="font-medium">{pr.prioridade}</span></div>
            <div><span className="text-gray-500">Solicitante:</span> <span className="font-medium">{pr.solicitante?.nome}</span></div>
            <div><span className="text-gray-500">Data Nec.:</span> <span className="font-medium">{pr.data_necessidade ? new Date(pr.data_necessidade).toLocaleDateString("pt-MZ") : "—"}</span></div>
          </div>
          {pr.justificativa && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
              <strong>Justificativa:</strong> {pr.justificativa}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-700 mb-4 pb-2 border-b">Valor</h3>
          <div className="text-2xl font-bold text-blue-700">
            {(total || pr.valor_estimado || 0).toLocaleString("pt-MZ")}
          </div>
          <div className="text-sm text-gray-500">{pr.moeda}</div>
          <div className="mt-4 text-xs text-gray-400">
            Criado em: {new Date(pr.criado_em).toLocaleDateString("pt-MZ")}
          </div>
        </div>
      </div>

      {/* Itens */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h3 className="font-semibold text-gray-700 mb-4 pb-2 border-b">Itens ({pr.itens.length})</h3>
        {pr.itens.length === 0 ? (
          <p className="text-gray-400 text-sm">Sem itens registados</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-3 py-2 text-left">#</th>
                <th className="px-3 py-2 text-left">Descrição</th>
                <th className="px-3 py-2 text-right">Qtd</th>
                <th className="px-3 py-2 text-left">Un.</th>
                <th className="px-3 py-2 text-right">Valor Unit.</th>
                <th className="px-3 py-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pr.itens.map((item, idx) => (
                <tr key={item.id}>
                  <td className="px-3 py-2 text-gray-400">{idx + 1}</td>
                  <td className="px-3 py-2">{item.descricao}</td>
                  <td className="px-3 py-2 text-right">{item.quantidade}</td>
                  <td className="px-3 py-2">{item.unidade}</td>
                  <td className="px-3 py-2 text-right">{item.valor_unitario_estimado?.toLocaleString("pt-MZ") || "—"}</td>
                  <td className="px-3 py-2 text-right font-medium">
                    {((item.quantidade || 0) * (item.valor_unitario_estimado || 0)).toLocaleString("pt-MZ")}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-blue-50">
                <td colSpan={5} className="px-3 py-2 text-right font-semibold text-gray-700">Total Estimado:</td>
                <td className="px-3 py-2 text-right font-bold text-blue-700">{total.toLocaleString("pt-MZ")} {pr.moeda}</td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {/* Aprovação */}
      {podeAprovar && pr.status === "Pendente" && (
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-700 mb-4 pb-2 border-b">Decisão de Aprovação</h3>
          <textarea
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Observação (opcional)..."
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 mb-4"
          />
          <div className="flex gap-3">
            <button
              onClick={() => handleAprovacao("Aprovado")}
              disabled={aprovando}
              className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
            >
              ✓ Aprovar
            </button>
            <button
              onClick={() => handleAprovacao("Rejeitado")}
              disabled={aprovando}
              className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
            >
              ✗ Rejeitar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

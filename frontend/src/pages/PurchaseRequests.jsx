import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

const statusCor = {
  Rascunho: "bg-gray-100 text-gray-600",
  Pendente: "bg-yellow-100 text-yellow-700",
  Aprovado: "bg-green-100 text-green-700",
  Rejeitado: "bg-red-100 text-red-700",
  "Em Cotação": "bg-blue-100 text-blue-700",
  Concluído: "bg-purple-100 text-purple-700",
};

const prioridadeCor = {
  Baixa: "text-gray-500",
  Normal: "text-blue-600",
  Alta: "text-orange-500",
  Urgente: "text-red-600 font-semibold",
};

export default function PurchaseRequests() {
  const [prs, setPrs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState("");

  useEffect(() => {
    api.get("/api/purchase-requests/").then((r) => {
      setPrs(r.data);
      setLoading(false);
    });
  }, []);

  const filtrados = prs.filter(
    (pr) =>
      pr.numero_pr.toLowerCase().includes(filtro.toLowerCase()) ||
      pr.titulo.toLowerCase().includes(filtro.toLowerCase()) ||
      pr.status.toLowerCase().includes(filtro.toLowerCase())
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Purchase Requests</h2>
          <p className="text-gray-500 text-sm">Requisições de compra</p>
        </div>
        <Link
          to="/purchase-requests/novo"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
        >
          + Nova PR
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow">
        <div className="p-4 border-b">
          <input
            type="text"
            placeholder="Pesquisar por número, título ou status..."
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
          />
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-400">A carregar...</div>
        ) : filtrados.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhuma PR encontrada</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">Número</th>
                <th className="px-4 py-3 text-left">Título</th>
                <th className="px-4 py-3 text-left">Projeto</th>
                <th className="px-4 py-3 text-left">Prioridade</th>
                <th className="px-4 py-3 text-right">Valor Est.</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtrados.map((pr) => (
                <tr key={pr.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono font-medium text-blue-700">{pr.numero_pr}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">{pr.titulo}</div>
                    <div className="text-xs text-gray-400">{pr.solicitante?.nome}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{pr.projeto?.codigo}</td>
                  <td className={`px-4 py-3 ${prioridadeCor[pr.prioridade] || ""}`}>{pr.prioridade}</td>
                  <td className="px-4 py-3 text-right font-medium">
                    {pr.valor_estimado
                      ? `${pr.valor_estimado.toLocaleString("pt-MZ")} ${pr.moeda}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusCor[pr.status] || ""}`}>
                      {pr.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Link
                      to={`/purchase-requests/${pr.id}`}
                      className="text-blue-600 hover:underline text-xs"
                    >
                      Ver
                    </Link>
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

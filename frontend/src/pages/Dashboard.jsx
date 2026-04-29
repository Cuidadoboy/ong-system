import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

export default function Dashboard() {
  const [resumoPR, setResumoPR] = useState(null);
  const [projetos, setProjetos] = useState([]);
  const [despesas, setDespesas] = useState([]);
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => {
    api.get("/api/purchase-requests/dashboard/resumo").then((r) => setResumoPR(r.data));
    api.get("/api/projetos/").then((r) => setProjetos(r.data));
    api.get("/api/orcamento/despesas/").then((r) => setDespesas(r.data.slice(0, 5)));
  }, []);

  const totalDespesasMes = despesas
    .filter((d) => {
      const mes = new Date().getMonth();
      return new Date(d.data_despesa).getMonth() === mes && d.status === "Aprovado";
    })
    .reduce((s, d) => s + d.valor, 0);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
        <p className="text-gray-500 text-sm">Bem-vindo, {user.nome} • {user.role}</p>
      </div>

      {/* Cards PRs */}
      {resumoPR && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Total PRs", value: resumoPR.total, bg: "bg-blue-500", icon: "📋" },
            { label: "Pendentes", value: resumoPR.pendentes, bg: "bg-yellow-500", icon: "⏳" },
            { label: "Aprovados", value: resumoPR.aprovados, bg: "bg-green-500", icon: "✅" },
            { label: "Rejeitados", value: resumoPR.rejeitados, bg: "bg-red-500", icon: "❌" },
          ].map((c) => (
            <div key={c.label} className={`${c.bg} text-white rounded-xl p-5 shadow`}>
              <div className="text-3xl mb-1">{c.icon}</div>
              <div className="text-3xl font-bold">{c.value}</div>
              <div className="text-sm opacity-90">{c.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Projetos */}
        <div className="bg-white rounded-xl shadow p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-700">Projetos Activos ({projetos.length})</h3>
            <Link to="/projetos" className="text-blue-600 text-xs hover:underline">Ver todos</Link>
          </div>
          {projetos.length === 0 ? (
            <p className="text-gray-400 text-sm">Nenhum projeto criado.</p>
          ) : (
            <div className="space-y-3">
              {projetos.slice(0, 4).map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <span className="font-medium text-gray-800 text-sm">{p.nome}</span>
                    <p className="text-xs text-gray-400">{p.codigo} • {p.doador}</p>
                  </div>
                  <p className="text-sm font-semibold text-blue-700">
                    {p.orcamento_total.toLocaleString("pt-MZ")} MZN
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Despesas recentes */}
        <div className="bg-white rounded-xl shadow p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-700">Despesas Recentes</h3>
            <Link to="/despesas" className="text-blue-600 text-xs hover:underline">Ver todas</Link>
          </div>
          <div className="mb-3 p-3 bg-orange-50 rounded-lg">
            <p className="text-xs text-gray-500">Despesas aprovadas este mês</p>
            <p className="text-xl font-bold text-orange-600">{totalDespesasMes.toLocaleString("pt-MZ")} MZN</p>
          </div>
          {despesas.length === 0 ? (
            <p className="text-gray-400 text-sm">Nenhuma despesa registada.</p>
          ) : (
            <div className="space-y-2">
              {despesas.map((d) => (
                <div key={d.id} className="flex items-center justify-between text-sm">
                  <div>
                    <span className="text-gray-700">{d.descricao}</span>
                    <span className="text-xs text-gray-400 ml-2">{new Date(d.data_despesa).toLocaleDateString("pt-MZ")}</span>
                  </div>
                  <span className="font-medium text-gray-800">{d.valor.toLocaleString("pt-MZ")}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

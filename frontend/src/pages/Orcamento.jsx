import { useEffect, useState } from "react";
import api from "../api";

export default function Orcamento() {
  const [projetos, setProjetos] = useState([]);
  const [projetoSel, setProjetoSel] = useState("");
  const [relatorio, setRelatorio] = useState(null);
  const [budgetLines, setBudgetLines] = useState([]);
  const [mostrarFormBL, setMostrarFormBL] = useState(false);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const podeCriar = ["Finance Manager", "Country Director"].includes(user.role);

  const [formBL, setFormBL] = useState({ codigo: "", descricao: "", valor_aprovado: "", moeda: "MZN" });

  useEffect(() => {
    api.get("/api/projetos/").then((r) => setProjetos(r.data));
  }, []);

  useEffect(() => {
    if (!projetoSel) return;
    api.get(`/api/orcamento/relatorio/${projetoSel}`).then((r) => setRelatorio(r.data));
    api.get(`/api/orcamento/budget-lines/?projeto_id=${projetoSel}`).then((r) => setBudgetLines(r.data));
  }, [projetoSel]);

  const criarBL = async (e) => {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      await api.post("/api/orcamento/budget-lines/", {
        ...formBL,
        projeto_id: parseInt(projetoSel),
        valor_aprovado: parseFloat(formBL.valor_aprovado),
      });
      setMostrarFormBL(false);
      setFormBL({ codigo: "", descricao: "", valor_aprovado: "", moeda: "MZN" });
      api.get(`/api/orcamento/relatorio/${projetoSel}`).then((r) => setRelatorio(r.data));
      api.get(`/api/orcamento/budget-lines/?projeto_id=${projetoSel}`).then((r) => setBudgetLines(r.data));
    } catch (err) {
      setErro(err.response?.data?.detail || "Erro ao criar budget line");
    } finally {
      setLoading(false);
    }
  };

  const exportarPDF = () => {
    if (!projetoSel) return;
    import("../api").then(({ default: a }) => {
      a.get(`/api/relatorios/pdf/orcamento/${projetoSel}`, { responseType: "blob" }).then((r) => {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(r.data);
        link.download = `orcamento_${projetoSel}.pdf`;
        link.click();
      });
    });
  };

  const burnColor = (rate) => {
    if (rate >= 90) return "bg-red-500";
    if (rate >= 70) return "bg-orange-400";
    return "bg-green-500";
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Gestão Orçamental</h2>
        <p className="text-gray-500 text-sm">Budget Lines • Planeado vs Executado • Burn Rate</p>
      </div>

      <div className="bg-white rounded-xl shadow p-5 mb-6">
        <div className="flex items-end gap-4">
        <div className="flex-1">
        <label className="block text-sm font-medium text-gray-700 mb-2">Selecionar Projeto</label>
        <select value={projetoSel} onChange={(e) => setProjetoSel(e.target.value)}
          className="w-full max-w-md px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
          <option value="">Escolha um projeto...</option>
          {projetos.map((p) => <option key={p.id} value={p.id}>{p.codigo} — {p.nome}</option>)}
        </select>
        </div>
        {projetoSel && (
          <button onClick={exportarPDF}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg font-medium whitespace-nowrap">
            📄 Exportar PDF
          </button>
        )}
        </div>
      </div>

      {relatorio && (
        <>
          {/* Resumo */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Orçamento Total", value: relatorio.orcamento_total, cor: "border-blue-400 bg-blue-50" },
              { label: "Budget Aprovado", value: relatorio.total_aprovado_budget, cor: "border-green-400 bg-green-50" },
              { label: "Total Executado", value: relatorio.total_executado, cor: "border-orange-400 bg-orange-50" },
              { label: "Saldo Disponível", value: relatorio.saldo_total, cor: "border-purple-400 bg-purple-50" },
            ].map((card) => (
              <div key={card.label} className={`border-l-4 ${card.cor} rounded-lg p-4`}>
                <p className="text-xs text-gray-500 mb-1">{card.label}</p>
                <p className="text-xl font-bold text-gray-800">{card.value.toLocaleString("pt-MZ")}</p>
                <p className="text-xs text-gray-400">MZN</p>
              </div>
            ))}
          </div>

          {/* Burn Rate Geral */}
          <div className="bg-white rounded-xl shadow p-5 mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-gray-700">Burn Rate Geral</span>
              <span className="text-lg font-bold text-gray-800">{relatorio.burn_rate_geral}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div className={`h-3 rounded-full transition-all ${burnColor(relatorio.burn_rate_geral)}`}
                style={{ width: `${Math.min(relatorio.burn_rate_geral, 100)}%` }} />
            </div>
          </div>

          {/* Budget Lines */}
          <div className="bg-white rounded-xl shadow p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-700">Budget Lines</h3>
              {podeCriar && (
                <button onClick={() => setMostrarFormBL(!mostrarFormBL)}
                  className="text-blue-600 text-sm hover:underline">
                  {mostrarFormBL ? "Cancelar" : "+ Adicionar Budget Line"}
                </button>
              )}
            </div>

            {mostrarFormBL && (
              <form onSubmit={criarBL} className="grid grid-cols-4 gap-3 mb-5 p-4 bg-gray-50 rounded-lg">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Código *</label>
                  <input required value={formBL.codigo} onChange={(e) => setFormBL({ ...formBL, codigo: e.target.value })}
                    placeholder="Ex: 1.1.1"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Descrição *</label>
                  <input required value={formBL.descricao} onChange={(e) => setFormBL({ ...formBL, descricao: e.target.value })}
                    placeholder="Ex: Salários do pessoal"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Valor Aprovado *</label>
                  <input required type="number" value={formBL.valor_aprovado}
                    onChange={(e) => setFormBL({ ...formBL, valor_aprovado: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                </div>
                {erro && <div className="col-span-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{erro}</div>}
                <div className="col-span-4 flex justify-end">
                  <button type="submit" disabled={loading}
                    className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                    {loading ? "A guardar..." : "Guardar"}
                  </button>
                </div>
              </form>
            )}

            {relatorio.linhas.length === 0 ? (
              <p className="text-gray-400 text-sm">Nenhuma budget line criada ainda.</p>
            ) : (
              <div className="space-y-3">
                {relatorio.linhas.map((linha) => (
                  <div key={linha.id} className="border border-gray-100 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <span className="text-xs font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded mr-2">{linha.codigo}</span>
                        <span className="text-sm font-medium text-gray-800">{linha.descricao}</span>
                      </div>
                      <span className={`text-sm font-bold ${linha.burn_rate >= 90 ? "text-red-600" : "text-gray-700"}`}>
                        {linha.burn_rate}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                      <div className={`h-2 rounded-full ${burnColor(linha.burn_rate)}`}
                        style={{ width: `${Math.min(linha.burn_rate, 100)}%` }} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs text-gray-500">
                      <span>Aprovado: <strong>{linha.valor_aprovado.toLocaleString("pt-MZ")}</strong></span>
                      <span>Executado: <strong>{linha.executado.toLocaleString("pt-MZ")}</strong></span>
                      <span>Saldo: <strong className={linha.saldo < 0 ? "text-red-600" : "text-green-600"}>
                        {linha.saldo.toLocaleString("pt-MZ")}
                      </strong></span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

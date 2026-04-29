import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

const CORES = ["#1E40AF", "#065F46", "#7C3AED", "#B45309", "#DC2626", "#0891B2"];

function BarChart({ dados, labelKey, valueKey, cor = "#1E40AF", title }) {
  if (!dados || dados.length === 0) return null;
  const max = Math.max(...dados.map((d) => d[valueKey])) || 1;
  return (
    <div>
      {title && <p className="text-sm font-semibold text-gray-600 mb-3">{title}</p>}
      <div className="space-y-2">
        {dados.map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="w-24 text-gray-500 truncate text-right">{d[labelKey]}</span>
            <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden">
              <div
                className="h-5 rounded-full flex items-center pl-2 text-white font-medium transition-all"
                style={{ width: `${Math.max((d[valueKey] / max) * 100, 3)}%`, backgroundColor: cor }}
              >
                {d[valueKey] > 0 ? d[valueKey].toLocaleString("pt-MZ") : ""}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DonutChart({ dados, labelKey, valueKey, title }) {
  if (!dados || dados.length === 0) return null;
  const total = dados.reduce((s, d) => s + d[valueKey], 0);
  return (
    <div>
      {title && <p className="text-sm font-semibold text-gray-600 mb-3">{title}</p>}
      <div className="flex items-center gap-4">
        <div className="w-24 h-24 relative flex-shrink-0">
          <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
            {(() => {
              let offset = 0;
              return dados.map((d, i) => {
                const pct = total > 0 ? (d[valueKey] / total) * 100 : 0;
                const el = (
                  <circle key={i} cx="18" cy="18" r="15.9" fill="transparent"
                    stroke={CORES[i % CORES.length]} strokeWidth="3.5"
                    strokeDasharray={`${pct} ${100 - pct}`}
                    strokeDashoffset={-offset} />
                );
                offset += pct;
                return el;
              });
            })()}
          </svg>
          <div className="absolute inset-0 flex items-center justify-center text-lg font-bold text-gray-700">{total}</div>
        </div>
        <div className="space-y-1 flex-1">
          {dados.map((d, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: CORES[i % CORES.length] }} />
              <span className="text-gray-600">{d[labelKey]}</span>
              <span className="ml-auto font-semibold">{d[valueKey]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DashboardExecutivo() {
  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(true);
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => {
    api.get("/api/relatorios/dashboard-executivo")
      .then((r) => { setDados(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const baixarPDF = (url, nome) => {
    api.get(url, { responseType: "blob" }).then((r) => {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(r.data);
      link.download = nome;
      link.click();
    });
  };

  const baixarExcel = (url, nome) => {
    api.get(url, { responseType: "blob" }).then((r) => {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(r.data);
      link.download = nome;
      link.click();
    });
  };

  if (loading) return <div className="p-8 text-center text-gray-400">A carregar dashboard executivo...</div>;
  if (!dados) return <div className="p-8 text-center text-gray-400">Erro ao carregar dados</div>;

  const { financas, procurement, operacoes, graficos } = dados;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Dashboard Executivo</h2>
          <p className="text-gray-500 text-sm">Visão geral do sistema — {user.role}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => baixarPDF("/api/relatorios/pdf/procurement", "procurement.pdf")}
            className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg font-medium">
            📄 PDF Procurement
          </button>
          <button onClick={() => baixarExcel("/api/relatorios/excel/despesas", "despesas.xlsx")}
            className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-xs rounded-lg font-medium">
            📊 Excel Despesas
          </button>
          <button onClick={() => baixarExcel("/api/relatorios/excel/purchase-requests", "purchase_requests.xlsx")}
            className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded-lg font-medium">
            📊 Excel PRs
          </button>
        </div>
      </div>

      {/* KPIs principais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Orçamento Total", value: financas.total_orcamento.toLocaleString("pt-MZ") + " MZN", sub: `${financas.burn_rate_geral}% executado`, cor: "border-blue-500 bg-blue-50" },
          { label: "Despesas Aprovadas", value: financas.total_despesas_aprovadas.toLocaleString("pt-MZ") + " MZN", sub: "Total acumulado", cor: "border-green-500 bg-green-50" },
          { label: "Total Beneficiários", value: operacoes.total_beneficiarios.toLocaleString(), sub: `${operacoes.total_projetos} projectos activos`, cor: "border-purple-500 bg-purple-50" },
          { label: "Adiantamentos", value: financas.adiantamentos_por_liquidar.toLocaleString("pt-MZ") + " MZN", sub: "Por liquidar", cor: "border-orange-500 bg-orange-50" },
        ].map((c) => (
          <div key={c.label} className={`border-l-4 ${c.cor} rounded-xl p-5`}>
            <p className="text-xs text-gray-500 mb-1">{c.label}</p>
            <p className="text-xl font-bold text-gray-800">{c.value}</p>
            <p className="text-xs text-gray-400 mt-1">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Alertas */}
      {(operacoes.incidentes_abertos > 0 || operacoes.travels_pendentes > 0 || procurement.prs_pendentes > 0) && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
          <p className="text-sm font-semibold text-orange-800 mb-2">Atenção necessária:</p>
          <div className="flex gap-4 flex-wrap text-sm text-orange-700">
            {procurement.prs_pendentes > 0 && <Link to="/purchase-requests" className="hover:underline">📋 {procurement.prs_pendentes} PRs pendentes de aprovação</Link>}
            {operacoes.travels_pendentes > 0 && <Link to="/seguranca" className="hover:underline">✈️ {operacoes.travels_pendentes} travel requests pendentes</Link>}
            {operacoes.incidentes_abertos > 0 && <Link to="/seguranca" className="hover:underline">🔴 {operacoes.incidentes_abertos} incidentes em aberto</Link>}
          </div>
        </div>
      )}

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow p-5">
          <BarChart
            title="Despesas por Mês (MZN)"
            dados={graficos.despesas_por_mes}
            labelKey="mes"
            valueKey="total"
            cor="#1E40AF"
          />
        </div>
        <div className="bg-white rounded-xl shadow p-5">
          <DonutChart
            title="PRs por Status"
            dados={graficos.prs_por_status.filter(d => d.total > 0)}
            labelKey="status"
            valueKey="total"
          />
        </div>
        <div className="bg-white rounded-xl shadow p-5">
          <BarChart
            title="Burn Rate por Projeto (%)"
            dados={graficos.burn_por_projeto}
            labelKey="projeto"
            valueKey="burn_rate"
            cor="#065F46"
          />
        </div>
      </div>

      {/* Resumo operacional */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: "PRs Total", value: procurement.prs_total, link: "/purchase-requests", cor: "bg-blue-500" },
          { label: "Staff Activo", value: operacoes.total_staff, link: "/rh", cor: "bg-green-600" },
          { label: "Incidentes Abertos", value: operacoes.incidentes_abertos, link: "/seguranca", cor: operacoes.incidentes_abertos > 0 ? "bg-red-500" : "bg-gray-400" },
          { label: "Travels Pendentes", value: operacoes.travels_pendentes, link: "/seguranca", cor: operacoes.travels_pendentes > 0 ? "bg-orange-500" : "bg-gray-400" },
        ].map((c) => (
          <Link key={c.label} to={c.link} className={`${c.cor} text-white rounded-xl p-4 hover:opacity-90 transition`}>
            <p className="text-xs opacity-80">{c.label}</p>
            <p className="text-3xl font-bold mt-1">{c.value}</p>
          </Link>
        ))}
      </div>

      {/* Exportações rápidas */}
      <div className="bg-white rounded-xl shadow p-5">
        <h3 className="font-semibold text-gray-700 mb-4">Exportações Rápidas</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "PRs em Excel", url: "/api/relatorios/excel/purchase-requests", file: "purchase_requests.xlsx", cor: "border-blue-300 hover:bg-blue-50", tipo: "excel" },
            { label: "Despesas em Excel", url: "/api/relatorios/excel/despesas", file: "despesas.xlsx", cor: "border-green-300 hover:bg-green-50", tipo: "excel" },
            { label: "Fornecedores em Excel", url: "/api/relatorios/excel/fornecedores", file: "fornecedores.xlsx", cor: "border-purple-300 hover:bg-purple-50", tipo: "excel" },
            { label: "Procurement em PDF", url: "/api/relatorios/pdf/procurement", file: "procurement.pdf", cor: "border-red-300 hover:bg-red-50", tipo: "pdf" },
          ].map((e) => (
            <button key={e.label}
              onClick={() => e.tipo === "pdf" ? baixarPDF(e.url, e.file) : baixarExcel(e.url, e.file)}
              className={`border-2 ${e.cor} rounded-xl p-4 text-left transition`}>
              <div className="text-2xl mb-1">{e.tipo === "pdf" ? "📄" : "📊"}</div>
              <p className="text-sm font-medium text-gray-700">{e.label}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import api from "../api";

const BASE = "http://localhost:8001";

export default function Relatorios() {
  const [projetos, setProjetos] = useState([]);
  const [projetoSel, setProjetoSel] = useState("");
  const [carregando, setCarregando] = useState({});

  useEffect(() => {
    api.get("/api/projetos/").then((r) => setProjetos(r.data));
  }, []);

  const exportar = (endpoint, filename, key) => {
    setCarregando((c) => ({ ...c, [key]: true }));
    const token = localStorage.getItem("token");
    fetch(`${BASE}${endpoint}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        if (!res.ok) return res.json().then((d) => Promise.reject(d.detail || "Erro"));
        return res.blob();
      })
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      })
      .catch((err) => alert("Erro: " + err))
      .finally(() => setCarregando((c) => ({ ...c, [key]: false })));
  };

  const hoje = new Date().toISOString().slice(0, 10).replace(/-/g, "");

  const relatoriosExcel = [
    {
      key: "prs",
      titulo: "Purchase Requests",
      descricao: "Lista completa de PRs com status, valores e projetos",
      endpoint: "/api/relatorios/excel/purchase-requests",
      filename: `purchase_requests_${hoje}.xlsx`,
      cor: "bg-blue-600 hover:bg-blue-700",
    },
    {
      key: "despesas",
      titulo: "Despesas",
      descricao: "Todas as despesas com totais por budget line e fornecedor",
      endpoint: "/api/relatorios/excel/despesas",
      filename: `despesas_${hoje}.xlsx`,
      cor: "bg-green-600 hover:bg-green-700",
    },
    {
      key: "fornecedores",
      titulo: "Fornecedores",
      descricao: "Lista de fornecedores activos com NUIT, categoria e contactos",
      endpoint: "/api/relatorios/excel/fornecedores",
      filename: `fornecedores_${hoje}.xlsx`,
      cor: "bg-purple-600 hover:bg-purple-700",
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Relatórios</h2>
        <p className="text-gray-500 text-sm">Exportar dados em Excel e PDF</p>
      </div>

      {/* Excel */}
      <div className="mb-8">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
          <span className="text-green-600 text-lg">📊</span> Exportar Excel
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {relatoriosExcel.map((r) => (
            <div key={r.key} className="bg-white rounded-xl shadow p-5 flex flex-col justify-between">
              <div className="mb-4">
                <p className="font-semibold text-gray-800 mb-1">{r.titulo}</p>
                <p className="text-sm text-gray-500">{r.descricao}</p>
              </div>
              <button
                onClick={() => exportar(r.endpoint, r.filename, r.key)}
                disabled={carregando[r.key]}
                className={`${r.cor} text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition`}
              >
                {carregando[r.key] ? "A gerar..." : "Exportar .xlsx"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* PDF */}
      <div>
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
          <span className="text-red-600 text-lg">📄</span> Exportar PDF
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* PDF Procurement */}
          <div className="bg-white rounded-xl shadow p-5 flex flex-col justify-between">
            <div className="mb-4">
              <p className="font-semibold text-gray-800 mb-1">Relatório de Procurement</p>
              <p className="text-sm text-gray-500">Sumário de todas as Purchase Requests com status e valores</p>
            </div>
            <button
              onClick={() => exportar("/api/relatorios/pdf/procurement", `procurement_${hoje}.pdf`, "pdf_proc")}
              disabled={carregando["pdf_proc"]}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition"
            >
              {carregando["pdf_proc"] ? "A gerar..." : "Exportar .pdf"}
            </button>
          </div>

          {/* PDF Orçamento por Projeto */}
          <div className="bg-white rounded-xl shadow p-5 flex flex-col justify-between">
            <div className="mb-4">
              <p className="font-semibold text-gray-800 mb-1">Relatório Orçamental por Projeto</p>
              <p className="text-sm text-gray-500">Budget lines, valores aprovados, executados e burn rate</p>
              <div className="mt-3">
                <label className="block text-xs font-medium text-gray-700 mb-1">Selecionar Projeto *</label>
                <select
                  value={projetoSel}
                  onChange={(e) => setProjetoSel(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                >
                  <option value="">Escolha um projeto...</option>
                  {projetos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} — {p.nome}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              onClick={() => {
                if (!projetoSel) return alert("Selecione um projeto primeiro.");
                const proj = projetos.find((p) => String(p.id) === String(projetoSel));
                exportar(
                  `/api/relatorios/pdf/orcamento/${projetoSel}`,
                  `orcamento_${proj?.codigo || projetoSel}_${hoje}.pdf`,
                  "pdf_orc"
                );
              }}
              disabled={carregando["pdf_orc"] || !projetoSel}
              className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition"
            >
              {carregando["pdf_orc"] ? "A gerar..." : "Exportar .pdf"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

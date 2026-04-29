import { useEffect, useState } from "react";
import api from "../api";

const TABS = ["Indicadores", "Atividades", "Beneficiários"];
const statusCor = { Planeado: "bg-gray-100 text-gray-600", "Em Curso": "bg-blue-100 text-blue-700", Concluído: "bg-green-100 text-green-700", Cancelado: "bg-red-100 text-red-700" };

export default function ME() {
  const [tab, setTab] = useState("Indicadores");
  const [projetos, setProjetos] = useState([]);
  const [projetoSel, setProjetoSel] = useState("");
  const [dashboard, setDashboard] = useState(null);
  const [indicadores, setIndicadores] = useState([]);
  const [atividades, setAtividades] = useState([]);
  const [beneficiarios, setBeneficiarios] = useState([]);
  const [benStats, setBenStats] = useState(null);
  const [indSel, setIndSel] = useState(null);
  const [medicoes, setMedicoes] = useState([]);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [mostrarMedicao, setMostrarMedicao] = useState(false);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const [formInd, setFormInd] = useState({ codigo: "", nome: "", descricao: "", unidade: "", meta_total: "", linha_de_base: "0", frequencia: "Trimestral" });
  const [formMed, setFormMed] = useState({ valor: "", data_medicao: "", periodo: "", fonte: "", observacoes: "" });
  const [formAtiv, setFormAtiv] = useState({ titulo: "", descricao: "", local: "", data_inicio: "", data_fim: "", num_participantes: "", num_beneficiarios: "", status: "Planeado" });
  const [formBen, setFormBen] = useState({ nome: "", sexo: "", idade: "", distrito: "", provincia: "", tipo: "Directo" });

  const carregar = (pid = projetoSel) => {
    api.get("/api/me/dashboard").then((r) => setDashboard(r.data));
    if (pid) {
      api.get(`/api/me/indicadores?projeto_id=${pid}`).then((r) => setIndicadores(r.data));
      api.get(`/api/me/atividades?projeto_id=${pid}`).then((r) => setAtividades(r.data));
      api.get(`/api/me/beneficiarios?projeto_id=${pid}`).then((r) => setBeneficiarios(r.data));
      api.get(`/api/me/beneficiarios/stats/${pid}`).then((r) => setBenStats(r.data));
    }
  };

  useEffect(() => {
    api.get("/api/projetos/").then((r) => setProjetos(r.data));
    api.get("/api/me/dashboard").then((r) => setDashboard(r.data));
  }, []);

  useEffect(() => { if (projetoSel) carregar(projetoSel); }, [projetoSel]);
  useEffect(() => { if (indSel) api.get(`/api/me/indicadores/${indSel}/medicoes`).then((r) => setMedicoes(r.data)); }, [indSel]);

  const criarIndicador = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      await api.post("/api/me/indicadores", { ...formInd, projeto_id: parseInt(projetoSel), meta_total: parseFloat(formInd.meta_total), linha_de_base: parseFloat(formInd.linha_de_base) || 0 });
      setMostrarForm(false); carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  const registarMedicao = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      await api.post("/api/me/medicoes", { ...formMed, indicador_id: parseInt(indSel), valor: parseFloat(formMed.valor), data_medicao: new Date(formMed.data_medicao).toISOString() });
      setMostrarMedicao(false);
      api.get(`/api/me/indicadores/${indSel}/medicoes`).then((r) => setMedicoes(r.data));
      carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  const criarAtividade = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      await api.post("/api/me/atividades", {
        ...formAtiv, projeto_id: parseInt(projetoSel),
        num_participantes: parseInt(formAtiv.num_participantes) || 0,
        num_beneficiarios: parseInt(formAtiv.num_beneficiarios) || 0,
        data_inicio: new Date(formAtiv.data_inicio).toISOString(),
        data_fim: formAtiv.data_fim ? new Date(formAtiv.data_fim).toISOString() : null,
      });
      setMostrarForm(false); carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  const criarBeneficiario = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      await api.post("/api/me/beneficiarios", { ...formBen, projeto_id: parseInt(projetoSel), idade: parseInt(formBen.idade) || null });
      setMostrarForm(false);
      setFormBen({ nome: "", sexo: "", idade: "", distrito: "", provincia: "", tipo: "Directo" });
      carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  const burnCor = (p) => p >= 100 ? "bg-green-500" : p >= 60 ? "bg-blue-500" : p >= 30 ? "bg-yellow-500" : "bg-gray-400";

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">M&E — Monitorização e Avaliação</h2>
        <p className="text-gray-500 text-sm">Indicadores • Atividades • Beneficiários</p>
      </div>

      {dashboard && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Indicadores", value: dashboard.total_indicadores, cor: "bg-blue-500" },
            { label: "Atividades", value: dashboard.total_atividades, cor: "bg-purple-500" },
            { label: "Concluídas", value: dashboard.atividades_concluidas, cor: "bg-green-500" },
            { label: "Beneficiários", value: dashboard.total_beneficiarios, cor: "bg-orange-500" },
          ].map((c) => (
            <div key={c.label} className={`${c.cor} text-white rounded-xl p-4`}>
              <p className="text-xs opacity-80">{c.label}</p>
              <p className="text-2xl font-bold mt-1">{c.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-xl shadow p-4 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Selecionar Projeto</label>
        <select value={projetoSel} onChange={(e) => setProjetoSel(e.target.value)}
          className="w-full max-w-md px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
          <option value="">Escolha um projeto...</option>
          {projetos.map((p) => <option key={p.id} value={p.id}>{p.codigo} — {p.nome}</option>)}
        </select>
      </div>

      {projetoSel && (
        <>
          <div className="flex gap-1 mb-6 border-b border-gray-200">
            {TABS.map((t) => (
              <button key={t} onClick={() => { setTab(t); setMostrarForm(false); setIndSel(null); }}
                className={`px-5 py-2 text-sm font-medium transition ${tab === t ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500 hover:text-gray-700"}`}>
                {t}
              </button>
            ))}
          </div>

          {/* INDICADORES */}
          {tab === "Indicadores" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setMostrarForm(!mostrarForm)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">{mostrarForm ? "Cancelar" : "+ Novo Indicador"}</button>
              </div>
              {mostrarForm && (
                <form onSubmit={criarIndicador} className="bg-white rounded-xl shadow p-5 grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Código *</label>
                    <input required value={formInd.codigo} onChange={(e) => setFormInd({ ...formInd, codigo: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Ex: IND-01" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Indicador *</label>
                    <input required value={formInd.nome} onChange={(e) => setFormInd({ ...formInd, nome: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Ex: Número de beneficiários capacitados" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Unidade *</label>
                    <input required value={formInd.unidade} onChange={(e) => setFormInd({ ...formInd, unidade: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Ex: Pessoas, %, Kg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Meta Total *</label>
                    <input type="number" required value={formInd.meta_total} onChange={(e) => setFormInd({ ...formInd, meta_total: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="0" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Frequência</label>
                    <select value={formInd.frequencia} onChange={(e) => setFormInd({ ...formInd, frequencia: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                      {["Mensal", "Trimestral", "Semestral", "Anual"].map((f) => <option key={f}>{f}</option>)}
                    </select>
                  </div>
                  {erro && <div className="col-span-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{erro}</div>}
                  <div className="col-span-3 flex justify-end">
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">{loading ? "A guardar..." : "Guardar"}</button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {indicadores.length === 0 && <div className="bg-white rounded-xl shadow p-8 text-center text-gray-400">Nenhum indicador definido</div>}
                {indicadores.map((ind) => (
                  <div key={ind.id} className="bg-white rounded-xl shadow p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <span className="text-xs font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded mr-2">{ind.codigo}</span>
                        <span className="font-semibold text-gray-800">{ind.nome}</span>
                        <p className="text-xs text-gray-400 mt-1">{ind.frequencia} • Unidade: {ind.unidade}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-blue-700">{ind.progresso}%</p>
                        <p className="text-xs text-gray-400">{ind.realizado} / {ind.meta_total} {ind.unidade}</p>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 mb-3">
                      <div className={`h-3 rounded-full transition-all ${burnCor(ind.progresso)}`}
                        style={{ width: `${Math.min(ind.progresso, 100)}%` }} />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => { setIndSel(ind.id === indSel ? null : ind.id); setMostrarMedicao(false); }}
                        className="text-xs text-blue-600 hover:underline">
                        {indSel === ind.id ? "Fechar" : `Ver medições (${ind.num_medicoes})`}
                      </button>
                      {indSel === ind.id && (
                        <button onClick={() => setMostrarMedicao(!mostrarMedicao)}
                          className="text-xs text-green-600 hover:underline">
                          {mostrarMedicao ? "Cancelar" : "+ Registar Medição"}
                        </button>
                      )}
                    </div>

                    {indSel === ind.id && mostrarMedicao && (
                      <form onSubmit={registarMedicao} className="mt-3 p-3 bg-gray-50 rounded-lg grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Valor *</label>
                          <input type="number" required value={formMed.valor} onChange={(e) => setFormMed({ ...formMed, valor: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Data *</label>
                          <input type="date" required value={formMed.data_medicao} onChange={(e) => setFormMed({ ...formMed, data_medicao: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Período</label>
                          <input value={formMed.periodo} onChange={(e) => setFormMed({ ...formMed, periodo: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Ex: Q1 2026" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Fonte</label>
                          <input value={formMed.fonte} onChange={(e) => setFormMed({ ...formMed, fonte: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Ex: Relatório de campo" />
                        </div>
                        <div className="col-span-2 flex items-end justify-end">
                          <button type="submit" disabled={loading} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm">{loading ? "..." : "Guardar Medição"}</button>
                        </div>
                      </form>
                    )}

                    {indSel === ind.id && medicoes.length > 0 && (
                      <div className="mt-3 border-t pt-3">
                        <table className="w-full text-xs">
                          <thead><tr className="text-gray-400 uppercase"><th className="text-left py-1">Data</th><th className="text-left py-1">Período</th><th className="text-right py-1">Valor</th><th className="text-left py-1">Fonte</th></tr></thead>
                          <tbody className="divide-y divide-gray-100">
                            {medicoes.map((m) => (
                              <tr key={m.id}>
                                <td className="py-1">{new Date(m.data_medicao).toLocaleDateString("pt-MZ")}</td>
                                <td className="py-1 text-gray-500">{m.periodo || "—"}</td>
                                <td className="py-1 text-right font-semibold text-blue-700">{m.valor} {ind.unidade}</td>
                                <td className="py-1 text-gray-400">{m.fonte || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ATIVIDADES */}
          {tab === "Atividades" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setMostrarForm(!mostrarForm)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">{mostrarForm ? "Cancelar" : "+ Nova Atividade"}</button>
              </div>
              {mostrarForm && (
                <form onSubmit={criarAtividade} className="bg-white rounded-xl shadow p-5 grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
                    <input required value={formAtiv.titulo} onChange={(e) => setFormAtiv({ ...formAtiv, titulo: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Ex: Formação em técnicas agrícolas" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Local</label>
                    <input value={formAtiv.local} onChange={(e) => setFormAtiv({ ...formAtiv, local: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                    <select value={formAtiv.status} onChange={(e) => setFormAtiv({ ...formAtiv, status: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                      {["Planeado", "Em Curso", "Concluído", "Cancelado"].map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Data Início *</label>
                    <input type="date" required value={formAtiv.data_inicio} onChange={(e) => setFormAtiv({ ...formAtiv, data_inicio: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Data Fim</label>
                    <input type="date" value={formAtiv.data_fim} onChange={(e) => setFormAtiv({ ...formAtiv, data_fim: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nº Participantes</label>
                    <input type="number" value={formAtiv.num_participantes} onChange={(e) => setFormAtiv({ ...formAtiv, num_participantes: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nº Beneficiários</label>
                    <input type="number" value={formAtiv.num_beneficiarios} onChange={(e) => setFormAtiv({ ...formAtiv, num_beneficiarios: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                  </div>
                  {erro && <div className="col-span-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{erro}</div>}
                  <div className="col-span-2 flex justify-end">
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">{loading ? "A guardar..." : "Guardar"}</button>
                  </div>
                </form>
              )}
              <div className="bg-white rounded-xl shadow">
                {atividades.length === 0 ? <div className="p-8 text-center text-gray-400">Nenhuma atividade registada</div> : (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-4 py-3 text-left">Título</th>
                        <th className="px-4 py-3 text-left">Local</th>
                        <th className="px-4 py-3 text-left">Período</th>
                        <th className="px-4 py-3 text-right">Partic.</th>
                        <th className="px-4 py-3 text-right">Benefic.</th>
                        <th className="px-4 py-3 text-center">Status</th>
                        <th className="px-4 py-3 text-center">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {atividades.map((a) => (
                        <tr key={a.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium">{a.titulo}</td>
                          <td className="px-4 py-3 text-gray-500">{a.local || "—"}</td>
                          <td className="px-4 py-3 text-xs text-gray-400">{new Date(a.data_inicio).toLocaleDateString("pt-MZ")}{a.data_fim && ` → ${new Date(a.data_fim).toLocaleDateString("pt-MZ")}`}</td>
                          <td className="px-4 py-3 text-right">{a.num_participantes}</td>
                          <td className="px-4 py-3 text-right">{a.num_beneficiarios}</td>
                          <td className="px-4 py-3 text-center"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusCor[a.status] || ""}`}>{a.status}</span></td>
                          <td className="px-4 py-3 text-center">
                            {a.status !== "Concluído" && (
                              <button onClick={() => api.put(`/api/me/atividades/${a.id}/status?status=Concluído`).then(() => carregar())}
                                className="text-xs text-green-600 hover:underline">Concluir</button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* BENEFICIÁRIOS */}
          {tab === "Beneficiários" && (
            <div className="space-y-4">
              {benStats && (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {[
                    { label: "Total", value: benStats.total, cor: "bg-blue-500" },
                    { label: "Masculino", value: benStats.masculinos, cor: "bg-blue-400" },
                    { label: "Feminino", value: benStats.femininos, cor: "bg-pink-500" },
                    { label: "Directos", value: benStats.directos, cor: "bg-green-500" },
                    { label: "Indirectos", value: benStats.indirectos, cor: "bg-orange-500" },
                  ].map((c) => (
                    <div key={c.label} className={`${c.cor} text-white rounded-xl p-4`}>
                      <p className="text-xs opacity-80">{c.label}</p>
                      <p className="text-2xl font-bold">{c.value}</p>
                    </div>
                  ))}
                </div>
              )}
              {benStats && benStats.por_provincia.length > 0 && (
                <div className="bg-white rounded-xl shadow p-5">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Por Província</h3>
                  <div className="space-y-2">
                    {benStats.por_provincia.map((p) => {
                      const pct = benStats.total > 0 ? (p.total / benStats.total * 100) : 0;
                      return (
                        <div key={p.provincia} className="flex items-center gap-3 text-sm">
                          <span className="w-24 text-gray-600 text-right">{p.provincia}</span>
                          <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden">
                            <div className="bg-blue-500 h-5 rounded-full flex items-center pl-2 text-white text-xs font-medium"
                              style={{ width: `${Math.max(pct, 5)}%` }}>{p.total}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="flex justify-end">
                <button onClick={() => setMostrarForm(!mostrarForm)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">{mostrarForm ? "Cancelar" : "+ Registar Beneficiário"}</button>
              </div>
              {mostrarForm && (
                <form onSubmit={criarBeneficiario} className="bg-white rounded-xl shadow p-5 grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                    <input required value={formBen.nome} onChange={(e) => setFormBen({ ...formBen, nome: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sexo</label>
                    <select value={formBen.sexo} onChange={(e) => setFormBen({ ...formBen, sexo: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                      <option value="">—</option><option value="M">Masculino</option><option value="F">Feminino</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Idade</label>
                    <input type="number" value={formBen.idade} onChange={(e) => setFormBen({ ...formBen, idade: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Distrito</label>
                    <input value={formBen.distrito} onChange={(e) => setFormBen({ ...formBen, distrito: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Província</label>
                    <input value={formBen.provincia} onChange={(e) => setFormBen({ ...formBen, provincia: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                    <select value={formBen.tipo} onChange={(e) => setFormBen({ ...formBen, tipo: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                      <option>Directo</option><option>Indirecto</option>
                    </select>
                  </div>
                  {erro && <div className="col-span-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{erro}</div>}
                  <div className="col-span-3 flex justify-end">
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">{loading ? "A guardar..." : "Registar"}</button>
                  </div>
                </form>
              )}
              <div className="bg-white rounded-xl shadow">
                {beneficiarios.length === 0 ? <div className="p-8 text-center text-gray-400">Nenhum beneficiário registado</div> : (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-4 py-3 text-left">Nome</th>
                        <th className="px-4 py-3 text-center">Sexo</th>
                        <th className="px-4 py-3 text-center">Idade</th>
                        <th className="px-4 py-3 text-left">Distrito</th>
                        <th className="px-4 py-3 text-left">Província</th>
                        <th className="px-4 py-3 text-center">Tipo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {beneficiarios.map((b) => (
                        <tr key={b.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium">{b.nome}</td>
                          <td className="px-4 py-3 text-center">{b.sexo || "—"}</td>
                          <td className="px-4 py-3 text-center">{b.idade || "—"}</td>
                          <td className="px-4 py-3 text-gray-500">{b.distrito || "—"}</td>
                          <td className="px-4 py-3 text-gray-500">{b.provincia || "—"}</td>
                          <td className="px-4 py-3 text-center"><span className={`px-2 py-0.5 rounded-full text-xs ${b.tipo === "Directo" ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"}`}>{b.tipo}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

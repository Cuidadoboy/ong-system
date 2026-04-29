import { useEffect, useState } from "react";
import api from "../api";

const TABS = ["Travel Requests", "Incidentes"];
const riscoCor = { Baixo:"bg-green-100 text-green-700", Médio:"bg-yellow-100 text-yellow-700", Alto:"bg-orange-100 text-orange-700", Crítico:"bg-red-100 text-red-700" };
const statusCor = { Pendente:"bg-yellow-100 text-yellow-700", Aprovado:"bg-green-100 text-green-700", Rejeitado:"bg-red-100 text-red-700", Aberto:"bg-red-100 text-red-700", Fechado:"bg-gray-100 text-gray-600" };
const severidadeCor = { Baixa:"bg-green-100 text-green-700", Média:"bg-yellow-100 text-yellow-700", Alta:"bg-orange-100 text-orange-700", Crítica:"bg-red-100 text-red-700" };

export default function Seguranca() {
  const [tab, setTab] = useState("Travel Requests");
  const [dashboard, setDashboard] = useState(null);
  const [travels, setTravels] = useState([]);
  const [incidentes, setIncidentes] = useState([]);
  const [projetos, setProjetos] = useState([]);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const podeAprovar = ["Security Officer", "Country Director"].includes(user.role);

  const [formTravel, setFormTravel] = useState({ destino:"", origem:"", data_partida:"", data_retorno:"", finalidade:"", meios_transporte:"", projeto_id:"", nivel_risco:"Baixo", observacoes:"" });
  const [formInc, setFormInc] = useState({ titulo:"", descricao:"", local:"", data_incidente:"", tipo:"Roubo", severidade:"Baixa", pessoas_afetadas:0, staff_envolvido:"", acoes_tomadas:"" });

  const carregar = () => {
    api.get("/api/seguranca/dashboard").then((r) => setDashboard(r.data));
    api.get("/api/seguranca/travel-requests").then((r) => setTravels(r.data));
    api.get("/api/seguranca/incidentes").then((r) => setIncidentes(r.data));
    api.get("/api/projetos/").then((r) => setProjetos(r.data));
  };
  useEffect(() => { carregar(); }, []);

  const criarTravel = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      await api.post("/api/seguranca/travel-requests", { ...formTravel, projeto_id: formTravel.projeto_id ? parseInt(formTravel.projeto_id) : null, data_partida: new Date(formTravel.data_partida).toISOString(), data_retorno: new Date(formTravel.data_retorno).toISOString() });
      setMostrarForm(false); carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  const criarIncidente = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      await api.post("/api/seguranca/incidentes", { ...formInc, pessoas_afetadas: parseInt(formInc.pessoas_afetadas)||0, data_incidente: new Date(formInc.data_incidente).toISOString() });
      setMostrarForm(false); carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Segurança Operacional</h2>
        <p className="text-gray-500 text-sm">Travel Requests • Gestão de Incidentes</p>
      </div>

      {dashboard && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label:"Travels Pendentes", value:dashboard.travels_pendentes, cor:"bg-yellow-500" },
            { label:"Incidentes Abertos", value:dashboard.incidentes_abertos, cor:"bg-orange-500" },
            { label:"Incidentes Críticos", value:dashboard.incidentes_criticos, cor:"bg-red-600" },
          ].map((c) => (
            <div key={c.label} className={`${c.cor} text-white rounded-xl p-5`}>
              <p className="text-sm opacity-80">{c.label}</p>
              <p className="text-3xl font-bold mt-1">{c.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-1 mb-6 border-b border-gray-200">
        {TABS.map((t) => (
          <button key={t} onClick={() => { setTab(t); setMostrarForm(false); }}
            className={`px-5 py-2 text-sm font-medium transition ${tab===t?"border-b-2 border-blue-600 text-blue-600":"text-gray-500 hover:text-gray-700"}`}>
            {t}
          </button>
        ))}
      </div>

      {/* TRAVEL REQUESTS */}
      {tab === "Travel Requests" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setMostrarForm(!mostrarForm)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">{mostrarForm?"Cancelar":"+ Nova Travel Request"}</button>
          </div>

          {mostrarForm && (
            <form onSubmit={criarTravel} className="bg-white rounded-xl shadow p-5 grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Origem *</label>
                <input required value={formTravel.origem} onChange={(e) => setFormTravel({...formTravel,origem:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Ex: Maputo" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Destino *</label>
                <input required value={formTravel.destino} onChange={(e) => setFormTravel({...formTravel,destino:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Ex: Pemba, Cabo Delgado" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data de Partida *</label>
                <input type="date" required value={formTravel.data_partida} onChange={(e) => setFormTravel({...formTravel,data_partida:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data de Retorno *</label>
                <input type="date" required value={formTravel.data_retorno} onChange={(e) => setFormTravel({...formTravel,data_retorno:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Meios de Transporte</label>
                <input value={formTravel.meios_transporte} onChange={(e) => setFormTravel({...formTravel,meios_transporte:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Carro, Avião, etc." />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nível de Risco</label>
                <select value={formTravel.nivel_risco} onChange={(e) => setFormTravel({...formTravel,nivel_risco:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  {["Baixo","Médio","Alto","Crítico"].map((r) => <option key={r}>{r}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Finalidade *</label>
                <textarea required rows={2} value={formTravel.finalidade} onChange={(e) => setFormTravel({...formTravel,finalidade:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Descreva o objetivo da viagem" />
              </div>
              {erro && <div className="col-span-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{erro}</div>}
              <div className="col-span-2 flex justify-end">
                <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">{loading?"A guardar...":"Submeter"}</button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-xl shadow">
            {travels.length === 0 ? <div className="p-8 text-center text-gray-400">Nenhuma travel request</div> : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Número</th>
                    <th className="px-4 py-3 text-left">Solicitante</th>
                    <th className="px-4 py-3 text-left">Destino</th>
                    <th className="px-4 py-3 text-left">Datas</th>
                    <th className="px-4 py-3 text-center">Risco</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    {podeAprovar && <th className="px-4 py-3 text-center">Ação</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {travels.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-blue-700">{t.numero}</td>
                      <td className="px-4 py-3 font-medium">{t.solicitante?.nome}</td>
                      <td className="px-4 py-3">{t.origem} → <strong>{t.destino}</strong></td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{new Date(t.data_partida).toLocaleDateString("pt-MZ")} — {new Date(t.data_retorno).toLocaleDateString("pt-MZ")}</td>
                      <td className="px-4 py-3 text-center"><span className={`px-2 py-1 rounded-full text-xs font-medium ${riscoCor[t.nivel_risco]||""}`}>{t.nivel_risco}</span></td>
                      <td className="px-4 py-3 text-center"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusCor[t.status]||""}`}>{t.status}</span></td>
                      {podeAprovar && (
                        <td className="px-4 py-3 text-center space-x-1">
                          {t.status === "Pendente" && (
                            <>
                              <button onClick={() => api.put(`/api/seguranca/travel-requests/${t.id}/aprovar?aprovado=true`).then(carregar)} className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">✓</button>
                              <button onClick={() => api.put(`/api/seguranca/travel-requests/${t.id}/aprovar?aprovado=false`).then(carregar)} className="text-xs bg-red-600 text-white px-2 py-0.5 rounded">✗</button>
                            </>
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
      )}

      {/* INCIDENTES */}
      {tab === "Incidentes" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setMostrarForm(!mostrarForm)} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm">{mostrarForm?"Cancelar":"⚠ Reportar Incidente"}</button>
          </div>

          {mostrarForm && (
            <form onSubmit={criarIncidente} className="bg-white rounded-xl shadow p-5 grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
                <input required value={formInc.titulo} onChange={(e) => setFormInc({...formInc,titulo:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Ex: Roubo de veículo em campo" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Local *</label>
                <input required value={formInc.local} onChange={(e) => setFormInc({...formInc,local:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Ex: Mocímboa da Praia" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data do Incidente *</label>
                <input type="date" required value={formInc.data_incidente} onChange={(e) => setFormInc({...formInc,data_incidente:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                <select value={formInc.tipo} onChange={(e) => setFormInc({...formInc,tipo:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  {["Roubo","Acidente","Ameaça","Ataque","Doença","Natural","Outro"].map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Severidade</label>
                <select value={formInc.severidade} onChange={(e) => setFormInc({...formInc,severidade:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  {["Baixa","Média","Alta","Crítica"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pessoas Afectadas</label>
                <input type="number" value={formInc.pessoas_afetadas} onChange={(e) => setFormInc({...formInc,pessoas_afetadas:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição *</label>
                <textarea required rows={3} value={formInc.descricao} onChange={(e) => setFormInc({...formInc,descricao:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Descreva o incidente em detalhe..." />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Acções Tomadas</label>
                <textarea rows={2} value={formInc.acoes_tomadas} onChange={(e) => setFormInc({...formInc,acoes_tomadas:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Que acções foram tomadas imediatamente?" />
              </div>
              {erro && <div className="col-span-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{erro}</div>}
              <div className="col-span-2 flex justify-end">
                <button type="submit" disabled={loading} className="px-5 py-2 bg-red-600 text-white rounded-lg text-sm disabled:opacity-50">{loading?"A guardar...":"Reportar Incidente"}</button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-xl shadow">
            {incidentes.length === 0 ? <div className="p-8 text-center text-gray-400">Nenhum incidente reportado</div> : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Número</th>
                    <th className="px-4 py-3 text-left">Título</th>
                    <th className="px-4 py-3 text-left">Local</th>
                    <th className="px-4 py-3 text-left">Data</th>
                    <th className="px-4 py-3 text-center">Severidade</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    {podeAprovar && <th className="px-4 py-3 text-center">Ação</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {incidentes.map((inc) => (
                    <tr key={inc.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-red-700">{inc.numero}</td>
                      <td className="px-4 py-3 font-medium">
                        <div>{inc.titulo}</div>
                        <div className="text-xs text-gray-400">{inc.tipo} • {inc.pessoas_afetadas} afectados</div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{inc.local}</td>
                      <td className="px-4 py-3 text-gray-500">{new Date(inc.data_incidente).toLocaleDateString("pt-MZ")}</td>
                      <td className="px-4 py-3 text-center"><span className={`px-2 py-1 rounded-full text-xs font-medium ${severidadeCor[inc.severidade]||""}`}>{inc.severidade}</span></td>
                      <td className="px-4 py-3 text-center"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusCor[inc.status]||""}`}>{inc.status}</span></td>
                      {podeAprovar && (
                        <td className="px-4 py-3 text-center">
                          {inc.status === "Aberto" && (
                            <button onClick={() => api.put(`/api/seguranca/incidentes/${inc.id}/fechar`).then(carregar)} className="text-xs bg-gray-600 text-white px-3 py-1 rounded hover:bg-gray-700">Fechar</button>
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
      )}
    </div>
  );
}

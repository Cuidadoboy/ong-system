import { useEffect, useState } from "react";
import api from "../api";

const TABS = ["Funcionários", "Timesheets", "Férias"];
const meses = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const statusCor = { Rascunho:"bg-gray-100 text-gray-600", Submetido:"bg-yellow-100 text-yellow-700", Aprovado:"bg-green-100 text-green-700", Pendente:"bg-yellow-100 text-yellow-700", Rejeitado:"bg-red-100 text-red-700" };

export default function RH() {
  const [tab, setTab] = useState("Funcionários");
  const [dashboard, setDashboard] = useState(null);
  const [funcionarios, setFuncionarios] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [ferias, setFerias] = useState([]);
  const [projetos, setProjetos] = useState([]);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const podeGerir = ["Finance Manager", "Country Director"].includes(user.role);
  const ano = new Date().getFullYear();

  const [formFunc, setFormFunc] = useState({ nome:"", cargo:"", departamento:"", data_admissao:"", tipo_contrato:"Efectivo", salario_base:"", moeda:"MZN", nuit:"", telefone:"", email:"" });
  const [formTS, setFormTS] = useState({ funcionario_id:"", projeto_id:"", mes: new Date().getMonth()+1, ano, dias_trabalhados:"", horas_normais:"", horas_extra:"", percentagem_projeto:100 });
  const [formFerias, setFormFerias] = useState({ funcionario_id:"", data_inicio:"", data_fim:"", tipo:"Férias Anuais", motivo:"" });

  const carregar = () => {
    api.get("/api/rh/dashboard").then((r) => setDashboard(r.data));
    api.get("/api/rh/funcionarios").then((r) => setFuncionarios(r.data));
    api.get("/api/rh/timesheets").then((r) => setTimesheets(r.data));
    api.get("/api/rh/ferias").then((r) => setFerias(r.data));
    api.get("/api/projetos/").then((r) => setProjetos(r.data));
  };
  useEffect(() => { carregar(); }, []);

  const criarFunc = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      await api.post("/api/rh/funcionarios", { ...formFunc, salario_base: parseFloat(formFunc.salario_base), data_admissao: new Date(formFunc.data_admissao).toISOString() });
      setMostrarForm(false); carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  const criarTS = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      await api.post("/api/rh/timesheets", { ...formTS, funcionario_id:parseInt(formTS.funcionario_id), projeto_id: formTS.projeto_id ? parseInt(formTS.projeto_id) : null, dias_trabalhados:parseFloat(formTS.dias_trabalhados), horas_normais:parseFloat(formTS.horas_normais)||0, horas_extra:parseFloat(formTS.horas_extra)||0 });
      setMostrarForm(false); carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  const criarFerias = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      await api.post("/api/rh/ferias", { ...formFerias, funcionario_id:parseInt(formFerias.funcionario_id), data_inicio:new Date(formFerias.data_inicio).toISOString(), data_fim:new Date(formFerias.data_fim).toISOString() });
      setMostrarForm(false); carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Recursos Humanos</h2>
        <p className="text-gray-500 text-sm">Funcionários • Timesheets • Gestão de Férias</p>
      </div>

      {dashboard && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label:"Total Staff", value:dashboard.total_staff, cor:"bg-blue-500" },
            { label:"Férias Pendentes", value:dashboard.ferias_pendentes, cor:"bg-yellow-500" },
            { label:"Timesheets p/ Aprovar", value:dashboard.timesheets_pendentes, cor:"bg-orange-500" },
            { label:"Massa Salarial/mês", value:dashboard.massa_salarial_mensal.toLocaleString("pt-MZ")+" MZN", cor:"bg-green-500" },
          ].map((c) => (
            <div key={c.label} className={`${c.cor} text-white rounded-xl p-4`}>
              <p className="text-xs opacity-80">{c.label}</p>
              <p className="text-xl font-bold mt-1">{c.value}</p>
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

      {/* FUNCIONÁRIOS */}
      {tab === "Funcionários" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            {podeGerir && <button onClick={() => setMostrarForm(!mostrarForm)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">{mostrarForm?"Cancelar":"+ Novo Funcionário"}</button>}
          </div>
          {mostrarForm && (
            <form onSubmit={criarFunc} className="bg-white rounded-xl shadow p-5 grid grid-cols-2 gap-4">
              {[["Nome Completo *","nome","required"],["Cargo *","cargo","required"],["Departamento","departamento",""],["NUIT","nuit",""],["Telefone","telefone",""],["Email","email",""]].map(([lbl,field,req]) => (
                <div key={field}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{lbl}</label>
                  <input required={!!req} value={formFunc[field]} onChange={(e) => setFormFunc({...formFunc,[field]:e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Salário Base *</label>
                <input type="number" required value={formFunc.salario_base} onChange={(e) => setFormFunc({...formFunc,salario_base:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="0.00" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo Contrato</label>
                <select value={formFunc.tipo_contrato} onChange={(e) => setFormFunc({...formFunc,tipo_contrato:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  {["Efectivo","Termo Certo","Prestação de Serviços","Consultor"].map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data de Admissão *</label>
                <input type="date" required value={formFunc.data_admissao} onChange={(e) => setFormFunc({...formFunc,data_admissao:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              {erro && <div className="col-span-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{erro}</div>}
              <div className="col-span-2 flex justify-end">
                <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">{loading?"A guardar...":"Guardar"}</button>
              </div>
            </form>
          )}
          <div className="bg-white rounded-xl shadow">
            {funcionarios.length === 0 ? <div className="p-8 text-center text-gray-400">Nenhum funcionário registado</div> : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Nº</th>
                    <th className="px-4 py-3 text-left">Nome</th>
                    <th className="px-4 py-3 text-left">Cargo</th>
                    <th className="px-4 py-3 text-left">Contrato</th>
                    <th className="px-4 py-3 text-right">Salário</th>
                    <th className="px-4 py-3 text-left">Admissão</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {funcionarios.map((f) => (
                    <tr key={f.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-blue-700">{f.numero_funcionario}</td>
                      <td className="px-4 py-3 font-medium">{f.nome}</td>
                      <td className="px-4 py-3 text-gray-600">{f.cargo}</td>
                      <td className="px-4 py-3"><span className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded">{f.tipo_contrato}</span></td>
                      <td className="px-4 py-3 text-right font-semibold">{f.salario_base.toLocaleString("pt-MZ")} <span className="text-xs text-gray-400">{f.moeda}</span></td>
                      <td className="px-4 py-3 text-gray-500">{new Date(f.data_admissao).toLocaleDateString("pt-MZ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TIMESHEETS */}
      {tab === "Timesheets" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setMostrarForm(!mostrarForm)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">{mostrarForm?"Cancelar":"+ Novo Timesheet"}</button>
          </div>
          {mostrarForm && (
            <form onSubmit={criarTS} className="bg-white rounded-xl shadow p-5 grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Funcionário *</label>
                <select required value={formTS.funcionario_id} onChange={(e) => setFormTS({...formTS,funcionario_id:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  <option value="">Selecionar</option>
                  {funcionarios.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mês *</label>
                <select value={formTS.mes} onChange={(e) => setFormTS({...formTS,mes:parseInt(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  {meses.map((m,i) => <option key={i+1} value={i+1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Projeto</label>
                <select value={formTS.projeto_id} onChange={(e) => setFormTS({...formTS,projeto_id:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  <option value="">Sem projeto</option>
                  {projetos.map((p) => <option key={p.id} value={p.id}>{p.codigo}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dias Trabalhados *</label>
                <input type="number" required value={formTS.dias_trabalhados} onChange={(e) => setFormTS({...formTS,dias_trabalhados:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Ex: 22" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Horas Normais</label>
                <input type="number" value={formTS.horas_normais} onChange={(e) => setFormTS({...formTS,horas_normais:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Ex: 176" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Horas Extra</label>
                <input type="number" value={formTS.horas_extra} onChange={(e) => setFormTS({...formTS,horas_extra:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="0" />
              </div>
              {erro && <div className="col-span-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{erro}</div>}
              <div className="col-span-3 flex justify-end">
                <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">{loading?"A guardar...":"Guardar"}</button>
              </div>
            </form>
          )}
          <div className="bg-white rounded-xl shadow">
            {timesheets.length === 0 ? <div className="p-8 text-center text-gray-400">Nenhum timesheet registado</div> : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Funcionário</th>
                    <th className="px-4 py-3 text-left">Período</th>
                    <th className="px-4 py-3 text-left">Projeto</th>
                    <th className="px-4 py-3 text-right">Dias</th>
                    <th className="px-4 py-3 text-right">H. Extra</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-center">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {timesheets.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{t.funcionario?.nome}</td>
                      <td className="px-4 py-3 text-gray-600">{meses[t.mes-1]} {t.ano}</td>
                      <td className="px-4 py-3 text-gray-500">{t.projeto?.codigo || "—"}</td>
                      <td className="px-4 py-3 text-right">{t.dias_trabalhados}</td>
                      <td className="px-4 py-3 text-right">{t.horas_extra || 0}</td>
                      <td className="px-4 py-3 text-center"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusCor[t.status]||""}`}>{t.status}</span></td>
                      <td className="px-4 py-3 text-center space-x-1">
                        {t.status === "Rascunho" && <button onClick={() => api.put(`/api/rh/timesheets/${t.id}/submeter`).then(carregar)} className="text-xs text-blue-600 hover:underline">Submeter</button>}
                        {t.status === "Submetido" && podeGerir && <button onClick={() => api.put(`/api/rh/timesheets/${t.id}/aprovar`).then(carregar)} className="text-xs bg-green-600 text-white px-2 py-0.5 rounded hover:bg-green-700">Aprovar</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* FÉRIAS */}
      {tab === "Férias" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setMostrarForm(!mostrarForm)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">{mostrarForm?"Cancelar":"+ Solicitar Férias"}</button>
          </div>
          {mostrarForm && (
            <form onSubmit={criarFerias} className="bg-white rounded-xl shadow p-5 grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Funcionário *</label>
                <select required value={formFerias.funcionario_id} onChange={(e) => setFormFerias({...formFerias,funcionario_id:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  <option value="">Selecionar</option>
                  {funcionarios.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                <select value={formFerias.tipo} onChange={(e) => setFormFerias({...formFerias,tipo:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  {["Férias Anuais","Licença Médica","Licença de Maternidade","Folga Compensatória"].map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data Início *</label>
                <input type="date" required value={formFerias.data_inicio} onChange={(e) => setFormFerias({...formFerias,data_inicio:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data Fim *</label>
                <input type="date" required value={formFerias.data_fim} onChange={(e) => setFormFerias({...formFerias,data_fim:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Motivo</label>
                <input value={formFerias.motivo} onChange={(e) => setFormFerias({...formFerias,motivo:e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              {erro && <div className="col-span-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{erro}</div>}
              <div className="col-span-2 flex justify-end">
                <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">{loading?"A guardar...":"Solicitar"}</button>
              </div>
            </form>
          )}
          <div className="bg-white rounded-xl shadow">
            {ferias.length === 0 ? <div className="p-8 text-center text-gray-400">Nenhuma solicitação de férias</div> : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Funcionário</th>
                    <th className="px-4 py-3 text-left">Tipo</th>
                    <th className="px-4 py-3 text-left">Período</th>
                    <th className="px-4 py-3 text-center">Dias</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    {podeGerir && <th className="px-4 py-3 text-center">Ação</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {ferias.map((f) => (
                    <tr key={f.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{f.funcionario?.nome}</td>
                      <td className="px-4 py-3 text-gray-600">{f.tipo}</td>
                      <td className="px-4 py-3 text-gray-500">{new Date(f.data_inicio).toLocaleDateString("pt-MZ")} → {new Date(f.data_fim).toLocaleDateString("pt-MZ")}</td>
                      <td className="px-4 py-3 text-center font-semibold">{f.dias_solicitados}</td>
                      <td className="px-4 py-3 text-center"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusCor[f.status]||""}`}>{f.status}</span></td>
                      {podeGerir && (
                        <td className="px-4 py-3 text-center space-x-1">
                          {f.status === "Pendente" && (
                            <>
                              <button onClick={() => api.put(`/api/rh/ferias/${f.id}/aprovar?aprovado=true`).then(carregar)} className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">✓</button>
                              <button onClick={() => api.put(`/api/rh/ferias/${f.id}/aprovar?aprovado=false`).then(carregar)} className="text-xs bg-red-600 text-white px-2 py-0.5 rounded">✗</button>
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
    </div>
  );
}

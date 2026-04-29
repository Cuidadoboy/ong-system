import { useEffect, useState } from "react";
import api from "../api";

const TABS = ["Banco", "Petty Cash", "Adiantamentos"];

export default function Tesouraria() {
  const [tab, setTab] = useState("Banco");
  const [resumo, setResumo] = useState(null);
  const [contas, setContas] = useState([]);
  const [caixas, setCaixas] = useState([]);
  const [adiantamentos, setAdiantamentos] = useState([]);
  const [contaSel, setContaSel] = useState(null);
  const [caixaSel, setCaixaSel] = useState(null);
  const [movimentos, setMovimentos] = useState([]);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const podeGerir = ["Finance Manager", "Country Director"].includes(user.role);

  const [formConta, setFormConta] = useState({ nome: "", banco: "", numero_conta: "", moeda: "MZN", tipo: "Conta Corrente", saldo_inicial: "" });
  const [formMov, setFormMov] = useState({ tipo: "Saída", valor: "", data_movimento: "", descricao: "", referencia: "", beneficiario: "" });
  const [formAdv, setFormAdv] = useState({ staff_id: "", finalidade: "", valor: "", moeda: "MZN", data_adiantamento: "", data_limite_liquidacao: "", observacoes: "" });
  const [users, setUsers] = useState([]);

  const carregar = () => {
    api.get("/api/tesouraria/resumo").then((r) => setResumo(r.data));
    api.get("/api/tesouraria/contas").then((r) => setContas(r.data));
    api.get("/api/tesouraria/petty-cash").then((r) => setCaixas(r.data));
    api.get("/api/tesouraria/adiantamentos").then((r) => setAdiantamentos(r.data));
  };
  useEffect(() => {
    carregar();
    api.get("/api/auth/users").catch(() => {});
  }, []);

  useEffect(() => {
    if (contaSel) api.get(`/api/tesouraria/contas/${contaSel}/movimentos`).then((r) => setMovimentos(r.data));
  }, [contaSel]);
  useEffect(() => {
    if (caixaSel) api.get(`/api/tesouraria/petty-cash/${caixaSel}/movimentos`).then((r) => setMovimentos(r.data));
  }, [caixaSel]);

  const criarConta = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      await api.post("/api/tesouraria/contas", { ...formConta, saldo_inicial: parseFloat(formConta.saldo_inicial) || 0 });
      setMostrarForm(false); carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  const registarMov = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      const endpoint = tab === "Banco" ? "/api/tesouraria/movimentos" : "/api/tesouraria/petty-cash/movimentos";
      const idField = tab === "Banco" ? "conta_id" : "caixa_id";
      const selId = tab === "Banco" ? contaSel : caixaSel;
      await api.post(endpoint, {
        ...formMov,
        [idField]: parseInt(selId),
        valor: parseFloat(formMov.valor),
        data_movimento: new Date(formMov.data_movimento).toISOString(),
      });
      setMostrarForm(false);
      setFormMov({ tipo: "Saída", valor: "", data_movimento: "", descricao: "", referencia: "", beneficiario: "" });
      if (tab === "Banco") api.get(`/api/tesouraria/contas/${selId}/movimentos`).then((r) => setMovimentos(r.data));
      else api.get(`/api/tesouraria/petty-cash/${selId}/movimentos`).then((r) => setMovimentos(r.data));
      carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  const criarAdv = async (e) => {
    e.preventDefault(); setErro(""); setLoading(true);
    try {
      await api.post("/api/tesouraria/adiantamentos", {
        ...formAdv,
        staff_id: parseInt(formAdv.staff_id),
        valor: parseFloat(formAdv.valor),
        data_adiantamento: new Date(formAdv.data_adiantamento).toISOString(),
        data_limite_liquidacao: formAdv.data_limite_liquidacao ? new Date(formAdv.data_limite_liquidacao).toISOString() : null,
      });
      setMostrarForm(false); carregar();
    } catch (err) { setErro(err.response?.data?.detail || "Erro"); } finally { setLoading(false); }
  };

  const statusCor = { Pendente: "bg-yellow-100 text-yellow-700", Aprovado: "bg-green-100 text-green-700", Liquidado: "bg-blue-100 text-blue-700", Parcial: "bg-orange-100 text-orange-700" };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Tesouraria</h2>
        <p className="text-gray-500 text-sm">Banco • Petty Cash • Adiantamentos</p>
      </div>

      {resumo && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: "Saldo Total Banco", value: resumo.total_banco, cor: "bg-blue-500" },
            { label: "Contas Activas", value: resumo.num_contas, cor: "bg-green-500" },
            { label: "Adiantamentos p/ Liquidar", value: resumo.adiantamentos_por_liquidar, cor: "bg-orange-500" },
          ].map((c) => (
            <div key={c.label} className={`${c.cor} text-white rounded-xl p-5`}>
              <p className="text-sm opacity-80">{c.label}</p>
              <p className="text-2xl font-bold mt-1">{typeof c.value === "number" && c.value > 100 ? c.value.toLocaleString("pt-MZ") + " MZN" : c.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200">
        {TABS.map((t) => (
          <button key={t} onClick={() => { setTab(t); setMostrarForm(false); setContaSel(null); setCaixaSel(null); setMovimentos([]); }}
            className={`px-5 py-2 text-sm font-medium transition ${tab === t ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500 hover:text-gray-700"}`}>
            {t}
          </button>
        ))}
      </div>

      {/* BANCO */}
      {tab === "Banco" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            {podeGerir && (
              <button onClick={() => { setMostrarForm(!mostrarForm); setContaSel(null); }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm">
                {mostrarForm && !contaSel ? "Cancelar" : "+ Nova Conta"}
              </button>
            )}
          </div>

          {mostrarForm && !contaSel && (
            <form onSubmit={criarConta} className="bg-white rounded-xl shadow p-5 grid grid-cols-3 gap-3">
              {[["Nome da Conta", "nome", "Ex: Conta Operacional"], ["Banco", "banco", "Ex: BCI, BIM"], ["Nº Conta", "numero_conta", "IBAN ou nº"]].map(([lbl, field, ph]) => (
                <div key={field}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{lbl}</label>
                  <input required value={formConta[field]} onChange={(e) => setFormConta({ ...formConta, [field]: e.target.value })}
                    placeholder={ph} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Moeda</label>
                <select value={formConta.moeda} onChange={(e) => setFormConta({ ...formConta, moeda: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  {["MZN", "USD", "EUR"].map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Saldo Inicial</label>
                <input type="number" value={formConta.saldo_inicial} onChange={(e) => setFormConta({ ...formConta, saldo_inicial: e.target.value })}
                  placeholder="0.00" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              {erro && <div className="col-span-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{erro}</div>}
              <div className="col-span-3 flex justify-end">
                <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">{loading ? "A guardar..." : "Guardar"}</button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {contas.map((c) => (
              <div key={c.id} onClick={() => { setContaSel(c.id === contaSel ? null : c.id); setMostrarForm(false); }}
                className={`bg-white rounded-xl shadow p-5 cursor-pointer border-2 transition ${contaSel === c.id ? "border-blue-500" : "border-transparent hover:border-gray-300"}`}>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-gray-800">{c.nome}</p>
                    <p className="text-sm text-gray-500">{c.banco} • {c.numero_conta}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-blue-700">{c.saldo_atual.toLocaleString("pt-MZ")}</p>
                    <p className="text-xs text-gray-400">{c.moeda}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {contaSel && (
            <div className="bg-white rounded-xl shadow p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-700">Movimentos</h3>
                <button onClick={() => setMostrarForm(!mostrarForm)}
                  className="text-blue-600 text-sm hover:underline">
                  {mostrarForm ? "Cancelar" : "+ Registar Movimento"}
                </button>
              </div>

              {mostrarForm && (
                <form onSubmit={registarMov} className="grid grid-cols-3 gap-3 mb-5 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Tipo</label>
                    <select value={formMov.tipo} onChange={(e) => setFormMov({ ...formMov, tipo: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                      <option>Entrada</option><option>Saída</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Valor *</label>
                    <input type="number" required value={formMov.valor} onChange={(e) => setFormMov({ ...formMov, valor: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="0.00" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Data *</label>
                    <input type="date" required value={formMov.data_movimento} onChange={(e) => setFormMov({ ...formMov, data_movimento: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Descrição *</label>
                    <input required value={formMov.descricao} onChange={(e) => setFormMov({ ...formMov, descricao: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Descrição do movimento" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Referência</label>
                    <input value={formMov.referencia} onChange={(e) => setFormMov({ ...formMov, referencia: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Nº cheque / transferência" />
                  </div>
                  {erro && <div className="col-span-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{erro}</div>}
                  <div className="col-span-3 flex justify-end">
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">{loading ? "A guardar..." : "Guardar"}</button>
                  </div>
                </form>
              )}

              {movimentos.length === 0 ? <p className="text-gray-400 text-sm">Sem movimentos.</p> : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-3 py-2 text-left">Data</th>
                      <th className="px-3 py-2 text-left">Descrição</th>
                      <th className="px-3 py-2 text-left">Ref.</th>
                      <th className="px-3 py-2 text-right">Entrada</th>
                      <th className="px-3 py-2 text-right">Saída</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {movimentos.map((m) => (
                      <tr key={m.id}>
                        <td className="px-3 py-2 text-gray-500">{new Date(m.data_movimento).toLocaleDateString("pt-MZ")}</td>
                        <td className="px-3 py-2">{m.descricao}</td>
                        <td className="px-3 py-2 text-gray-400 text-xs">{m.referencia || "—"}</td>
                        <td className="px-3 py-2 text-right text-green-600 font-medium">{m.tipo === "Entrada" ? m.valor.toLocaleString("pt-MZ") : "—"}</td>
                        <td className="px-3 py-2 text-right text-red-500 font-medium">{m.tipo === "Saída" ? m.valor.toLocaleString("pt-MZ") : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      )}

      {/* PETTY CASH */}
      {tab === "Petty Cash" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {caixas.map((c) => (
              <div key={c.id} onClick={() => setCaixaSel(c.id === caixaSel ? null : c.id)}
                className={`bg-white rounded-xl shadow p-5 cursor-pointer border-2 transition ${caixaSel === c.id ? "border-blue-500" : "border-transparent hover:border-gray-300"}`}>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-semibold text-gray-800">{c.nome}</p>
                    <p className="text-xs text-gray-400">Responsável: {c.responsavel?.nome}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-green-600">{c.saldo_atual.toLocaleString("pt-MZ")}</p>
                    <p className="text-xs text-gray-400">{c.moeda}</p>
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${Math.min((c.saldo_atual / c.limite_maximo) * 100, 100)}%` }} />
                </div>
                <p className="text-xs text-gray-400 mt-1">Limite: {c.limite_maximo.toLocaleString("pt-MZ")}</p>
              </div>
            ))}
            {caixas.length === 0 && <p className="text-gray-400 text-sm col-span-2">Nenhuma caixa criada.</p>}
          </div>

          {caixaSel && (
            <div className="bg-white rounded-xl shadow p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-700">Movimentos Petty Cash</h3>
                <button onClick={() => setMostrarForm(!mostrarForm)} className="text-blue-600 text-sm hover:underline">
                  {mostrarForm ? "Cancelar" : "+ Registar"}
                </button>
              </div>
              {mostrarForm && (
                <form onSubmit={registarMov} className="grid grid-cols-3 gap-3 mb-5 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Tipo</label>
                    <select value={formMov.tipo} onChange={(e) => setFormMov({ ...formMov, tipo: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-300">
                      <option>Entrada</option><option>Saída</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Valor *</label>
                    <input type="number" required value={formMov.valor} onChange={(e) => setFormMov({ ...formMov, valor: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="0.00" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Data *</label>
                    <input type="date" required value={formMov.data_movimento} onChange={(e) => setFormMov({ ...formMov, data_movimento: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div className="col-span-3">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Descrição *</label>
                    <input required value={formMov.descricao} onChange={(e) => setFormMov({ ...formMov, descricao: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Ex: Compra de material de escritório" />
                  </div>
                  <div className="col-span-3 flex justify-end">
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm">{loading ? "A guardar..." : "Guardar"}</button>
                  </div>
                </form>
              )}
              {movimentos.length === 0 ? <p className="text-gray-400 text-sm">Sem movimentos.</p> : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-3 py-2 text-left">Data</th>
                      <th className="px-3 py-2 text-left">Descrição</th>
                      <th className="px-3 py-2 text-right">Entrada</th>
                      <th className="px-3 py-2 text-right">Saída</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {movimentos.map((m) => (
                      <tr key={m.id}>
                        <td className="px-3 py-2 text-gray-500">{new Date(m.data_movimento).toLocaleDateString("pt-MZ")}</td>
                        <td className="px-3 py-2">{m.descricao}</td>
                        <td className="px-3 py-2 text-right text-green-600">{m.tipo === "Entrada" ? m.valor.toLocaleString("pt-MZ") : "—"}</td>
                        <td className="px-3 py-2 text-right text-red-500">{m.tipo === "Saída" ? m.valor.toLocaleString("pt-MZ") : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      )}

      {/* ADIANTAMENTOS */}
      {tab === "Adiantamentos" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setMostrarForm(!mostrarForm)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm">
              {mostrarForm ? "Cancelar" : "+ Novo Adiantamento"}
            </button>
          </div>

          {mostrarForm && (
            <form onSubmit={criarAdv} className="bg-white rounded-xl shadow p-5 grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Staff ID (nº do utilizador)</label>
                <input type="number" required value={formAdv.staff_id} onChange={(e) => setFormAdv({ ...formAdv, staff_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="ID do utilizador" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Valor *</label>
                <input type="number" required value={formAdv.valor} onChange={(e) => setFormAdv({ ...formAdv, valor: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="0.00" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Finalidade *</label>
                <input required value={formAdv.finalidade} onChange={(e) => setFormAdv({ ...formAdv, finalidade: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" placeholder="Ex: Viagem a Pemba para actividade de campo" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data do Adiantamento *</label>
                <input type="date" required value={formAdv.data_adiantamento} onChange={(e) => setFormAdv({ ...formAdv, data_adiantamento: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data Limite de Liquidação</label>
                <input type="date" value={formAdv.data_limite_liquidacao} onChange={(e) => setFormAdv({ ...formAdv, data_limite_liquidacao: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              {erro && <div className="col-span-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{erro}</div>}
              <div className="col-span-2 flex justify-end">
                <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">{loading ? "A guardar..." : "Guardar"}</button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-xl shadow">
            {adiantamentos.length === 0 ? <div className="p-8 text-center text-gray-400">Nenhum adiantamento registado</div> : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Número</th>
                    <th className="px-4 py-3 text-left">Finalidade</th>
                    <th className="px-4 py-3 text-left">Data</th>
                    <th className="px-4 py-3 text-right">Valor</th>
                    <th className="px-4 py-3 text-right">Liquidado</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    {podeGerir && <th className="px-4 py-3 text-center">Ação</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {adiantamentos.map((a) => (
                    <tr key={a.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-blue-700 text-xs">{a.numero}</td>
                      <td className="px-4 py-3">{a.finalidade}</td>
                      <td className="px-4 py-3 text-gray-500">{new Date(a.data_adiantamento).toLocaleDateString("pt-MZ")}</td>
                      <td className="px-4 py-3 text-right font-semibold">{a.valor.toLocaleString("pt-MZ")}</td>
                      <td className="px-4 py-3 text-right text-green-600">{(a.valor_liquidado || 0).toLocaleString("pt-MZ")}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusCor[a.status] || "bg-gray-100 text-gray-600"}`}>{a.status}</span>
                      </td>
                      {podeGerir && (
                        <td className="px-4 py-3 text-center">
                          {a.status === "Pendente" && (
                            <button onClick={() => api.put(`/api/tesouraria/adiantamentos/${a.id}/aprovar`).then(carregar)}
                              className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700">Aprovar</button>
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

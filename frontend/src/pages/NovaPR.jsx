import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

const unidades = ["Un", "Kg", "Lt", "M", "M²", "Cx", "Resma", "Par", "Set", "Mês"];
const prioridades = ["Baixa", "Normal", "Alta", "Urgente"];
const moedas = ["MZN", "USD", "EUR"];

export default function NovaPR() {
  const navigate = useNavigate();
  const [projetos, setProjetos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");

  const [form, setForm] = useState({
    titulo: "",
    descricao: "",
    projeto_id: "",
    budget_line: "",
    valor_estimado: "",
    moeda: "MZN",
    prioridade: "Normal",
    data_necessidade: "",
    justificativa: "",
  });

  const [itens, setItens] = useState([
    { descricao: "", quantidade: 1, unidade: "Un", valor_unitario_estimado: "", especificacoes: "" },
  ]);

  useEffect(() => {
    api.get("/api/projetos/").then((r) => setProjetos(r.data));
  }, []);

  const adicionarItem = () => {
    setItens([...itens, { descricao: "", quantidade: 1, unidade: "Un", valor_unitario_estimado: "", especificacoes: "" }]);
  };

  const removerItem = (idx) => {
    if (itens.length === 1) return;
    setItens(itens.filter((_, i) => i !== idx));
  };

  const updateItem = (idx, field, value) => {
    const novos = [...itens];
    novos[idx][field] = value;
    setItens(novos);
  };

  const totalEstimado = itens.reduce((acc, item) => {
    const subtotal = (parseFloat(item.quantidade) || 0) * (parseFloat(item.valor_unitario_estimado) || 0);
    return acc + subtotal;
  }, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      const payload = {
        ...form,
        projeto_id: parseInt(form.projeto_id),
        valor_estimado: totalEstimado || parseFloat(form.valor_estimado) || null,
        data_necessidade: form.data_necessidade || null,
        itens: itens.map((i) => ({
          ...i,
          quantidade: parseFloat(i.quantidade),
          valor_unitario_estimado: parseFloat(i.valor_unitario_estimado) || null,
        })),
      };
      await api.post("/api/purchase-requests/", payload);
      navigate("/purchase-requests");
    } catch (err) {
      setErro(err.response?.data?.detail || "Erro ao criar PR");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Nova Purchase Request</h2>
        <p className="text-gray-500 text-sm">Preencha os dados da requisição de compra</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Informações gerais */}
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-700 mb-4 pb-2 border-b">Informações Gerais</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
              <input
                required
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Ex: Compra de equipamentos informáticos"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Projeto *</label>
              <select
                required
                value={form.projeto_id}
                onChange={(e) => setForm({ ...form, projeto_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              >
                <option value="">Selecione o projeto</option>
                {projetos.map((p) => (
                  <option key={p.id} value={p.id}>{p.codigo} - {p.nome}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Budget Line</label>
              <input
                value={form.budget_line}
                onChange={(e) => setForm({ ...form, budget_line: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Ex: 4.1.2 - Equipamentos"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prioridade</label>
              <select
                value={form.prioridade}
                onChange={(e) => setForm({ ...form, prioridade: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              >
                {prioridades.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data de Necessidade</label>
              <input
                type="date"
                value={form.data_necessidade}
                onChange={(e) => setForm({ ...form, data_necessidade: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Moeda</label>
              <select
                value={form.moeda}
                onChange={(e) => setForm({ ...form, moeda: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              >
                {moedas.map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Justificativa</label>
              <textarea
                value={form.justificativa}
                onChange={(e) => setForm({ ...form, justificativa: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Justifique a necessidade desta compra..."
              />
            </div>
          </div>
        </div>

        {/* Itens */}
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between mb-4 pb-2 border-b">
            <h3 className="font-semibold text-gray-700">Itens da Requisição</h3>
            <button
              type="button"
              onClick={adicionarItem}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              + Adicionar Item
            </button>
          </div>

          <div className="space-y-4">
            {itens.map((item, idx) => (
              <div key={idx} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-gray-500">ITEM {idx + 1}</span>
                  {itens.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removerItem(idx)}
                      className="text-red-400 hover:text-red-600 text-xs"
                    >
                      Remover
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Descrição *</label>
                    <input
                      required
                      value={item.descricao}
                      onChange={(e) => updateItem(idx, "descricao", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                      placeholder="Descrição do item"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Quantidade *</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={item.quantidade}
                      onChange={(e) => updateItem(idx, "quantidade", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Unidade</label>
                    <select
                      value={item.unidade}
                      onChange={(e) => updateItem(idx, "unidade", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                    >
                      {unidades.map((u) => <option key={u}>{u}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Valor Unit. Est.</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.valor_unitario_estimado}
                      onChange={(e) => updateItem(idx, "valor_unitario_estimado", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                      placeholder="0.00"
                    />
                  </div>
                  <div className="col-span-2 flex items-end">
                    <div className="text-sm text-gray-500">
                      Subtotal: <span className="font-semibold text-gray-800">
                        {((parseFloat(item.quantidade) || 0) * (parseFloat(item.valor_unitario_estimado) || 0)).toLocaleString("pt-MZ")} {form.moeda}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {totalEstimado > 0 && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg text-right">
              <span className="text-sm text-gray-600">Total Estimado: </span>
              <span className="text-lg font-bold text-blue-700">
                {totalEstimado.toLocaleString("pt-MZ")} {form.moeda}
              </span>
            </div>
          )}
        </div>

        {erro && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {erro}
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={() => navigate("/purchase-requests")}
            className="px-6 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
          >
            {loading ? "A submeter..." : "Submeter PR"}
          </button>
        </div>
      </form>
    </div>
  );
}

import { useEffect, useState } from "react";
import api from "../api";

const categorias = ["Geral", "Informática", "Construção", "Alimentação", "Logística", "Consultoria", "Serviços", "Outro"];

export default function Fornecedores() {
  const [fornecedores, setFornecedores] = useState([]);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ nome: "", nuit: "", contacto: "", email: "", telefone: "", endereco: "", categoria: "Geral" });

  const carregar = () => api.get("/api/fornecedores/").then((r) => setFornecedores(r.data));
  useEffect(() => { carregar(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      await api.post("/api/fornecedores/", form);
      setMostrarForm(false);
      setForm({ nome: "", nuit: "", contacto: "", email: "", telefone: "", endereco: "", categoria: "Geral" });
      carregar();
    } catch (err) {
      setErro(err.response?.data?.detail || "Erro ao criar fornecedor");
    } finally {
      setLoading(false);
    }
  };

  const filtrados = fornecedores.filter((f) =>
    f.nome.toLowerCase().includes(busca.toLowerCase()) ||
    (f.nuit && f.nuit.includes(busca)) ||
    (f.categoria && f.categoria.toLowerCase().includes(busca.toLowerCase()))
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Fornecedores</h2>
          <p className="text-gray-500 text-sm">Gestão de fornecedores e parceiros</p>
        </div>
        <button onClick={() => setMostrarForm(!mostrarForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
          {mostrarForm ? "Cancelar" : "+ Novo Fornecedor"}
        </button>
      </div>

      {mostrarForm && (
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h3 className="font-semibold text-gray-700 mb-4">Registar Fornecedor</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            {[
              { label: "Nome *", field: "nome", required: true, placeholder: "Nome da empresa" },
              { label: "NUIT", field: "nuit", placeholder: "123456789" },
              { label: "Pessoa de Contacto", field: "contacto", placeholder: "Nome do responsável" },
              { label: "Email", field: "email", placeholder: "email@empresa.mz" },
              { label: "Telefone", field: "telefone", placeholder: "+258 84 000 0000" },
            ].map(({ label, field, required, placeholder }) => (
              <div key={field}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                <input
                  required={required}
                  value={form[field]}
                  onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  placeholder={placeholder}
                />
              </div>
            ))}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
              <select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                {categorias.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Endereço</label>
              <input value={form.endereco} onChange={(e) => setForm({ ...form, endereco: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Endereço completo" />
            </div>
            {erro && <div className="col-span-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{erro}</div>}
            <div className="col-span-2 flex justify-end">
              <button type="submit" disabled={loading}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {loading ? "A guardar..." : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow">
        <div className="p-4 border-b">
          <input type="text" placeholder="Pesquisar por nome, NUIT ou categoria..."
            value={busca} onChange={(e) => setBusca(e.target.value)}
            className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
        </div>
        {filtrados.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhum fornecedor encontrado</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">Nome</th>
                <th className="px-4 py-3 text-left">NUIT</th>
                <th className="px-4 py-3 text-left">Categoria</th>
                <th className="px-4 py-3 text-left">Contacto</th>
                <th className="px-4 py-3 text-left">Telefone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtrados.map((f) => (
                <tr key={f.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">{f.nome}</td>
                  <td className="px-4 py-3 font-mono text-gray-500">{f.nuit || "—"}</td>
                  <td className="px-4 py-3">
                    <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs">{f.categoria || "—"}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{f.contacto || "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{f.telefone || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

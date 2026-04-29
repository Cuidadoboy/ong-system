import { Link, useLocation, useNavigate } from "react-router-dom";

const menuItems = [
  { path: "/dashboard", label: "Dashboard", icon: "📊" },
  { path: "/dashboard-executivo", label: "Dashboard Exec.", icon: "📈" },
  { section: "PROCUREMENT" },
  { path: "/purchase-requests", label: "Purchase Requests", icon: "📋" },
  { path: "/rfq", label: "RFQ / Cotações", icon: "📨" },
  { path: "/fornecedores", label: "Fornecedores", icon: "🏢" },
  { section: "FINANÇAS" },
  { path: "/orcamento", label: "Orçamento", icon: "💰" },
  { path: "/despesas", label: "Despesas", icon: "🧾" },
  { path: "/tesouraria", label: "Tesouraria", icon: "🏦" },
  { section: "OPERAÇÕES" },
  { path: "/rh", label: "Recursos Humanos", icon: "👥" },
  { path: "/seguranca", label: "Segurança Ops.", icon: "🛡️" },
  { path: "/me", label: "M&E", icon: "📌" },
  { section: "GESTÃO" },
  { path: "/projetos", label: "Projetos", icon: "📁" },
  { path: "/relatorios", label: "Relatórios", icon: "📥" },
];

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <aside className="w-60 bg-blue-900 text-white flex flex-col flex-shrink-0">
        <div className="p-5 border-b border-blue-800">
          <h1 className="text-lg font-bold">ONG System</h1>
          <p className="text-blue-400 text-xs mt-0.5">Gestão Financeira & Ops</p>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {menuItems.map((item, i) =>
            item.section ? (
              <p key={i} className="text-blue-500 text-xs font-semibold px-3 pt-4 pb-1 uppercase tracking-wider">
                {item.section}
              </p>
            ) : (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition ${
                  location.pathname.startsWith(item.path)
                    ? "bg-blue-600 text-white"
                    : "text-blue-200 hover:bg-blue-800"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="p-4 border-t border-blue-800">
          <div className="text-sm text-white font-medium">{user.nome}</div>
          <div className="text-xs text-blue-400 mb-2">{user.role}</div>
          <button onClick={logout} className="text-xs text-blue-400 hover:text-white transition">
            Terminar sessão →
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="p-6 max-w-7xl">{children}</div>
      </main>
    </div>
  );
}

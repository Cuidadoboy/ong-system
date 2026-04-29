import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import DashboardExecutivo from "./pages/DashboardExecutivo";
import PurchaseRequests from "./pages/PurchaseRequests";
import NovaPR from "./pages/NovaPR";
import DetalhesPR from "./pages/DetalhesPR";
import Projetos from "./pages/Projetos";
import Fornecedores from "./pages/Fornecedores";
import RFQ from "./pages/RFQ";
import Cotacoes from "./pages/Cotacoes";
import Orcamento from "./pages/Orcamento";
import Despesas from "./pages/Despesas";
import Tesouraria from "./pages/Tesouraria";
import RH from "./pages/RH";
import Seguranca from "./pages/Seguranca";
import ME from "./pages/ME";
import Relatorios from "./pages/Relatorios";
import Layout from "./components/Layout";

function PrivateRoute({ children }) {
  return localStorage.getItem("token") ? children : <Navigate to="/login" />;
}

function P({ children }) {
  return <PrivateRoute><Layout>{children}</Layout></PrivateRoute>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<P><Dashboard /></P>} />
        <Route path="/dashboard-executivo" element={<P><DashboardExecutivo /></P>} />
        <Route path="/purchase-requests" element={<P><PurchaseRequests /></P>} />
        <Route path="/purchase-requests/novo" element={<P><NovaPR /></P>} />
        <Route path="/purchase-requests/:id" element={<P><DetalhesPR /></P>} />
        <Route path="/projetos" element={<P><Projetos /></P>} />
        <Route path="/fornecedores" element={<P><Fornecedores /></P>} />
        <Route path="/rfq" element={<P><RFQ /></P>} />
        <Route path="/rfq/:rfqId/cotacoes" element={<P><Cotacoes /></P>} />
        <Route path="/orcamento" element={<P><Orcamento /></P>} />
        <Route path="/despesas" element={<P><Despesas /></P>} />
        <Route path="/tesouraria" element={<P><Tesouraria /></P>} />
        <Route path="/rh" element={<P><RH /></P>} />
        <Route path="/seguranca" element={<P><Seguranca /></P>} />
        <Route path="/me" element={<P><ME /></P>} />
        <Route path="/relatorios" element={<P><Relatorios /></P>} />
      </Routes>
    </BrowserRouter>
  );
}

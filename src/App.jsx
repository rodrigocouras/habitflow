import "./styles/menu.css";
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  NavLink,
  Routes,
  Route,
} from "react-router-dom";

import Home from "./pages/Home";
import Habits from "./pages/Habits";
import ProgressPage from "./pages/ProgressPage";
import HistoryPage from "./pages/HistoryPage";
import Settings from "./pages/Settings";
import Dashboard from "./pages/Dashboard";
import ObjectivesPage from "./pages/ObjectivesPage";

import HabitForm from "./components/HabitForm";

function AppContent() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [popupAberto, setPopupAberto] = useState(false);
  const [habitoAEditar, setHabitoAEditar] = useState(null);

  const [tema, setTema] = useState(() => {
    return localStorage.getItem("habitflow-tema") || "claro";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = tema;
    localStorage.setItem("habitflow-tema", tema);
  }, [tema]);

  const dataAtual = new Date().toLocaleDateString("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const menu = [
  {
    id: "habitos",
    path: "/",
    icon: "✓",
    label: "Os meus hábitos",
  },
  {
    id: "dashboard",
    path: "/dashboard",
    icon: "▦",
    label: "Dashboard",
  },
  {
  id: "objetivos",
  path: "/objetivos",
  icon: "◎",
  label: "Objetivos e desafios",
},
  {
    id: "historico",
    path: "/historico",
    icon: "▦",
    label: "Calendário e histórico",
  },
];
function atualizarHabitos() {
  setRefreshKey((valor) => valor + 1);
}

function guardarHabito() {
  setRefreshKey((valor) => valor + 1);
  fecharPopup();
}

  function abrirPopupNovo() {
    setHabitoAEditar(null);
    setPopupAberto(true);
  }

  function abrirPopupEditar(habito) {
    setHabitoAEditar(habito);
    setPopupAberto(true);
  }

  function fecharPopup() {
    setPopupAberto(false);
    setHabitoAEditar(null);
  }

  function alternarTema() {
    setTema((atual) =>
      atual === "escuro" ? "claro" : "escuro"
    );
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
       <NavLink className="app-brand" to="/">
  <span className="app-brand-icon">✓</span>
  <span>HabitFlow</span>
</NavLink>

        <div className="sidebar-label">MENU PRINCIPAL</div>

        <nav className="sidebar-nav" aria-label="Menu principal">
          {menu.map((item) => (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <span className="sidebar-link-icon">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-icon">✦</div>
          <p>Pequenos passos.</p>
          <span>Grandes mudanças.</span>
        </div>

        <div className="sidebar-settings">
          <NavLink
            to="/definicoes"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <span className="sidebar-link-icon">⚙</span>
            <span>Definições</span>
          </NavLink>
        </div>
      </aside>

      <main className="app-main">
        <header className="dashboard-header" id="inicio">
          <div className="dashboard-welcome">
            <span className="dashboard-eyebrow">
              O TEU ESPAÇO PESSOAL
            </span>

            <h1>Vamos evoluir?</h1>

            <p>
              Constrói bons hábitos, um dia de cada vez.
            </p>

            <span className="dashboard-date">
              {dataAtual}
            </span>
          </div>

          <div className="dashboard-header-actions">
            <button
              type="button"
              className="btn-tema"
              onClick={alternarTema}
              aria-label={
                tema === "escuro"
                  ? "Ativar modo claro"
                  : "Ativar modo escuro"
              }
              title={
                tema === "escuro"
                  ? "Modo claro"
                  : "Modo escuro"
              }
            >
              {tema === "escuro" ? "☀️" : "🌙"}
            </button>

            <button
              type="button"
              className="btn-adicionar-habito"
              onClick={abrirPopupNovo}
            >
              <span aria-hidden="true">+</span>
              Adicionar hábito
            </button>
          </div>
        </header>

        
<Routes>
  <Route
    path="/"
    element={
      <Habits
        refreshKey={refreshKey}
        onHabitCompleted={atualizarHabitos}
        onEditHabit={abrirPopupEditar}
        onAddHabit={abrirPopupNovo}
      />
    }
  />
  <Route
  path="/objetivos"
  element={<ObjectivesPage />}
/>

  <Route
    path="/dashboard"
    element={<Dashboard refreshKey={refreshKey} />}
  />

  <Route
    path="/habitos"
    element={
      <Habits
        refreshKey={refreshKey}
        onHabitCompleted={atualizarHabitos}
        onEditHabit={abrirPopupEditar}
        onAddHabit={abrirPopupNovo}
      />
    }
  />

  <Route
    path="/progresso"
    element={<ProgressPage refreshKey={refreshKey} />}
  />

  <Route
    path="/historico"
    element={<HistoryPage refreshKey={refreshKey} />}
  />

  <Route
    path="/definicoes"
    element={
      <Settings
        tema={tema}
        alternarTema={alternarTema}
      />
    }
  />
</Routes>

      </main>

      {popupAberto && (
        <div
          className="popup-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              fecharPopup();
            }
          }}
        >
          <div
            className="popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="habit-popup-title"
          >
            <div className="popup-header">
              <h2 id="habit-popup-title">
                {habitoAEditar
                  ? "Editar hábito"
                  : "Novo hábito"}
              </h2>

              <button
                type="button"
                className="popup-fechar"
                onClick={fecharPopup}
                aria-label="Fechar popup"
              >
                ×
              </button>
            </div>

            <HabitForm
              key={habitoAEditar?.id ?? "novo"}
              habitToEdit={habitoAEditar}
              onHabitCreated={atualizarHabitos}
              onCancel={fecharPopup}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
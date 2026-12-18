import "./styles/menu.css";
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  NavLink,
  Routes,
  Route,
} from "react-router-dom";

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
  const [paginaDeslocada, setPaginaDeslocada] = useState(false);

  const [tema, setTema] = useState(() => {
    return localStorage.getItem("habitflow-tema") || "claro";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = tema;
    localStorage.setItem("habitflow-tema", tema);
  }, [tema]);

  useEffect(() => {
    function atualizarDeslocamento() {
      setPaginaDeslocada(window.scrollY > 12);
    }

    atualizarDeslocamento();
    window.addEventListener("scroll", atualizarDeslocamento, { passive: true });
    return () => window.removeEventListener("scroll", atualizarDeslocamento);
  }, []);

  const menu = [
    { id: "habitos", path: "/", icon: "✓", label: "Hábitos" },
    { id: "dashboard", path: "/dashboard", icon: "▦", label: "Dashboard" },
    { id: "objetivos", path: "/objetivos", icon: "◎", label: "Objetivos" },
    { id: "historico", path: "/historico", icon: "▤", label: "Histórico" },
    { id: "progresso", path: "/progresso", icon: "◔", label: "Progresso" },
    { id: "definicoes", path: "/definicoes", icon: "⚙", label: "Definições" },
  ];

  function atualizarHabitos() {
    setRefreshKey((valor) => valor + 1);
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
      <header className={`app-topbar ${paginaDeslocada ? "is-scrolled" : ""}`}>
        <div className="app-topbar-inner">
          <NavLink className="app-brand" to="/" aria-label="HabitFlow — início">
            <span className="app-brand-icon" aria-hidden="true">✓</span>
            <span>HabitFlow</span>
          </NavLink>

          <nav className="app-nav" aria-label="Menu principal">
            {menu.map((item) => (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `app-nav-link ${isActive ? "active" : ""}`
                }
              >
                <span className="app-nav-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="app-topbar-actions">
            <button
              type="button"
              className="btn-tema"
              onClick={alternarTema}
              aria-label={tema === "escuro" ? "Ativar modo claro" : "Ativar modo escuro"}
              title={tema === "escuro" ? "Modo claro" : "Modo escuro"}
            >
              {tema === "escuro" ? "☀️" : "🌙"}
            </button>
            <button
              type="button"
              className="btn-adicionar-habito"
              onClick={abrirPopupNovo}
            >
              <span aria-hidden="true">+</span>
              <span>Novo hábito</span>
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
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

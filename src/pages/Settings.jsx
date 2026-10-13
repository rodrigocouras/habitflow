import "../styles/Settings.css";
function Settings({ tema, alternarTema }) {
  const modoEscuro = tema === "escuro";

  return (
    <section className="app-section settings-page">
      <div className="app-section-heading settings-heading">
        <div>
          <span className="section-eyebrow">
            PERSONALIZAÇÃO
          </span>

          <h2>Definições</h2>

          <p>
            Personaliza o HabitFlow à tua maneira.
          </p>
        </div>

        <div className="settings-heading-icon" aria-hidden="true">
          ⚙
        </div>
      </div>

      <div className="settings-intro">
        <div className="settings-intro-icon" aria-hidden="true">
          ✦
        </div>

        <div>
          <h3>O teu espaço, as tuas escolhas.</h3>
          <p>
            Ajusta a apresentação da aplicação para tornar
            a tua experiência mais confortável.
          </p>
        </div>
      </div>

      <div className="settings-group">
        <div className="settings-group-heading">
          <h3>Aparência</h3>
          <span>PERSONALIZAÇÃO VISUAL</span>
        </div>

        <div className="settings-card">
          <div className="settings-card-icon" aria-hidden="true">
            {modoEscuro ? "☾" : "☀"}
          </div>

          <div className="settings-card-content">
            <h4>Modo de apresentação</h4>

            <p>
              {modoEscuro
                ? "Estás a utilizar o tema escuro."
                : "Estás a utilizar o tema claro."}
            </p>

            <div className="settings-theme-status">
              <span
                className={`settings-status-dot ${
                  modoEscuro ? "dark" : "light"
                }`}
              />

              Tema {modoEscuro ? "escuro" : "claro"} ativo
            </div>
          </div>

          <button
            type="button"
            className="settings-theme-button"
            onClick={alternarTema}
            aria-label={
              modoEscuro
                ? "Ativar tema claro"
                : "Ativar tema escuro"
            }
          >
            <span aria-hidden="true">
              {modoEscuro ? "☀️" : "🌙"}
            </span>

            {modoEscuro ? "Modo claro" : "Modo escuro"}
          </button>
        </div>
      </div>

      <div className="settings-note">
        <span className="settings-note-icon" aria-hidden="true">
          ✓
        </span>

        <div>
          <h4>As tuas preferências</h4>
          <p>
            A tua escolha de tema fica guardada neste
            navegador e será utilizada quando voltares
            a abrir o HabitFlow.
          </p>
        </div>
      </div>

      <div className="settings-version">
        <span>HabitFlow</span>
        <span>Pequenos passos. Grandes mudanças.</span>
      </div>
    </section>
  );
}

export default Settings;

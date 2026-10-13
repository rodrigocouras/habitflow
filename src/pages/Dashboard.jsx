
import Stats from "../components/Stats";
import "../styles/dashboard-redesign.css";

function Dashboard({ refreshKey }) {
  const hoje = new Date();

  const dataFormatada = new Intl.DateTimeFormat("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(hoje);

  return (
    <main className="dashboard-page">
      <header className="dashboard-hero">
        <div className="dashboard-hero-content">
          <span className="dashboard-eyebrow">
            O TEU PERCURSO
          </span>

          <h1>
            Cada pequeno passo
            <br />
            <span>conta.</span>
          </h1>

          <p>
            A consistência constrói-se um dia de cada vez.
            Acompanha o teu progresso e descobre o quanto
            já evoluíste.
          </p>

          <div className="dashboard-date">
            <span className="dashboard-date-dot" />
            <span>{dataFormatada}</span>
          </div>
        </div>

        <div className="dashboard-hero-decoration" aria-hidden="true">
          <div className="dashboard-decoration-circle dashboard-circle-one" />
          <div className="dashboard-decoration-circle dashboard-circle-two" />
          <div className="dashboard-decoration-center">
            <span>HF</span>
            <span className="dashboard-decoration-leaf">✳</span>
          </div>
        </div>
      </header>

      <section className="dashboard-content">
        <div className="dashboard-section-intro">
          <div>
            <span className="dashboard-eyebrow">
              VISÃO GERAL
            </span>

            <h2>O teu progresso</h2>

            <p>
              Pequenas conquistas que, juntas, fazem a diferença.
            </p>
          </div>
        </div>

        <Stats refreshKey={refreshKey} />
      </section>
    </main>
  );
}

export default Dashboard;

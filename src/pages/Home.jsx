
import Progress from "../components/Progress";

function Home({ refreshKey }) {
  return (
    <>
      <section className="app-section">
        <div className="app-section-heading">
          <div>
            <span className="section-eyebrow">
              ACOMPANHAMENTO
            </span>

            <h2>O teu progresso</h2>

            <p>
              Acompanha a tua evolução e mantém a consistência.
            </p>
          </div>
        </div>

        <Progress refreshKey={refreshKey} />
      </section>
    </>
  );
}

export default Home;

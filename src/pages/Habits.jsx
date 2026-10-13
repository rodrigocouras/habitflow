
import HabitList from "../components/HabitList";
import "../styles/habits-redesign.css";

function Habits({
  refreshKey,
  onHabitCompleted,
  onEditHabit,
  onAddHabit,
}) {
  const agora = new Date();

  const dataFormatada = new Intl.DateTimeFormat("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(agora);

  return (
    <main className="hf-page">
      <header className="hf-welcome">
        <div className="hf-welcome-copy">
          <p className="hf-eyebrow">
            {dataFormatada.toUpperCase()}
          </p>

          <h1>
            Pequenos hábitos.
            <br />
            <span>Grandes mudanças.</span>
          </h1>

          <p className="hf-intro">
            Não precisas de fazer tudo. Basta continuares a aparecer,
            um dia de cada vez.
          </p>
        </div>

        <div className="hf-welcome-art" aria-hidden="true">
          <div className="hf-art-circle hf-art-circle-one" />
          <div className="hf-art-circle hf-art-circle-two" />
          <span className="hf-art-sun">✳</span>
          <span className="hf-art-caption">GROW AT YOUR OWN PACE</span>
        </div>
      </header>

      <section className="hf-routine-header">
        <div>
          <p className="hf-eyebrow">O TEU DIA, AO TEU RITMO</p>
          <h2>A minha rotina</h2>
          <p className="hf-routine-description">
            Organiza as tuas intenções e transforma-as em ações.
          </p>
        </div>

        {onAddHabit && (
          <button
            type="button"
            className="hf-add-button"
            onClick={onAddHabit}
          >
            <span>＋</span> Novo hábito
          </button>
        )}
      </section>

      <HabitList
        refreshKey={refreshKey}
        onHabitCompleted={onHabitCompleted}
        onEditHabit={onEditHabit}
      />

      <footer className="hf-footer">
        <span>HABITFLOW</span>
        <p>O progresso não precisa de ser perfeito. Só precisa de continuar.</p>
      </footer>
    </main>
  );
}

export default Habits;

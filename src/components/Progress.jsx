
import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

const DIAS_SEMANA = [
  { id: "seg", label: "Seg" },
  { id: "ter", label: "Ter" },
  { id: "qua", label: "Qua" },
  { id: "qui", label: "Qui" },
  { id: "sex", label: "Sex" },
  { id: "sab", label: "Sáb" },
  { id: "dom", label: "Dom" },
];

const TODOS_OS_DIAS = DIAS_SEMANA.map((dia) => dia.id);

function obterDataLocal(data = new Date()) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function obterDiaSemana(data = new Date()) {
  const dias = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];

  return dias[data.getDay()];
}

function obterInicioSemana(data = new Date()) {
  const inicio = new Date(data);
  const diaSemana = data.getDay();
  const diferenca = diaSemana === 0 ? 6 : diaSemana - 1;

  inicio.setDate(data.getDate() - diferenca);

  return obterDataLocal(inicio);
}

function Progress({ refreshKey }) {
  const [habitosDiarios, setHabitosDiarios] = useState([]);
  const [habitosSemanais, setHabitosSemanais] = useState([]);
  const [filtro, setFiltro] = useState("todos");
  const [aCarregar, setACarregar] = useState(true);

  useEffect(() => {
    carregarProgresso();
  }, [refreshKey]);

  async function carregarProgresso() {
    setACarregar(true);

    try {
      const { data: habits, error: habitsError } = await supabase
        .from("habits")
        .select("id, name, icon, frequency, target, days_of_week");

      if (habitsError) {
        console.error("Erro ao carregar hábitos:", habitsError);
        return;
      }

      const hoje = obterDataLocal();
      const inicioSemana = obterInicioSemana();
      const diaAtual = obterDiaSemana();

      const { data: completions, error: completionsError } =
        await supabase
          .from("habit_completions")
          .select("habit_id, date")
          .eq("completed", true)
          .gte("date", inicioSemana)
          .lte("date", hoje);

      if (completionsError) {
        console.error(
          "Erro ao carregar conclusões:",
          completionsError
        );
        return;
      }

      const conclusoes = completions ?? [];

      const progresso = (habits ?? []).map((habit) => {
        const objetivo = habit.target || 1;

        const diasGuardados = habit.days_of_week;

        // Se não existirem dias guardados, considera-se
        // que o hábito está programado para todos os dias.
        const diasProgramados =
          habit.frequency === "diario" &&
          Array.isArray(diasGuardados) &&
          diasGuardados.length > 0
            ? diasGuardados
            : TODOS_OS_DIAS;

        const programadoHoje =
          habit.frequency === "semanal" ||
          diasProgramados.includes(diaAtual);

        const quantidade =
          habit.frequency === "diario"
            ? conclusoes.filter(
                (completion) =>
                  completion.habit_id === habit.id &&
                  completion.date === hoje
              ).length
            : conclusoes.filter(
                (completion) => completion.habit_id === habit.id
              ).length;

        const percentagem = Math.min(
          Math.round((quantidade / objetivo) * 100),
          100
        );

        const diasParaMostrar = DIAS_SEMANA
          .filter((dia) => diasProgramados.includes(dia.id))
          .map((dia) => dia.label);

        return {
          ...habit,
          quantidade,
          objetivo,
          percentagem,
          programadoHoje,
          diasParaMostrar,
          todosOsDias: diasProgramados.length === 7,
        };
      });

      setHabitosDiarios(
        progresso.filter((habit) => habit.frequency === "diario")
      );

      setHabitosSemanais(
        progresso.filter((habit) => habit.frequency === "semanal")
      );
    } catch (erro) {
      console.error("Erro ao carregar o progresso:", erro);
    } finally {
      setACarregar(false);
    }
  }

  function renderCard(habit) {
    const diario = habit.frequency === "diario";
    const naoProgramado = diario && !habit.programadoHoje;

    const objetivoAtingido = habit.quantidade >= habit.objetivo;
    const concluido = !naoProgramado && objetivoAtingido;

    const textoObjetivo = diario ? "hoje" : "esta semana";

    const estado = naoProgramado
      ? "Não programado hoje"
      : concluido
        ? "Concluído"
        : "Em progresso";

    const diasProgramados = habit.todosOsDias
      ? "Todos os dias"
      : habit.diasParaMostrar.join(" · ");

    return (
      <article className="progress-card" key={habit.id}>
        <div className="progress-card-top">
          <span className="progress-habit-icon">
            {habit.icon || "✦"}
          </span>

          <span
            className={`progress-status ${
              concluido
                ? "completed"
                : naoProgramado
                  ? "not-scheduled"
                  : ""
            }`}
          >
            {estado}
          </span>
        </div>

        <h4 className="progress-habit-name">{habit.name}</h4>

        {diario && (
          <p className="progress-schedule">
            <span aria-hidden="true">📅</span>{" "}
            {diasProgramados}
          </p>
        )}

        <div className="progress-card-values">
          <span>
            {habit.quantidade}
            <span className="progress-value-separator">
              {" "}/{" "}
            </span>
            {habit.objetivo}
          </span>

          <strong>{habit.percentagem}%</strong>
        </div>

        <div
          className="progress-bar"
          role="progressbar"
          aria-label={`Progresso de ${habit.name}`}
          aria-valuenow={habit.percentagem}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`progress-bar-fill ${
              diario ? "daily" : "weekly"
            }`}
            style={{ width: `${habit.percentagem}%` }}
          />
        </div>

        <div className="progress-card-footer">
          <span>
            {naoProgramado
              ? "☀ Dia de descanso"
              : diario
                ? "☀ Objetivo hoje"
                : "▦ Objetivo esta semana"}
          </span>

          <span>
            {naoProgramado
              ? "Sem objetivo para hoje"
              : concluido
                ? "Objetivo atingido"
                : `Faltam ${Math.max(
                    habit.objetivo - habit.quantidade,
                    0
                  )}`}
          </span>
        </div>
      </article>
    );
  }

  const totalHabitos = habitosDiarios.length + habitosSemanais.length;

  return (
    <section className="progress-section">
      <div className="progress-page-heading">
        <span className="progress-total-count">
          {totalHabitos} {totalHabitos === 1 ? "hábito" : "hábitos"}
        </span>
      </div>

      <div className="habit-filter-menu">
        <button
          type="button"
          className={`habit-filter-tab ${
            filtro === "todos" ? "active" : ""
          }`}
          onClick={() => setFiltro("todos")}
        >
          Todos <span>{totalHabitos}</span>
        </button>

        <button
          type="button"
          className={`habit-filter-tab ${
            filtro === "diarios" ? "active" : ""
          }`}
          onClick={() => setFiltro("diarios")}
        >
          ☀️ Diários <span>{habitosDiarios.length}</span>
        </button>

        <button
          type="button"
          className={`habit-filter-tab ${
            filtro === "semanais" ? "active" : ""
          }`}
          onClick={() => setFiltro("semanais")}
        >
          ▦ Semanais <span>{habitosSemanais.length}</span>
        </button>
      </div>

      {aCarregar ? (
        <p className="progress-message">
          A carregar progresso...
        </p>
      ) : totalHabitos === 0 ? (
        <div className="progress-empty">
          <span>▦</span>
          <h3>Ainda não tens hábitos</h3>
          <p>
            Cria um hábito para começares a acompanhar o teu progresso.
          </p>
        </div>
      ) : (
        <>
          {(filtro === "todos" || filtro === "diarios") && (
            <section className="progress-category">
              <div className="progress-category-heading">
                <div className="habit-frequency-icon daily">☀</div>

                <div>
                  <h3>Hábitos diários</h3>
                  <p>O teu progresso de hoje.</p>
                </div>

                <span className="habit-frequency-count">
                  {habitosDiarios.length}
                </span>
              </div>

              {habitosDiarios.length > 0 ? (
                <div className="progress-list">
                  {habitosDiarios.map(renderCard)}
                </div>
              ) : (
                <p className="progress-message">
                  Ainda não tens hábitos diários.
                </p>
              )}
            </section>
          )}

          {(filtro === "todos" || filtro === "semanais") && (
            <section className="progress-category">
              <div className="progress-category-heading">
                <div className="habit-frequency-icon weekly">▦</div>

                <div>
                  <h3>Hábitos semanais</h3>
                  <p>O teu progresso ao longo desta semana.</p>
                </div>

                <span className="habit-frequency-count">
                  {habitosSemanais.length}
                </span>
              </div>

              {habitosSemanais.length > 0 ? (
                <div className="progress-list">
                  {habitosSemanais.map(renderCard)}
                </div>
              ) : (
                <p className="progress-message">
                  Ainda não tens hábitos semanais.
                </p>
              )}
            </section>
          )}
        </>
      )}
    </section>
  );
}

export default Progress;

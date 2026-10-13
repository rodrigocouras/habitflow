import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import HabitCard from "./HabitCard";

const MOMENTOS = [
  {
    id: "manha",
    titulo: "Manhã",
    descricao: "Começa o dia com intenção.",
    icon: "☀",
    periodo: "06:00 — 12:00",
  },
  {
    id: "tarde",
    titulo: "Tarde",
    descricao: "Mantém o ritmo ao longo do dia.",
    icon: "◒",
    periodo: "12:00 — 18:00",
  },
  {
    id: "noite",
    titulo: "Noite",
    descricao: "Abranda e prepara o amanhã.",
    icon: "☾",
    periodo: "18:00 — 00:00",
  },
  {
    id: "sem_horario",
    titulo: "Sem horário definido",
    descricao: "Hábitos que ainda podes encaixar na tua rotina.",
    icon: "✳",
    periodo: "À tua escolha",
  },
];

const DIAS_SEMANA = [
  "dom",
  "seg",
  "ter",
  "qua",
  "qui",
  "sex",
  "sab",
];

const TODOS_OS_DIAS = [
  "seg",
  "ter",
  "qua",
  "qui",
  "sex",
  "sab",
  "dom",
];

function obterDataLocal(data = new Date()) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function obterInicioSemana(data = new Date()) {
  const inicio = new Date(data);
  const diaSemana = inicio.getDay();
  const diferenca = diaSemana === 0 ? 6 : diaSemana - 1;

  inicio.setDate(inicio.getDate() - diferenca);

  return obterDataLocal(inicio);
}

function HabitList({
  refreshKey,
  onHabitCompleted,
  onEditHabit,
}) {
  const [habitos, setHabitos] = useState([]);
  const [conclusoes, setConclusoes] = useState([]);
  const [aCarregar, setACarregar] = useState(true);
  const [filtro, setFiltro] = useState("todos");

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      const hoje = obterDataLocal();
      const inicioSemana = obterInicioSemana();

      const [resultadoHabitos, resultadoConclusoes] =
        await Promise.all([
          supabase
            .from("habits")
            .select("*")
            .order("created_at", { ascending: true }),

          supabase
            .from("habit_completions")
            .select("habit_id, date, completed")
            .eq("completed", true)
            .gte("date", inicioSemana)
            .lte("date", hoje),
        ]);

      if (!ativo) return;

      if (resultadoHabitos.error) {
        console.error(
          "Erro ao carregar hábitos:",
          resultadoHabitos.error
        );
      } else {
        setHabitos(resultadoHabitos.data ?? []);
      }

      if (resultadoConclusoes.error) {
        console.error(
          "Erro ao carregar conclusões:",
          resultadoConclusoes.error
        );
      } else {
        setConclusoes(resultadoConclusoes.data ?? []);
      }

      setACarregar(false);
    }

    carregarDados();

    return () => {
      ativo = false;
    };
  }, [refreshKey]);

  async function atualizarLista() {
    const hoje = obterDataLocal();
    const inicioSemana = obterInicioSemana();

    const [resultadoHabitos, resultadoConclusoes] =
      await Promise.all([
        supabase
          .from("habits")
          .select("*")
          .order("created_at", { ascending: true }),

        supabase
          .from("habit_completions")
          .select("habit_id, date, completed")
          .eq("completed", true)
          .gte("date", inicioSemana)
          .lte("date", hoje),
      ]);

    if (resultadoHabitos.error) {
      console.error(
        "Erro ao atualizar hábitos:",
        resultadoHabitos.error
      );
      return;
    }

    setHabitos(resultadoHabitos.data ?? []);

    if (resultadoConclusoes.error) {
      console.error(
        "Erro ao atualizar conclusões:",
        resultadoConclusoes.error
      );
    } else {
      setConclusoes(resultadoConclusoes.data ?? []);
    }

    if (onHabitCompleted) {
      onHabitCompleted();
    }
  }

  const habitosFiltrados = habitos.filter((habit) => {
    if (filtro === "diarios") {
      return habit.frequency === "diario";
    }

    if (filtro === "semanais") {
      return habit.frequency === "semanal";
    }

    return true;
  });

  const contagemDiarios = habitos.filter(
    (habit) => habit.frequency === "diario"
  ).length;

  const contagemSemanais = habitos.filter(
    (habit) => habit.frequency === "semanal"
  ).length;

  const hoje = obterDataLocal();
  const diaAtual = DIAS_SEMANA[new Date().getDay()];

  const habitosDeHoje = habitos.filter((habit) => {
    if (habit.frequency !== "diario") return false;

    const diasGuardados = habit.days_of_week;

    const diasProgramados =
      Array.isArray(diasGuardados) && diasGuardados.length > 0
        ? diasGuardados
        : TODOS_OS_DIAS;

    return diasProgramados.includes(diaAtual);
  });

  function contarConclusoes(habitId, data = null) {
    return conclusoes.filter(
      (conclusao) =>
        String(conclusao.habit_id) === String(habitId) &&
        (!data || conclusao.date === data)
    ).length;
  }

  const habitosConcluidosHoje = habitosDeHoje.filter((habit) => {
    return contarConclusoes(habit.id, hoje) >= (habit.target || 1);
  }).length;

  const habitosPorConcluir = Math.max(
    0,
    habitosDeHoje.length - habitosConcluidosHoje
  );

  const progressoDiario =
    habitosDeHoje.length > 0
      ? Math.round(
          (habitosConcluidosHoje / habitosDeHoje.length) * 100
        )
      : 0;

  const objetivosSemanaisConcluidos = habitos.filter((habit) => {
    if (habit.frequency !== "semanal") return false;

    return contarConclusoes(habit.id) >= (habit.target || 1);
  }).length;

  function renderHabitos(lista) {
    return lista.map((habit) => (
      <HabitCard
        key={habit.id}
        habit={habit}
        onEdit={() => onEditHabit(habit)}
        onCompleted={atualizarLista}
      />
    ));
  }

  if (aCarregar) {
    return (
      <div className="hf-message">
        <span className="hf-loading-dot" />
        A preparar a tua rotina...
      </div>
    );
  }

  if (habitos.length === 0) {
    return (
      <div className="hf-empty-state">
        <span className="hf-empty-symbol">✳</span>
        <p className="hf-eyebrow">O TEU PRÓXIMO CAPÍTULO</p>
        <h3>Começa com um pequeno passo.</h3>
        <p>
          Cria o teu primeiro hábito e transforma uma intenção
          numa rotina.
        </p>
      </div>
    );
  }

  return (
    <div className="hf-routine">
      {/* RESUMO DO DIA */}

      <section
        className="hf-daily-summary"
        aria-labelledby="hf-summary-title"
      >
        <div className="hf-summary-heading">
          <div>
            <p className="hf-eyebrow">UM PASSO DE CADA VEZ</p>
            <h3 id="hf-summary-title">O teu progresso</h3>
            <p className="hf-summary-description">
              Pequenas ações, grandes mudanças.
            </p>
          </div>

          <div
            className="hf-summary-illustration"
            aria-hidden="true"
          >
            ✳
          </div>
        </div>

        <div className="hf-summary-grid">
          <article className="hf-summary-card">
            <div className="hf-summary-card-top">
              <span className="hf-summary-icon is-success">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="m5 12 4 4L19 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>

              <span className="hf-summary-label">
                Concluídos hoje
              </span>
            </div>

            <div className="hf-summary-value">
              {habitosConcluidosHoje}
              <span>/{habitosDeHoje.length}</span>
            </div>

            <p className="hf-summary-note">
              {habitosDeHoje.length === 0
                ? "Sem hábitos diários programados"
                : habitosConcluidosHoje === habitosDeHoje.length
                  ? "Todos os hábitos de hoje concluídos"
                  : "Continua ao teu ritmo"}
            </p>
          </article>

          <article className="hf-summary-card">
            <div className="hf-summary-card-top">
              <span className="hf-summary-icon is-pending">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M12 8v4l3 2"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>

              <span className="hf-summary-label">
                Por concluir
              </span>
            </div>

            <div className="hf-summary-value">
              {habitosPorConcluir}
            </div>

            <p className="hf-summary-note">
              {habitosPorConcluir === 1
                ? "Mais um pequeno passo"
                : "Hábitos diários por realizar"}
            </p>
          </article>

          <article className="hf-summary-card">
            <div className="hf-summary-card-top">
              <span className="hf-summary-icon is-weekly">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="4"
                    y="5"
                    width="16"
                    height="15"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M8 3v4m8-4v4M4 10h16"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </span>

              <span className="hf-summary-label">
                Objetivos semanais
              </span>
            </div>

            <div className="hf-summary-value">
              {objetivosSemanaisConcluidos}
              <span>/{contagemSemanais}</span>
            </div>

            <p className="hf-summary-note">
              Objetivos cumpridos esta semana
            </p>
          </article>
        </div>

        <div className="hf-summary-progress">
          <div className="hf-summary-progress-heading">
            <span>Progresso diário</span>
            <strong>{progressoDiario}%</strong>
          </div>

          <div
            className="hf-summary-progress-track"
            role="progressbar"
            aria-label="Progresso diário dos hábitos programados"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressoDiario}
          >
            <div
              className="hf-summary-progress-fill"
              style={{ width: `${progressoDiario}%` }}
            />
          </div>

          <p>
            {habitosDeHoje.length === 0
              ? "Hoje é uma boa oportunidade para criares a tua rotina."
              : progressoDiario === 100
                ? "Excelente! Cumpriste todos os hábitos programados para hoje."
                : "Não precisas de fazer tudo de uma vez. Continua."}
          </p>
        </div>
      </section>

      {/* FILTROS */}

      <div
        className="hf-filters"
        role="group"
        aria-label="Filtrar hábitos"
      >
        <button
          type="button"
          className={
            filtro === "todos"
              ? "hf-filter is-active"
              : "hf-filter"
          }
          aria-pressed={filtro === "todos"}
          onClick={() => setFiltro("todos")}
        >
          Todos <span>{habitos.length}</span>
        </button>

        <button
          type="button"
          className={
            filtro === "diarios"
              ? "hf-filter is-active"
              : "hf-filter"
          }
          aria-pressed={filtro === "diarios"}
          onClick={() => setFiltro("diarios")}
        >
          Diários <span>{contagemDiarios}</span>
        </button>

        <button
          type="button"
          className={
            filtro === "semanais"
              ? "hf-filter is-active"
              : "hf-filter"
          }
          aria-pressed={filtro === "semanais"}
          onClick={() => setFiltro("semanais")}
        >
          Semanais <span>{contagemSemanais}</span>
        </button>
      </div>

      {/* HÁBITOS AGRUPADOS POR PERÍODO */}

      {MOMENTOS.map((momento) => {
        const lista = habitosFiltrados.filter(
          (habit) =>
            (habit.momento_dia || "sem_horario") === momento.id
        );

        if (lista.length === 0) return null;

        return (
          <section
            className="hf-moment"
            key={momento.id}
            aria-labelledby={`hf-moment-${momento.id}`}
          >
            <div className="hf-moment-heading">
              <div
                className={`hf-moment-symbol hf-symbol-${momento.id}`}
                aria-hidden="true"
              >
                {momento.icon}
              </div>

              <div className="hf-moment-copy">
                <div className="hf-moment-title-line">
                  <h3 id={`hf-moment-${momento.id}`}>
                    {momento.titulo}
                  </h3>

                  <span className="hf-moment-count">
                    {String(lista.length).padStart(2, "0")}
                  </span>
                </div>

                <p>{momento.descricao}</p>
              </div>

              <span className="hf-moment-period">
                {momento.periodo}
              </span>
            </div>

            <div className="hf-habit-grid">
              {renderHabitos(lista)}
            </div>
          </section>
        );
      })}

      {habitosFiltrados.length === 0 && (
        <div className="hf-filter-empty">
          Não existem hábitos nesta categoria.
        </div>
      )}
    </div>
  );
}

export default HabitList;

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

function HabitCard({ habit, onCompleted, onEdit }) {
  const [conclusoesHoje, setConclusoesHoje] = useState(0);
  const [conclusoesSemana, setConclusoesSemana] = useState(0);
  const [streak, setStreak] = useState(0);
  const [aConcluir, setAConcluir] = useState(false);
  const [aApagar, setAApagar] = useState(false);

  useEffect(() => {
    carregarEstado();
  }, [habit.id]);

  async function carregarEstado() {
    await calcularConclusoesHoje();
    await calcularConclusoesSemana();
    await calcularStreak();
  }

  function obterInicioSemana() {
    const hoje = new Date();
    const inicioSemana = new Date(hoje);
    const diaSemana = hoje.getDay();
    const diferenca = diaSemana === 0 ? 6 : diaSemana - 1;

    inicioSemana.setDate(hoje.getDate() - diferenca);

    return obterDataLocal(inicioSemana);
  }

  async function concluirHoje() {
    if (aConcluir || aApagar || !programadoHoje) return;
    if (progresso >= objetivo) return;

    setAConcluir(true);

    try {
      const hoje = obterDataLocal();

      const { error } = await supabase
        .from("habit_completions")
        .insert([
          {
            habit_id: habit.id,
            date: hoje,
            completed: true,
          },
        ]);

      if (error) {
        console.error("Erro ao concluir hábito:", error);
        alert(`Erro ao concluir hábito: ${error.message}`);
        return;
      }

      await carregarEstado();

      if (onCompleted) {
        await onCompleted();
      }
    } catch (erro) {
      console.error("Erro ao concluir hábito:", erro);
      alert("Ocorreu um erro ao concluir o hábito.");
    } finally {
      setAConcluir(false);
    }
  }

  async function calcularConclusoesHoje() {
    const hoje = obterDataLocal();

    const { data, error } = await supabase
      .from("habit_completions")
      .select("id")
      .eq("habit_id", habit.id)
      .eq("date", hoje)
      .eq("completed", true);

    if (error) {
      console.error("Erro ao calcular conclusões de hoje:", error);
      return;
    }

    setConclusoesHoje((data ?? []).length);
  }

  async function calcularConclusoesSemana() {
    const dataInicio = obterInicioSemana();

    const { data, error } = await supabase
      .from("habit_completions")
      .select("id")
      .eq("habit_id", habit.id)
      .eq("completed", true)
      .gte("date", dataInicio);

    if (error) {
      console.error("Erro ao calcular conclusões da semana:", error);
      return;
    }

    setConclusoesSemana((data ?? []).length);
  }

  async function calcularStreak() {
    const { data, error } = await supabase
      .from("habit_completions")
      .select("date")
      .eq("habit_id", habit.id)
      .eq("completed", true)
      .order("date", { ascending: false });

    if (error) {
      console.error("Erro ao calcular streak:", error);
      return;
    }

    const datasConcluidas = new Set(
      (data ?? []).map((item) => item.date)
    );

    if (datasConcluidas.size === 0) {
      setStreak(0);
      return;
    }

    const diasGuardados = habit.days_of_week;

    const diasProgramados =
      habit.frequency === "diario" &&
      Array.isArray(diasGuardados) &&
      diasGuardados.length > 0
        ? diasGuardados
        : TODOS_OS_DIAS;

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const hojeString = obterDataLocal(hoje);

    if (habit.frequency === "semanal") {
      const datasUnicas = [...datasConcluidas].sort((a, b) =>
        b.localeCompare(a)
      );

      function converterData(dataString) {
        return new Date(`${dataString}T00:00:00`).getTime();
      }

      const diferencaHoje = Math.floor(
        (converterData(hojeString) -
          converterData(datasUnicas[0])) /
          (1000 * 60 * 60 * 24)
      );

      if (diferencaHoje > 1) {
        setStreak(0);
        return;
      }

      let contador = 1;

      for (let i = 1; i < datasUnicas.length; i++) {
        const diferenca = Math.floor(
          (converterData(datasUnicas[i - 1]) -
            converterData(datasUnicas[i])) /
            (1000 * 60 * 60 * 24)
        );

        if (diferenca === 1) {
          contador++;
        } else {
          break;
        }
      }

      setStreak(contador);
      return;
    }

    const hojeProgramado = diasProgramados.includes(
      obterDiaSemana(hoje)
    );

    const ignorarHoje =
      hojeProgramado && !datasConcluidas.has(hojeString);

    const cursor = new Date(hoje);
    let contador = 0;
    let diasVerificados = 0;
    const limiteDias = 3650;

    while (diasVerificados < limiteDias) {
      const dataString = obterDataLocal(cursor);
      const dia = obterDiaSemana(cursor);

      if (dataString === hojeString && ignorarHoje) {
        cursor.setDate(cursor.getDate() - 1);
        diasVerificados++;
        continue;
      }

      if (!diasProgramados.includes(dia)) {
        cursor.setDate(cursor.getDate() - 1);
        diasVerificados++;
        continue;
      }

      if (!datasConcluidas.has(dataString)) {
        break;
      }

      contador++;

      cursor.setDate(cursor.getDate() - 1);
      diasVerificados++;
    }

    setStreak(contador);
  }

  async function apagarHabito() {
    if (aApagar || aConcluir) return;

    const confirmar = window.confirm(
      `Tens a certeza de que queres apagar o hábito "${habit.name}" e todo o seu histórico de conclusões?`
    );

    if (!confirmar) return;

    setAApagar(true);

    try {
      const { error: erroConclusoes } = await supabase
        .from("habit_completions")
        .delete()
        .eq("habit_id", habit.id);

      if (erroConclusoes) {
        console.error("Erro ao apagar conclusões:", erroConclusoes);
        alert(`Erro ao apagar conclusões: ${erroConclusoes.message}`);
        return;
      }

      const { data, error: erroHabito } = await supabase
        .from("habits")
        .delete()
        .eq("id", habit.id)
        .select("id");

      if (erroHabito) {
        console.error("Erro ao apagar hábito:", erroHabito);
        alert(`Erro ao apagar hábito: ${erroHabito.message}`);
        return;
      }

      if (!data || data.length === 0) {
        alert(
          "O hábito não foi eliminado. Verifica as permissões no Supabase."
        );
        return;
      }

      if (onCompleted) {
        await onCompleted();
      }
    } catch (erro) {
      console.error("Erro ao apagar hábito:", erro);
      alert("Ocorreu um erro ao apagar o hábito.");
    } finally {
      setAApagar(false);
    }
  }

  const objetivo = habit.target || 1;

  const diasGuardados = habit.days_of_week;

  const diasProgramados =
    habit.frequency === "diario" &&
    Array.isArray(diasGuardados) &&
    diasGuardados.length > 0
      ? diasGuardados
      : TODOS_OS_DIAS;

  const diaAtual = obterDiaSemana();

  const programadoHoje =
    habit.frequency === "semanal" ||
    diasProgramados.includes(diaAtual);

  const progresso =
    habit.frequency === "diario"
      ? conclusoesHoje
      : conclusoesSemana;

  const progressoPercentagem = Math.min(
    100,
    Math.round((progresso / objetivo) * 100)
  );

  const concluido = progresso >= objetivo;

  const diasParaMostrar = DIAS_SEMANA
    .filter((dia) => diasProgramados.includes(dia.id))
    .map((dia) => dia.label);

  const todosOsDias = diasProgramados.length === 7;

  const estadoCartao = concluido
    ? "Concluído"
    : !programadoHoje
      ? "Descanso"
      : "Por concluir";

  return (
    <article
      className={`hf-habit-card ${concluido ? "is-complete" : ""} ${
        !programadoHoje ? "is-rest-day" : ""
      }`}
    >
      <div className="hf-card-top">
        <div className="hf-habit-icon" aria-hidden="true">
          {habit.icon || "✳"}
        </div>

        <div className="hf-card-actions">
          <button
            type="button"
            className="hf-icon-button"
            onClick={() => onEdit?.(habit)}
            disabled={aApagar || aConcluir}
            title="Editar hábito"
            aria-label={`Editar hábito ${habit.name}`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="m14 5 5 5M4 20l4.2-.9L19.2 8.1a2.1 2.1 0 0 0-3-3L5.2 16.1 4 20Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <button
            type="button"
            className="hf-icon-button hf-delete-button"
            onClick={apagarHabito}
            disabled={aApagar || aConcluir}
            title="Apagar hábito"
            aria-label={`Apagar hábito ${habit.name}`}
          >
            {aApagar ? (
              <span aria-hidden="true">…</span>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div className="hf-card-content">
        <div className="hf-card-title-row">
          {habit.category && (
            <span className="hf-category">
              {habit.category}
            </span>
          )}

          <span
            className={`hf-status ${
              concluido
                ? "is-complete"
                : !programadoHoje
                  ? "is-rest"
                  : "is-pending"
            }`}
          >
            <span
              className="hf-status-dot"
              aria-hidden="true"
            />
            {estadoCartao}
          </span>
        </div>

        <h3 className="hf-habit-title">{habit.name}</h3>

        {habit.description && (
          <p className="hf-description">
            {habit.description}
          </p>
        )}
      </div>

      <div className="hf-card-details">
        {habit.frequency === "diario" ? (
          <div className="hf-schedule">
            <span
              className="hf-detail-symbol"
              aria-hidden="true"
            >
              ◷
            </span>

            <span>
              {todosOsDias
                ? "Todos os dias"
                : diasParaMostrar.join(" · ")}
            </span>
          </div>
        ) : (
          <div className="hf-schedule">
            <span
              className="hf-detail-symbol"
              aria-hidden="true"
            >
              ↻
            </span>
            <span>Objetivo semanal</span>
          </div>
        )}
      </div>

      <div className="hf-card-metrics">
        <div className="hf-streak">
          <span
            className="hf-streak-symbol"
            aria-hidden="true"
          >
            ↗
          </span>

          <span className="hf-streak-copy">
            <strong>{streak}</strong>
            <small>
              {streak === 1
                ? "dia de sequência"
                : "dias de sequência"}
            </small>
          </span>
        </div>

        <div className="hf-progress-label">
          <strong>{progressoPercentagem}%</strong>
          <span>
            {progresso}/{objetivo}{" "}
            {habit.frequency === "diario"
              ? "hoje"
              : "esta semana"}
          </span>
        </div>
      </div>

      <div
        className="hf-progress-track"
        role="progressbar"
        aria-label={`Progresso de ${habit.name}`}
        aria-valuemin={0}
        aria-valuemax={objetivo}
        aria-valuenow={Math.min(progresso, objetivo)}
      >
        <div
          className="hf-progress-fill"
          style={{
            width: `${Math.min(
              100,
              (progresso / objetivo) * 100
            )}%`,
          }}
        />
      </div>

      {!programadoHoje ? (
        <button
          type="button"
          className="hf-complete-button is-disabled"
          disabled
        >
          <span aria-hidden="true">◷</span>
          Dia de descanso
        </button>
      ) : concluido ? (
        <button
          type="button"
          className="hf-complete-button is-done"
          disabled
        >
          <span className="hf-button-check" aria-hidden="true">
            ✓
          </span>
          {habit.frequency === "diario"
            ? "Concluído hoje"
            : "Concluído esta semana"}
        </button>
      ) : (
        <button
          type="button"
          className="hf-complete-button"
          onClick={concluirHoje}
          disabled={aConcluir || aApagar}
        >
          {aConcluir ? (
            <>
              <span className="hf-button-spinner" aria-hidden="true" />
              A registar...
            </>
          ) : (
            <>
              Marcar como concluído
              <span aria-hidden="true">↗</span>
            </>
          )}
        </button>
      )}
    </article>
  );
}

export default HabitCard;
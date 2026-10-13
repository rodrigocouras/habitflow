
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

function obterDiaSemana(data) {
  const dias = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
  return dias[data.getDay()];
}

function obterDiasProgramados(habito) {
  if (habito.frequency !== "diario") {
    return [];
  }

  if (
    !Array.isArray(habito.days_of_week) ||
    habito.days_of_week.length === 0
  ) {
    return TODOS_OS_DIAS;
  }

  return habito.days_of_week;
}

function HabitHistory({ refreshKey }) {
  const [habitos, setHabitos] = useState([]);
  const [conclusoes, setConclusoes] = useState([]);

  const [mesAtual, setMesAtual] = useState(() => {
    const hoje = new Date();
    return new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  });

  const [diaSelecionado, setDiaSelecionado] = useState(
    obterDataLocal()
  );

  const [aCarregar, setACarregar] = useState(true);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setACarregar(true);

      try {
        const [
          { data: listaHabitos, error: erroHabitos },
          { data: registos, error: erroRegistos },
        ] = await Promise.all([
          supabase
            .from("habits")
            .select("id, name, icon, frequency, target, days_of_week"),

          supabase
            .from("habit_completions")
            .select("id, habit_id, date")
            .eq("completed", true)
            .order("date", { ascending: false }),
        ]);

        if (erroHabitos) throw erroHabitos;
        if (erroRegistos) throw erroRegistos;

        if (ativo) {
          setHabitos(listaHabitos ?? []);
          setConclusoes(registos ?? []);
        }
      } catch (erro) {
        console.error("Erro ao carregar o histórico:", erro);
      } finally {
        if (ativo) {
          setACarregar(false);
        }
      }
    }

    carregar();

    return () => {
      ativo = false;
    };
  }, [refreshKey]);

  function mudarMes(diferenca) {
    setMesAtual((mes) =>
      new Date(
        mes.getFullYear(),
        mes.getMonth() + diferenca,
        1
      )
    );
  }

  const hoje = obterDataLocal();
  const ano = mesAtual.getFullYear();
  const mes = mesAtual.getMonth();

  const primeiroDiaSemana =
    (new Date(ano, mes, 1).getDay() + 6) % 7;

  const numeroDias = new Date(ano, mes + 1, 0).getDate();

  const diasCalendario = [
    ...Array(primeiroDiaSemana).fill(null),
    ...Array.from({ length: numeroDias }, (_, i) => i + 1),
  ];

  const formatadorMes = new Intl.DateTimeFormat("pt-PT", {
    month: "long",
    year: "numeric",
  });

  const formatadorData = new Intl.DateTimeFormat("pt-PT", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Conta os registos de conclusão por data e hábito.
  const conclusoesPorDia = conclusoes.reduce(
    (resultado, conclusao) => {
      const chave = `${conclusao.date}_${conclusao.habit_id}`;
      resultado[chave] = (resultado[chave] || 0) + 1;
      return resultado;
    },
    {}
  );

  // Calcula a percentagem de hábitos diários realizados num dia.
  function obterEstadoDia(data) {
    if (data > hoje) {
      return {
        estado: "future",
        percentagem: null,
        realizados: 0,
        total: 0,
      };
    }

    const diaData = new Date(`${data}T12:00:00`);
    const diaSemana = obterDiaSemana(diaData);

    const programados = habitos.filter(
      (habito) =>
        habito.frequency === "diario" &&
        obterDiasProgramados(habito).includes(diaSemana)
    );

    if (programados.length === 0) {
      return {
        estado: "rest",
        percentagem: null,
        realizados: 0,
        total: 0,
      };
    }

    const realizados = programados.filter((habito) => {
      const chave = `${data}_${habito.id}`;
      const quantidade = conclusoesPorDia[chave] || 0;

      return quantidade >= (habito.target || 1);
    }).length;

    const percentagem = Math.round(
      (realizados / programados.length) * 100
    );

    let estado = "missed";

    if (percentagem === 100) {
      estado = "complete";
    } else if (percentagem > 0) {
      estado = "partial";
    } else if (data === hoje) {
      estado = "pending";
    }

    return {
      estado,
      percentagem,
      realizados,
      total: programados.length,
    };
  }

  // Cria o gradiente vermelho -> amarelo -> verde.
  function obterCorGradiente(percentagem) {
    if (percentagem === null) {
      return null;
    }

    const cores = [
      { limite: 0, r: 220, g: 38, b: 38 },
      { limite: 50, r: 234, g: 179, b: 8 },
      { limite: 100, r: 22, g: 163, b: 74 },
    ];

    const valor = Math.max(0, Math.min(100, percentagem));

    let inicio = cores[0];
    let fim = cores[1];

    if (valor > 50) {
      inicio = cores[1];
      fim = cores[2];
    }

    const progresso =
      (valor - inicio.limite) / (fim.limite - inicio.limite);

    const r = Math.round(
      inicio.r + (fim.r - inicio.r) * progresso
    );
    const g = Math.round(
      inicio.g + (fim.g - inicio.g) * progresso
    );
    const b = Math.round(
      inicio.b + (fim.b - inicio.b) * progresso
    );

    return `rgb(${r}, ${g}, ${b})`;
  }

  const dataSelecionadaObj = new Date(
    `${diaSelecionado}T12:00:00`
  );

  const diaSelecionadoSemana = obterDiaSemana(dataSelecionadaObj);

  const habitosProgramadosSelecionados = habitos.filter(
    (habito) =>
      habito.frequency === "diario" &&
      obterDiasProgramados(habito).includes(diaSelecionadoSemana)
  );

  const habitosRealizadosSelecionados =
    habitosProgramadosSelecionados.filter((habito) => {
      const chave = `${diaSelecionado}_${habito.id}`;
      const quantidade = conclusoesPorDia[chave] || 0;

      return quantidade >= (habito.target || 1);
    });

  const habitosPorConcluirSelecionados =
    habitosProgramadosSelecionados.filter(
      (habito) =>
        !habitosRealizadosSelecionados.some(
          (realizado) => realizado.id === habito.id
        )
    );

  const conclusoesSemanaisSelecionadas = conclusoes.filter(
    (conclusao) => {
      if (conclusao.date !== diaSelecionado) return false;

      const habito = habitos.find(
        (item) => item.id === conclusao.habit_id
      );

      return habito?.frequency === "semanal";
    }
  );

  const habitosSemanaisRealizados = [
    ...new Set(
      conclusoesSemanaisSelecionadas.map(
        (conclusao) => conclusao.habit_id
      )
    ),
  ]
    .map((id) => habitos.find((habito) => habito.id === id))
    .filter(Boolean);

  function renderHabito(habito, realizado) {
    return (
      <div
        className={`history-completion-item ${
          realizado ? "history-done" : "history-missed"
        }`}
        key={habito.id}
      >
        <span className="history-habit-icon">
          {habito.icon || "✦"}
        </span>

        <div className="history-habit-info">
          <span>{habito.name}</span>
          <small>
            {realizado ? "Concluído" : "Por realizar"}
          </small>
        </div>

        <span className="history-completion-check">
          {realizado ? "✓" : "×"}
        </span>
      </div>
    );
  }

  return (
    <section className="habit-history">
      <div className="habit-history-header">
        <div>
          <h2>Histórico de hábitos</h2>
          <p>
            Consulta o que realizaste e o que ficou por fazer.
          </p>
        </div>
      </div>

      <div className="habit-calendar">
        <div className="calendar-navigation">
          <button
            type="button"
            onClick={() => mudarMes(-1)}
            aria-label="Mês anterior"
          >
            ‹
          </button>

          <h3>{formatadorMes.format(mesAtual)}</h3>

          <button
            type="button"
            onClick={() => mudarMes(1)}
            aria-label="Mês seguinte"
          >
            ›
          </button>
        </div>

        <div className="calendar-grid">
          {DIAS_SEMANA.map((dia) => (
            <div className="calendar-weekday" key={dia.id}>
              {dia.label}
            </div>
          ))}

          {diasCalendario.map((dia, indice) => {
            if (dia === null) {
              return (
                <div
                  className="calendar-empty"
                  key={`vazio-${indice}`}
                />
              );
            }

            const data = obterDataLocal(
              new Date(ano, mes, dia)
            );

            const resultadoDia = obterEstadoDia(data);
            const estado = resultadoDia.estado;
            const corDia = obterCorGradiente(
              resultadoDia.percentagem
            );

            const descricaoEstado =
              resultadoDia.percentagem !== null
                ? `${resultadoDia.percentagem}% dos hábitos realizados`
                : estado === "rest"
                  ? "dia de descanso"
                  : estado === "future"
                    ? "dia futuro"
                    : "sem dados";

            return (
              <button
                type="button"
                key={data}
                className={[
                  "calendar-day",
                  `status-${estado}`,
                  diaSelecionado === data ? "selected-day" : "",
                  data === hoje ? "today" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
               style={undefined}
                onClick={() => setDiaSelecionado(data)}
                aria-label={`${dia}, ${descricaoEstado}`}
                aria-pressed={diaSelecionado === data}
              >
                <span>{dia}</span>
                <span className="calendar-day-dot" />
              </button>
            );
          })}
        </div>

        <div className="calendar-legend">
          <span className="calendar-legend-item">
            <span className="calendar-legend-dot status-missed" />
            0%
          </span>

          <span className="calendar-legend-item">
            <span className="calendar-legend-dot status-partial" />
            50%
          </span>

          <span className="calendar-legend-item">
            <span className="calendar-legend-dot status-complete" />
            100%
          </span>

          <span className="calendar-legend-item">
            <span className="calendar-legend-dot status-rest" />
            Descanso
          </span>
        </div>
      </div>

      <div className="habit-history-details">
        <h3>{formatadorData.format(dataSelecionadaObj)}</h3>

        {aCarregar ? (
          <p>A carregar o histórico...</p>
        ) : diaSelecionado > hoje ? (
          <p className="history-empty">
            Este dia ainda não chegou.
          </p>
        ) : habitosProgramadosSelecionados.length === 0 ? (
          <p className="history-empty">
            Não tinhas hábitos diários programados para este dia.
          </p>
        ) : (
          <>
            <div className="history-summary">
              <span>
                {habitosRealizadosSelecionados.length} de{" "}
                {habitosProgramadosSelecionados.length} hábitos
                realizados
              </span>
            </div>

            <div className="history-completion-list">
              {habitosProgramadosSelecionados.map((habito) =>
                renderHabito(
                  habito,
                  habitosRealizadosSelecionados.some(
                    (realizado) => realizado.id === habito.id
                  )
                )
              )}
            </div>

            {habitosPorConcluirSelecionados.length > 0 && (
              <p className="history-pending-summary">
                Ficaram por realizar{" "}
                {habitosPorConcluirSelecionados.length}{" "}
                {habitosPorConcluirSelecionados.length === 1
                  ? "hábito"
                  : "hábitos"}.
              </p>
            )}
          </>
        )}

        {habitosSemanaisRealizados.length > 0 && (
          <div className="history-weekly-section">
            <h4>Hábitos semanais concluídos neste dia</h4>

            <div className="history-completion-list">
              {habitosSemanaisRealizados.map((habito) => (
                <div
                  className="history-completion-item history-done"
                  key={habito.id}
                >
                  <span className="history-habit-icon">
                    {habito.icon || "✦"}
                  </span>

                  <span>{habito.name}</span>

                  <span className="history-completion-check">
                    ✓
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default HabitHistory;

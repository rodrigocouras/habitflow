
import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

const DIAS = [
  { id: "seg", nome: "Segunda" },
  { id: "ter", nome: "Terça" },
  { id: "qua", nome: "Quarta" },
  { id: "qui", nome: "Quinta" },
  { id: "sex", nome: "Sexta" },
  { id: "sab", nome: "Sábado" },
  { id: "dom", nome: "Domingo" },
];

const CHAVES_DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
const MS_DIA = 24 * 60 * 60 * 1000;

function dataLocal(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function converterData(data) {
  return new Date(`${data}T00:00:00`).getTime();
}

function adicionarDias(data, quantidade) {
  const novaData = new Date(`${data}T00:00:00`);
  novaData.setDate(novaData.getDate() + quantidade);

  return dataLocal(novaData);
}

function inicioDaSemana(data) {
  const diaSemana = new Date(`${data}T00:00:00`).getDay();
  const diferenca = diaSemana === 0 ? -6 : 1 - diaSemana;

  return adicionarDias(data, diferenca);
}

function objetivo(habito) {
  return Math.max(1, Number(habito.target) || 1);
}

function estaProgramado(habito, data) {
  if (habito.frequency !== "diario") return false;

  if (!Array.isArray(habito.days_of_week)) return true;

  const diaSemana = new Date(`${data}T00:00:00`).getDay();

  return habito.days_of_week.includes(CHAVES_DIAS[diaSemana]);
}

function contarSemanas(inicio, fim) {
  const semanas = new Set();

  for (
    let data = inicio;
    converterData(data) <= converterData(fim);
    data = adicionarDias(data, 1)
  ) {
    semanas.add(inicioDaSemana(data));
  }

  return semanas.size;
}

function calcularPeriodo(habitos, registos, inicio, fim) {
  let previstos = 0;
  let realizados = 0;

  habitos.forEach((habito) => {
    const registosHabito = registos.filter(
      (item) =>
        item.habit_id === habito.id &&
        item.date >= inicio &&
        item.date <= fim
    );

    const totalRealizado = registosHabito.length;
    let totalPrevisto = 0;

    if (habito.frequency === "semanal") {
      totalPrevisto = objetivo(habito) * contarSemanas(inicio, fim);
    } else {
      for (
        let data = inicio;
        converterData(data) <= converterData(fim);
        data = adicionarDias(data, 1)
      ) {
        if (estaProgramado(habito, data)) {
          totalPrevisto += objetivo(habito);
        }
      }
    }

    previstos += totalPrevisto;
    realizados += Math.min(totalRealizado, totalPrevisto);
  });

  return {
    previstos,
    realizados,
    percentagem:
      previstos > 0
        ? Math.round((realizados / previstos) * 100)
        : 0,
  };
}

function Stats({ refreshKey }) {
  const [totalHabitos, setTotalHabitos] = useState(0);
  const [concluidosHoje, setConcluidosHoje] = useState(0);
  const [totalDiarios, setTotalDiarios] = useState(0);
  const [progressoDiario, setProgressoDiario] = useState(0);

  const [streakAtual, setStreakAtual] = useState(0);
  const [nomesStreak, setNomesStreak] = useState([]);
  const [melhorStreak, setMelhorStreak] = useState(0);
  const [nomesMelhorStreak, setNomesMelhorStreak] = useState([]);

  const [evolucaoSemanal, setEvolucaoSemanal] = useState([]);
const [melhoresHabitos, setMelhoresHabitos] = useState([]);

  const [resumoSemanal, setResumoSemanal] = useState({
    previstos: 0,
    realizados: 0,
    percentagem: 0,
  });

  const [resumoMensal, setResumoMensal] = useState({
    previstos: 0,
    realizados: 0,
    percentagem: 0,
  });

  const [diasProdutivos, setDiasProdutivos] = useState([]);
  const [habitosAmelhorar, setHabitosAmelhorar] = useState([]);
  const [aCarregar, setACarregar] = useState(true);

  useEffect(() => {
    carregarEstatisticas();
  }, [refreshKey]);

async function carregarEstatisticas() {
  let etapaConsulta = "hábitos";

  try {
    const { data: habitos, error: erroHabitos } = await supabase
      .from("habits")
      .select("id, name, frequency, target, days_of_week");

    if (erroHabitos) throw erroHabitos;

    const listaHabitos = habitos || [];
    const hoje = dataLocal(new Date());
    const inicioSemana = inicioDaSemana(hoje);
    const inicioMes = `${hoje.slice(0, 7)}-01`;

    etapaConsulta = "conclusões dos hábitos";
    const { data: conclusoes, error: erroConclusoes } = await supabase
      .from("habit_completions")
      .select("habit_id, date, completed")
      .eq("completed", true)
      .lte("date", hoje)
      .order("date", { ascending: false });

    if (erroConclusoes) throw erroConclusoes;

    const registos = conclusoes || [];

    const habitosDiarios = listaHabitos.filter(
      (habit) => habit.frequency === "diario"
    );

    setTotalHabitos(listaHabitos.length);

    // Estatísticas de hoje
    const habitosPrevistosHoje = habitosDiarios.filter((habit) =>
      estaProgramado(habit, hoje)
    );

    setTotalDiarios(habitosPrevistosHoje.length);

    const diariosConcluidos = habitosPrevistosHoje.filter((habit) => {
      const total = registos.filter(
        (item) => item.habit_id === habit.id && item.date === hoje
      ).length;

      return total >= objetivo(habit);
    });

    setConcluidosHoje(diariosConcluidos.length);

    const resumoHoje = calcularPeriodo(
      habitosDiarios,
      registos,
      hoje,
      hoje
    );

    setProgressoDiario(resumoHoje.percentagem);

    // Resumos semanal e mensal
    setResumoSemanal(
      calcularPeriodo(listaHabitos, registos, inicioSemana, hoje)
    );

    setResumoMensal(
      calcularPeriodo(listaHabitos, registos, inicioMes, hoje)
    );

    // Taxas de conclusão por hábito no mês atual
    const listaTaxas = listaHabitos
      .map((habit) => {
        const resumo = calcularPeriodo(
          [habit],
          registos,
          inicioMes,
          hoje
        );

        return {
          ...habit,
          percentagem: resumo.percentagem,
          realizados: resumo.realizados,
          previstos: resumo.previstos,
        };
      })
      .filter((habit) => habit.previstos > 0);

    // Hábitos que precisam de atenção
    const pioresHabitos = [...listaTaxas].sort(
      (a, b) =>
        a.percentagem - b.percentagem ||
        a.name.localeCompare(b.name)
    );

    setHabitosAmelhorar(pioresHabitos.slice(0, 5));

    // Melhores hábitos
    const melhores = [...listaTaxas]
      .sort(
        (a, b) =>
          b.percentagem - a.percentagem ||
          b.realizados - a.realizados
      )
      .slice(0, 5);

    setMelhoresHabitos(melhores);

    // Produtividade por dia da semana
    const desempenhoDias = DIAS.map((dia) => ({
      ...dia,
      realizados: 0,
      previstos: 0,
      percentagem: 0,
    }));

    for (
      let data = inicioMes;
      converterData(data) <= converterData(hoje);
      data = adicionarDias(data, 1)
    ) {
      const indice =
        (new Date(`${data}T00:00:00`).getDay() + 6) % 7;

      const habitosDoDia = habitosDiarios.filter((habit) =>
        estaProgramado(habit, data)
      );

      habitosDoDia.forEach((habit) => {
        const previsto = objetivo(habit);

        const realizado = registos.filter(
          (item) => item.habit_id === habit.id && item.date === data
        ).length;

        desempenhoDias[indice].previstos += previsto;
        desempenhoDias[indice].realizados += Math.min(
          realizado,
          previsto
        );
      });
    }

    desempenhoDias.forEach((dia) => {
      dia.percentagem =
        dia.previstos > 0
          ? Math.round((dia.realizados / dia.previstos) * 100)
          : 0;
    });

    setDiasProdutivos(desempenhoDias);

    // Evolução dos últimos 7 dias
    const evolucao = [];

    for (let i = 6; i >= 0; i--) {
      const data = adicionarDias(hoje, -i);

      const resumo = calcularPeriodo(
        listaHabitos,
        registos,
        data,
        data
      );

      evolucao.push({
        data,
        dia: new Date(`${data}T00:00:00`)
          .toLocaleDateString("pt-PT", { weekday: "short" })
          .replace(".", ""),
        percentagem: resumo.percentagem,
        realizados: resumo.realizados,
        total: resumo.previstos,
      });
    }

    setEvolucaoSemanal(evolucao);

    // Sequências atuais e históricas
    const datasPorHabito = {};

    registos.forEach((item) => {
      if (!datasPorHabito[item.habit_id]) {
        datasPorHabito[item.habit_id] = [];
      }

      datasPorHabito[item.habit_id].push(item.date);
    });

    let maiorStreak = 0;
    let habitosMaiorStreak = [];
    let melhorStreakGlobal = 0;
    let habitosMelhorStreak = [];

    listaHabitos.forEach((habit) => {
      const datas = [
        ...new Set(datasPorHabito[habit.id] || []),
      ].sort((a, b) => b.localeCompare(a));

      if (datas.length === 0) return;

      const diferencaHoje = Math.floor(
        (converterData(hoje) - converterData(datas[0])) / MS_DIA
      );

      let streak = 0;

      if (diferencaHoje <= 1) {
        streak = 1;

        for (let i = 1; i < datas.length; i++) {
          const diferenca = Math.floor(
            (converterData(datas[i - 1]) -
              converterData(datas[i])) / MS_DIA
          );

          if (diferenca === 1) {
            streak++;
          } else {
            break;
          }
        }
      }

      if (streak > maiorStreak) {
        maiorStreak = streak;
        habitosMaiorStreak = [habit];
      } else if (streak === maiorStreak && streak > 0) {
        habitosMaiorStreak.push(habit);
      }

      let streakHistorica = 1;
      let melhorDoHabito = 1;

      for (let i = 1; i < datas.length; i++) {
        const diferenca = Math.floor(
          (converterData(datas[i - 1]) -
            converterData(datas[i])) / MS_DIA
        );

        streakHistorica =
          diferenca === 1 ? streakHistorica + 1 : 1;

        melhorDoHabito = Math.max(
          melhorDoHabito,
          streakHistorica
        );
      }

      if (melhorDoHabito > melhorStreakGlobal) {
        melhorStreakGlobal = melhorDoHabito;
        habitosMelhorStreak = [habit];
      } else if (melhorDoHabito === melhorStreakGlobal) {
        habitosMelhorStreak.push(habit);
      }
    });

    setStreakAtual(maiorStreak);
    setNomesStreak(habitosMaiorStreak);
    setMelhorStreak(melhorStreakGlobal);
    setNomesMelhorStreak(habitosMelhorStreak);
  } catch (error) {
    console.error("Erro ao carregar estatísticas", {
      etapa: etapaConsulta,
      mensagem: error?.message,
      codigo: error?.code,
      detalhes: error?.details,
      sugestao: error?.hint,
      estadoHttp: error?.status,
    });
  } finally {
    setACarregar(false);
  }
}

  function CartaoResumo({ titulo, resumo, icone }) {
    return (
      <div className="stats-analytics-card">
        <div className="stats-analytics-heading">
          <span className="stats-analytics-icon">{icone}</span>
          <span>{titulo}</span>
        </div>

        <strong className="stats-analytics-percentage">
          {resumo.percentagem}%
        </strong>

        <div
          className="stats-progress-track"
          role="progressbar"
          aria-valuenow={resumo.percentagem}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label={`Conclusão ${titulo.toLowerCase()}`}
        >
          <div
            className="stats-progress-fill"
            style={{ width: `${resumo.percentagem}%` }}
          />
        </div>

        <p className="stats-analytics-caption">
          {resumo.realizados} de {resumo.previstos} objetivos realizados
        </p>
      </div>
    );
  }

  if (aCarregar) {
    return (
      <div className="stats-loading">
        A carregar estatísticas...
      </div>
    );
  }

  return (
    <div className="stats-dashboard">
      {/* Estatísticas existentes */}
      <section className="stats-container">
        <div className="stats-card">
          <span>📋</span>
          <div>
            <p>Total de hábitos</p>
            <strong>{totalHabitos}</strong>
          </div>
        </div>

        <div className="stats-card">
          <span>✅</span>
          <div>
            <p>Concluídos hoje</p>
            <strong>
              {concluidosHoje}/{totalDiarios}
            </strong>
          </div>
        </div>

        <div className="stats-card">
          <span>📊</span>
          <div>
            <p>Progresso diário</p>
            <strong>{progressoDiario}%</strong>

            <div className="stats-progress-track">
              <div
                className="stats-progress-fill"
                style={{ width: `${progressoDiario}%` }}
              />
            </div>
          </div>
        </div>

        <div className="stats-card">
          <span>🔥</span>
          <div>
            <p>Streak atual</p>
            <strong>{streakAtual} dias</strong>

            {nomesStreak.length > 0 && (
              <div className="stats-streak-habits">
                {nomesStreak.map((habit) => (
                  <small key={habit.id}>{habit.name}</small>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="stats-card">
          <span>🏆</span>
          <div>
            <p>Melhor streak</p>
            <strong>{melhorStreak} dias</strong>

            {nomesMelhorStreak.length > 0 && (
              <div className="stats-streak-habits">
                {nomesMelhorStreak.map((habit) => (
                  <small key={habit.id}>{habit.name}</small>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Resumos semanal e mensal */}
      <section className="stats-analytics-section">
        <div className="stats-section-heading">
          <div>
            <h2>O teu progresso</h2>
            <p>
              Acompanha a tua consistência ao longo do tempo.
            </p>
          </div>

          <span className="stats-period-label">Até hoje</span>
        </div>

        <div className="stats-analytics-grid">
          <CartaoResumo
            titulo="Esta semana"
            resumo={resumoSemanal}
            icone="📅"
          />

          <CartaoResumo
            titulo="Este mês"
            resumo={resumoMensal}
            icone="🎯"
          />
        </div>
      </section>

      {/* Dias mais produtivos */}
      <section className="stats-analytics-section">
        <div className="stats-section-heading">
          <div>
            <h2>Os teus dias mais produtivos</h2>
            <p>
              Taxa de conclusão por dia da semana, neste mês.
            </p>
          </div>
        </div>

      {/* Evolução dos últimos 7 dias */}
      <section className="stats-analytics-section">
        <div className="stats-section-heading">
          <div>
            <h2>A tua evolução</h2>
            <p>
              Acompanha a consistência dos últimos sete dias.
            </p>
          </div>
        </div>

        <div className="stats-week-chart">
          {evolucaoSemanal.map((dia) => (
            <div className="stats-week-column" key={dia.data}>
              <strong className="stats-week-value">
                {dia.total > 0 ? `${dia.percentagem}%` : "—"}
              </strong>

              <div
                className="stats-week-bar-track"
                role="progressbar"
                aria-label={`${dia.dia}: ${dia.percentagem}%`}
                aria-valuenow={dia.percentagem}
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div
                  className="stats-week-bar"
                  style={{
                    height: `${dia.total > 0 ? dia.percentagem : 0}%`,
                  }}
                />
              </div>

              <span className="stats-week-day">{dia.dia}</span>
            </div>
          ))}
        </div>
      </section>

        <div className="stats-productivity-card">
          {diasProdutivos.map((dia) => (
            <div className="stats-day-row" key={dia.id}>
              <span className="stats-day-name">{dia.nome}</span>

              <div className="stats-day-track">
                <div
                  className="stats-day-fill"
                  style={{ width: `${dia.percentagem}%` }}
                />
              </div>

              <strong className="stats-day-percent">
                {dia.previstos > 0 ? `${dia.percentagem}%` : "—"}
              </strong>
            </div>
          ))}

          {diasProdutivos.every(
            (dia) => dia.previstos === 0
          ) && (
            <p className="stats-empty">
              Ainda não existem hábitos programados para analisar.
            </p>
          )}
        </div>
      </section>

      {/* Hábitos com menor taxa de conclusão */}
      <section className="stats-analytics-section">
        <div className="stats-section-heading">
          <div>
            <h2>Hábitos que precisam de atenção</h2>
            <p>
              Os hábitos com menor taxa de conclusão este mês.
            </p>
          </div>
        </div>

        <div className="stats-low-habits">
          {habitosAmelhorar.length > 0 ? (
            habitosAmelhorar.map((habit) => (
              <div className="stats-low-habit" key={habit.id}>
                <div className="stats-low-habit-info">
                  <strong>{habit.name}</strong>

                  <span>
                    {habit.realizados} de {habit.previstos} objetivos realizados
                  </span>
                </div>

                <div className="stats-low-habit-progress">
                  <div className="stats-progress-track">
                    <div
                      className="stats-progress-fill"
                      style={{ width: `${habit.percentagem}%` }}
                    />
                  </div>

                  <strong>{habit.percentagem}%</strong>
                </div>
              </div>
            ))
          ) : (
            <p className="stats-empty">
              Ainda não existem dados suficientes para avaliar os hábitos
              deste mês.
            </p>
          )}
        </div>
      </section>
      
      {/* Melhores hábitos */}
      <section className="stats-analytics-section">
        <div className="stats-section-heading">
          <div>
            <h2>Os teus melhores hábitos</h2>
            <p>
              Os hábitos com maior taxa de conclusão este mês.
            </p>
          </div>
        </div>

        <div className="stats-low-habits">
          {melhoresHabitos.length > 0 ? (
            melhoresHabitos.map((habit, index) => (
              <div className="stats-low-habit" key={habit.id}>
                <div className="stats-low-habit-info">
                  <strong>
                    <span className="stats-best-rank">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {habit.name}
                  </strong>

                  <span>
                    {habit.realizados} de {habit.previstos} objetivos realizados
                  </span>
                </div>

                <div className="stats-low-habit-progress">
                  <div className="stats-progress-track">
                    <div
                      className="stats-progress-fill"
                      style={{ width: `${habit.percentagem}%` }}
                    />
                  </div>

                  <strong>{habit.percentagem}%</strong>
                </div>
              </div>
            ))
          ) : (
            <p className="stats-empty">
              Ainda não existem dados suficientes para destacar os teus hábitos.
            </p>
          )}
        </div>
      </section>

    </div>
  );
}

export default Stats;

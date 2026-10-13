
import { useEffect, useMemo, useState } from "react";
import "../styles/objectives.css";

const STORAGE_KEY = "habitflow-objetivos";

const FORM_INICIAL = {
  title: "",
  description: "",
  goal_type: "monthly",
  target_count: 20,
  current_value: 0,
  start_date: new Date().toLocaleDateString("en-CA"),
  end_date: "",
};

function lerObjetivos() {
  try {
    const dados = localStorage.getItem(STORAGE_KEY);
    return dados ? JSON.parse(dados) : [];
  } catch {
    return [];
  }
}

function calcularPercentagem(objetivo) {
  if (!objetivo.target_count || objetivo.target_count <= 0) return 0;

  return Math.min(
    100,
    Math.round(
      (objetivo.current_value / objetivo.target_count) * 100
    )
  );
}

function formatarData(data) {
  if (!data) return "Sem prazo";

  return new Date(`${data}T12:00:00`).toLocaleDateString(
    "pt-PT",
    { day: "numeric", month: "short", year: "numeric" }
  );
}

function ObjectivesPage() {
  const [objetivos, setObjetivos] = useState(lerObjetivos);
  const [separador, setSeparador] = useState("todos");
  const [popupAberto, setPopupAberto] = useState(false);
  const [objetivoAEditar, setObjetivoAEditar] = useState(null);
  const [form, setForm] = useState(FORM_INICIAL);
  const [erro, setErro] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(objetivos));
  }, [objetivos]);

  const objetivosAtivos = objetivos.filter(
    (objetivo) => calcularPercentagem(objetivo) < 100
  );

  const conquistas = objetivos.length - objetivosAtivos.length;

  const progressoMedio = objetivosAtivos.length
    ? Math.round(
        objetivosAtivos.reduce(
          (total, objetivo) =>
            total + calcularPercentagem(objetivo),
          0
        ) / objetivosAtivos.length
      )
    : 0;

  const objetivosFiltrados = useMemo(() => {
    if (separador === "mensais") {
      return objetivos.filter((o) => o.goal_type === "monthly");
    }

    if (separador === "desafios") {
      return objetivos.filter((o) => o.goal_type === "challenge");
    }

    if (separador === "concluidos") {
      return objetivos.filter((o) => calcularPercentagem(o) >= 100);
    }

    return objetivos;
  }, [objetivos, separador]);

  function abrirCriacao() {
    setObjetivoAEditar(null);
    setForm({
      ...FORM_INICIAL,
      start_date: new Date().toLocaleDateString("en-CA"),
    });
    setErro("");
    setPopupAberto(true);
  }

  function abrirEdicao(objetivo) {
    setObjetivoAEditar(objetivo);
    setForm({
      title: objetivo.title,
      description: objetivo.description || "",
      goal_type: objetivo.goal_type,
      target_count: objetivo.target_count,
      current_value: objetivo.current_value,
      start_date: objetivo.start_date,
      end_date: objetivo.end_date || "",
    });
    setErro("");
    setPopupAberto(true);
  }

  function fecharPopup() {
    setPopupAberto(false);
    setObjetivoAEditar(null);
    setErro("");
  }

  function guardarObjetivo(event) {
    event.preventDefault();

    const alvo = Number(form.target_count);
    const atual = Number(form.current_value);

    if (!form.title.trim()) {
      setErro("Introduz um título para o objetivo.");
      return;
    }

    if (!Number.isInteger(alvo) || alvo < 1) {
      setErro("O objetivo deve ser, pelo menos, 1.");
      return;
    }

    if (!Number.isInteger(atual) || atual < 0) {
      setErro("O progresso não pode ser negativo.");
      return;
    }

    if (atual > alvo) {
      setErro("O progresso não pode ultrapassar o objetivo.");
      return;
    }

    if (
      form.end_date &&
      form.end_date < form.start_date
    ) {
      setErro("A data final não pode ser anterior à data inicial.");
      return;
    }

    const dados = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      target_count: alvo,
      current_value: atual,
    };

    if (objetivoAEditar) {
      setObjetivos((anteriores) =>
        anteriores.map((objetivo) =>
          objetivo.id === objetivoAEditar.id
            ? { ...objetivo, ...dados }
            : objetivo
        )
      );
    } else {
      setObjetivos((anteriores) => [
        {
          ...dados,
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
        },
        ...anteriores,
      ]);
    }

    fecharPopup();
  }

  function atualizarProgresso(objetivo, diferenca) {
    setObjetivos((anteriores) =>
      anteriores.map((item) => {
        if (item.id !== objetivo.id) return item;

        const valor = Math.max(
          0,
          Math.min(
            item.target_count,
            item.current_value + diferenca
          )
        );

        return { ...item, current_value: valor };
      })
    );
  }

  function eliminarObjetivo(objetivo) {
    const confirmar = window.confirm(
      `Queres eliminar o objetivo "${objetivo.title}"?`
    );

    if (!confirmar) return;

    setObjetivos((anteriores) =>
      anteriores.filter((item) => item.id !== objetivo.id)
    );
  }

  return (
    <div className="objectives-page">
      <header className="objectives-welcome">
        <span className="objectives-eyebrow">
          O TEU PRÓXIMO PASSO
        </span>

        <div className="objectives-heading">
          <div>
            <h2>Objetivos e desafios</h2>
            <p>
              Define metas, acompanha o teu progresso e celebra
              cada conquista.
            </p>
          </div>

          <div className="objectives-heading-icon">✳</div>
        </div>
      </header>

      <section className="objectives-overview">
        <div className="objectives-overview-card">
          <span className="objectives-card-icon">◎</span>
          <p>Objetivos ativos</p>
          <strong>{objetivosAtivos.length}</strong>
          <span>Metas em andamento</span>
        </div>

        <div className="objectives-overview-card">
          <span className="objectives-card-icon">↗</span>
          <p>Progresso médio</p>
          <strong>{progressoMedio}%</strong>
          <span>Dos objetivos ativos</span>
        </div>

        <div className="objectives-overview-card">
          <span className="objectives-card-icon">✦</span>
          <p>Conquistas</p>
          <strong>{conquistas}</strong>
          <span>Objetivos concluídos</span>
        </div>
      </section>

      <section className="objectives-content">
        <div className="objectives-section-heading">
          <div>
            <h3>O teu percurso</h3>
            <p>
              Organiza as tuas metas e acompanha cada etapa.
            </p>
          </div>

          <button
            type="button"
            className="objectives-add-button"
            onClick={abrirCriacao}
          >
            <span>+</span> Criar objetivo
          </button>
        </div>

        <div className="objectives-tabs">
          {[
            { id: "todos", label: "Todos" },
            { id: "mensais", label: "Metas mensais" },
            { id: "desafios", label: "Desafios pessoais" },
            { id: "concluidos", label: "Concluídos" },
          ].map((item) => (
            <button
              type="button"
              key={item.id}
              className={separador === item.id ? "is-active" : ""}
              onClick={() => setSeparador(item.id)}
              aria-pressed={separador === item.id}
            >
              {item.label}
            </button>
          ))}
        </div>

        {objetivosFiltrados.length === 0 ? (
          <div className="objectives-empty">
            <div className="objectives-empty-icon">✳</div>

            <h3>
              {separador === "concluidos"
                ? "Ainda não tens conquistas"
                : "A tua próxima conquista começa aqui"}
            </h3>

            <p>
              {separador === "concluidos"
                ? "Continua a trabalhar nas tuas metas. Quando atingires o objetivo, ele aparecerá aqui."
                : "Cria uma meta pessoal ou um desafio e começa a acompanhar a tua evolução."}
            </p>

            {separador !== "concluidos" && (
              <button
                type="button"
                className="objectives-empty-button"
                onClick={abrirCriacao}
              >
                Criar o meu primeiro objetivo
              </button>
            )}
          </div>
        ) : (
          <div className="objectives-list">
            {objetivosFiltrados.map((objetivo) => {
              const percentagem = calcularPercentagem(objetivo);
              const concluido = percentagem >= 100;

              return (
                <article
                  className="objectives-item"
                  key={objetivo.id}
                >
                  <div className="objectives-item-top">
                    <div className="objectives-item-symbol">
                      {objetivo.goal_type === "monthly" ? "◎" : "✦"}
                    </div>

                    <div className="objectives-item-title">
                      <span className="objectives-item-type">
                        {objetivo.goal_type === "monthly"
                          ? "META MENSAL"
                          : "DESAFIO PESSOAL"}
                      </span>

                      <h3>{objetivo.title}</h3>

                      {objetivo.description && (
                        <p>{objetivo.description}</p>
                      )}
                    </div>

                    <span className="objectives-item-percent">
                      {percentagem}%
                    </span>
                  </div>

                  <div className="objectives-progress-track">
                    <div
                      className="objectives-progress-fill"
                      style={{ width: `${percentagem}%` }}
                    />
                  </div>

                  <div className="objectives-item-meta">
                    <span>
                      {objetivo.current_value} de {objetivo.target_count}
                    </span>
                    <span>
                      Prazo: {formatarData(objetivo.end_date)}
                    </span>
                  </div>

                  {concluido && (
                    <p className="objectives-completed-message">
                      ✦ Objetivo concluído!
                    </p>
                  )}

                  <div className="objectives-item-actions">
                    {!concluido && (
                      <button
                        type="button"
                        onClick={() => atualizarProgresso(objetivo, 1)}
                      >
                        + Atualizar progresso
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => abrirEdicao(objetivo)}
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => eliminarObjetivo(objetivo)}
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {popupAberto && (
        <div
          className="objectives-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) fecharPopup();
          }}
        >
          <div
            className="objectives-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="objectives-modal-title"
          >
            <div className="objectives-modal-heading">
              <div>
                <span className="objectives-eyebrow">
                  O TEU PRÓXIMO PASSO
                </span>
                <h3 id="objectives-modal-title">
                  {objetivoAEditar ? "Editar objetivo" : "Novo objetivo"}
                </h3>
              </div>

              <button
                type="button"
                className="objectives-modal-close"
                onClick={fecharPopup}
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <form onSubmit={guardarObjetivo}>
              <label htmlFor="goal-type">Tipo de objetivo</label>
              <select
                id="goal-type"
                value={form.goal_type}
                onChange={(event) =>
                  setForm({
                    ...form,
                    goal_type: event.target.value,
                  })
                }
              >
                <option value="monthly">Meta mensal</option>
                <option value="challenge">Desafio pessoal</option>
              </select>

              <label htmlFor="goal-title">Título</label>
              <input
                id="goal-title"
                type="text"
                maxLength={100}
                placeholder={
                  form.goal_type === "monthly"
                    ? "Ex.: Treinar 20 vezes este mês"
                    : "Ex.: Ler 5 livros"
                }
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                required
              />

              <label htmlFor="goal-description">
                Descrição (opcional)
              </label>
              <textarea
                id="goal-description"
                rows={3}
                maxLength={500}
                placeholder="O que queres alcançar?"
                value={form.description}
                onChange={(event) =>
                  setForm({
                    ...form,
                    description: event.target.value,
                  })
                }
              />

              <div className="objectives-form-grid">
                <div>
                  <label htmlFor="goal-target">Objetivo</label>
                  <input
                    id="goal-target"
                    type="number"
                    min="1"
                    step="1"
                    value={form.target_count}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        target_count: event.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div>
                  <label htmlFor="goal-current">Progresso atual</label>
                  <input
                    id="goal-current"
                    type="number"
                    min="0"
                    step="1"
                    value={form.current_value}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        current_value: event.target.value,
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="objectives-form-grid">
                <div>
                  <label htmlFor="goal-start">Data inicial</label>
                  <input
                    id="goal-start"
                    type="date"
                    value={form.start_date}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        start_date: event.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div>
                  <label htmlFor="goal-end">Data final</label>
                  <input
                    id="goal-end"
                    type="date"
                    min={form.start_date}
                    value={form.end_date}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        end_date: event.target.value,
                      })
                    }
                  />
                </div>
              </div>

              {erro && (
                <p className="objectives-form-error" role="alert">
                  {erro}
                </p>
              )}

              <div className="objectives-modal-actions">
                <button
                  type="button"
                  className="objectives-cancel-button"
                  onClick={fecharPopup}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="objectives-save-button"
                >
                  {objetivoAEditar ? "Guardar alterações" : "Criar objetivo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ObjectivesPage;

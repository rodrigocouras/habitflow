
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

function HabitForm({ onHabitCreated, onCancel, habitToEdit }) {
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [categoria, setCategoria] = useState("");
  const [icone, setIcone] = useState("⭐");
  const [frequencia, setFrequencia] = useState("diario");
  const [objetivo, setObjetivo] = useState(1);
  const [momentoDia, setMomentoDia] = useState("sem_horario");

  const [diasSelecionados, setDiasSelecionados] = useState(TODOS_OS_DIAS);
  const [tipoAgendamento, setTipoAgendamento] = useState("todos");
  const [dropdownAberto, setDropdownAberto] = useState(false);
  const [aCriar, setACriar] = useState(false);

  useEffect(() => {
    if (!habitToEdit) {
      limparFormulario();
      return;
    }

    setNome(habitToEdit.name || "");
    setDescricao(habitToEdit.description || "");
    setCategoria(habitToEdit.category || "");
    setIcone(habitToEdit.icon || "⭐");
    setObjetivo(habitToEdit.target || 1);
    setMomentoDia(habitToEdit.momento_dia || "sem_horario");

    const freq = habitToEdit.frequency || "diario";
    const dias = habitToEdit.days_of_week;

    setFrequencia(freq);

    if (freq === "semanal") {
      setTipoAgendamento("semanal");
      setDiasSelecionados([]);
    } else if (
      !Array.isArray(dias) ||
      dias.length === 0 ||
      dias.length === 7
    ) {
      setTipoAgendamento("todos");
      setDiasSelecionados(TODOS_OS_DIAS);
    } else {
      setTipoAgendamento("especificos");
      setDiasSelecionados(dias);
    }
  }, [habitToEdit]);

  function limparFormulario() {
    setNome("");
    setDescricao("");
    setCategoria("");
    setIcone("⭐");
    setFrequencia("diario");
    setObjetivo(1);
    setMomentoDia("sem_horario");
    setDiasSelecionados(TODOS_OS_DIAS);
    setTipoAgendamento("todos");
    setDropdownAberto(false);
  }

  function alternarDia(diaId) {
    setDiasSelecionados((atuais) =>
      atuais.includes(diaId)
        ? atuais.filter((dia) => dia !== diaId)
        : DIAS_SEMANA
            .filter((dia) => dia.id === diaId || atuais.includes(dia.id))
            .map((dia) => dia.id)
    );
  }

  function alterarAgendamento(tipo) {
    setTipoAgendamento(tipo);
    setDropdownAberto(false);

    if (tipo === "todos") {
      setFrequencia("diario");
      setDiasSelecionados(TODOS_OS_DIAS);
    }

    if (tipo === "especificos") {
      setFrequencia("diario");
      setDiasSelecionados((atuais) =>
        atuais.length === 0 || atuais.length === 7
          ? ["seg", "qua", "sex"]
          : atuais
      );
    }

    if (tipo === "semanal") {
      setFrequencia("semanal");
      setDiasSelecionados([]);
    }
  }

  async function guardarHabito(e) {
    e.preventDefault();

    if (aCriar) return;

    if (
      tipoAgendamento === "especificos" &&
      diasSelecionados.length === 0
    ) {
      alert("Seleciona pelo menos um dia da semana.");
      return;
    }

    setACriar(true);

    const habitData = {
      name: nome.trim(),
      description: descricao.trim(),
      category: categoria.trim(),
      icon: icone.trim() || "⭐",
      frequency: tipoAgendamento === "semanal" ? "semanal" : "diario",
      target: Number(objetivo),
      days_of_week:
        tipoAgendamento === "todos"
          ? TODOS_OS_DIAS
          : tipoAgendamento === "especificos"
            ? diasSelecionados
            : [],
      momento_dia: momentoDia,
    };

    try {
      const resultado = habitToEdit
        ? await supabase
            .from("habits")
            .update(habitData)
            .eq("id", habitToEdit.id)
        : await supabase.from("habits").insert([habitData]);

      if (resultado.error) {
        console.error("Erro ao guardar hábito:", resultado.error);
        alert(`Não foi possível guardar o hábito: ${resultado.error.message}`);
        return;
      }

      limparFormulario();

      if (onHabitCreated) {
        await onHabitCreated();
      }
    } catch (erro) {
      console.error("Erro inesperado:", erro);
      alert("Ocorreu um erro ao guardar o hábito.");
    } finally {
      setACriar(false);
    }
  }

  return (
    <form className="habit-form-popup" onSubmit={guardarHabito}>
      <div>
        <label htmlFor="hf-nome">Nome do hábito</label>
        <input
          id="hf-nome"
          type="text"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Ex.: Beber água"
          required
          disabled={aCriar}
        />
      </div>

      <div>
        <label htmlFor="hf-descricao">Descrição</label>
        <input
          id="hf-descricao"
          type="text"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Ex.: Beber 2 litros de água"
          disabled={aCriar}
        />
      </div>

      <div>
        <label htmlFor="hf-categoria">Categoria</label>
        <input
          id="hf-categoria"
          type="text"
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          placeholder="Ex.: Saúde"
          disabled={aCriar}
        />
      </div>

      <div>
        <label htmlFor="hf-icone">Ícone</label>
        <input
          id="hf-icone"
          type="text"
          value={icone}
          onChange={(e) => setIcone(e.target.value)}
          maxLength={2}
          disabled={aCriar}
        />
      </div>

      <div>
        <label htmlFor="hf-momento">Momento do dia</label>
        <select
          id="hf-momento"
          value={momentoDia}
          onChange={(e) => setMomentoDia(e.target.value)}
          disabled={aCriar}
        >
          <option value="sem_horario">Sem horário definido</option>
          <option value="manha">Manhã</option>
          <option value="tarde">Tarde</option>
          <option value="noite">Noite</option>
        </select>
        <p className="hf-form-hint">
          Podes alterar esta escolha sempre que editares o hábito.
        </p>
      </div>

      <div className="frequencia-container">
        <label>Frequência</label>

        <div className="custom-select">
          <button
            type="button"
            className="custom-select-button"
            onClick={() => setDropdownAberto(!dropdownAberto)}
            aria-expanded={dropdownAberto}
            disabled={aCriar}
          >
            {tipoAgendamento === "todos"
              ? "Todos os dias"
              : tipoAgendamento === "especificos"
                ? "Dias específicos"
                : "Todas as semanas"}
            <span>⌄</span>
          </button>

          {dropdownAberto && (
            <div className="custom-select-options">
              <button type="button" onClick={() => alterarAgendamento("todos")}>
                Todos os dias
              </button>
              <button
                type="button"
                onClick={() => alterarAgendamento("especificos")}
              >
                Dias específicos
              </button>
              <button
                type="button"
                onClick={() => alterarAgendamento("semanal")}
              >
                Todas as semanas
              </button>
            </div>
          )}
        </div>
      </div>

      {tipoAgendamento === "especificos" && (
        <div className="habit-days-selector">
          <label>Dias em que pretendes realizar o hábito</label>
          <p className="habit-days-description">
            Seleciona os dias da semana em que este hábito deve ser realizado.
          </p>

          <div className="habit-days-grid">
            {DIAS_SEMANA.map((dia) => {
              const selecionado = diasSelecionados.includes(dia.id);

              return (
                <button
                  key={dia.id}
                  type="button"
                  className={`habit-day-button ${selecionado ? "selected" : ""}`}
                  aria-pressed={selecionado}
                  onClick={() => alternarDia(dia.id)}
                  disabled={aCriar}
                >
                  {dia.label}
                </button>
              );
            })}
          </div>

          <p className="habit-days-summary">
            {diasSelecionados.length === 0
              ? "Nenhum dia selecionado"
              : `${diasSelecionados.length} ${
                  diasSelecionados.length === 1 ? "dia selecionado" : "dias selecionados"
                }`}
          </p>
        </div>
      )}

      <div>
        <label htmlFor="hf-objetivo">Objetivo de conclusões</label>
        <input
          id="hf-objetivo"
          type="number"
          min="1"
          value={objetivo}
          onChange={(e) => setObjetivo(Number(e.target.value))}
          required
          disabled={aCriar}
        />
      </div>

      <div className="habit-form-actions">
        <button
          type="button"
          className="btn-cancelar"
          onClick={onCancel}
          disabled={aCriar}
        >
          Cancelar
        </button>

        <button type="submit" disabled={aCriar}>
          {aCriar
            ? "A guardar..."
            : habitToEdit
              ? "Guardar alterações"
              : "Criar hábito"}
        </button>
      </div>
    </form>
  );
}

export default HabitForm;

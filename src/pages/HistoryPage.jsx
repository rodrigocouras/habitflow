
import HabitHistory from "../components/HabitHistory";
import "../styles/calendario.css";

function HistoryPage({ refreshKey }) {
  return (
    <section className="app-section" id="historico">
      <HabitHistory refreshKey={refreshKey} />
    </section>
  );
}

export default HistoryPage;
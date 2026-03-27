import "./App.css";
import { Sidebar } from "./features/navigation/sidebar/Sidebar";
import { MeterOverviewPage } from "./features/meter-overview/ui/MeterOverviewPage";

function App() {
  return (
    <div className="app-shell">
      <Sidebar />
      <MeterOverviewPage />
    </div>
  );
}

export default App;

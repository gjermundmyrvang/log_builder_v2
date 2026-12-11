import AssemblyPage from "./components/assembly/AssemblyPage";
import BuildPage from "./components/build/BuildPage";
import CutListPage from "./components/cutlist/CutListPage";
import Header from "./components/Header";
import { useTab } from "./store/useTab";

export default function App() {
  const [tab, setTab] = useTab();
  return (
    <div className="min-h-screen bg-paper font-sans text-ink">
      <Header tab={tab} onTab={setTab} />
      <main className="mx-auto max-w-375 px-4 py-6 sm:px-8">
        {tab === "build" && <BuildPage />}
        {tab === "cutlist" && <CutListPage />}
        {tab === "assembly" && <AssemblyPage />}
      </main>
    </div>
  );
}

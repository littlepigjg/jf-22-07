import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import MainMenu from "@/components/MainMenu";
import GamePage from "@/pages/GamePage";
import ReplayPage from "@/pages/ReplayPage";
import TutorialPage from "@/pages/TutorialPage";
import TutorialChapter from "@/pages/TutorialChapter";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<MainMenu />} />
        <Route path="/game" element={<GamePage />} />
        <Route path="/replays" element={<ReplayPage />} />
        <Route path="/replays/:id" element={<ReplayPage />} />
        <Route path="/tutorial" element={<TutorialPage />} />
        <Route path="/tutorial/chapter" element={<TutorialChapter />} />
        <Route path="*" element={<MainMenu />} />
      </Routes>
    </Router>
  );
}

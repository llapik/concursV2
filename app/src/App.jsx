import { useLabState } from './hooks/useLabState';
import Feedback from './components/Feedback';
import Header from './components/Header';
import MapSection from './components/MapSection';
import Level1 from './components/Level1';
import Level2 from './components/Level2';
import Level3 from './components/Level3';
import AiStand from './components/AiStand';
import Passport from './components/Passport';
import Toast from './components/Toast';
import Workshops from './components/Workshops';
import Footer from './components/Footer';

export default function App() {
  const lab = useLabState();

  return (
    <div
      className="lab"
      data-theme={lab.theme}
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg)',
        color: 'var(--ink)',
        transition: 'background-color 0.25s ease, color 0.25s ease',
        fontFamily: 'Manrope, Helvetica, sans-serif',
        paddingBottom: 0,
        zoom: lab.zoom,
      }}
    >
      <Header lab={lab} />

      <main className="wrap">
        {['extra', 'stock', 'routing'].includes(lab.tab) && <Workshops key={lab.tab} lab={lab} />}
        {lab.isMap && <MapSection lab={lab} />}
        {lab.isL1 && <Level1 lab={lab} />}
        {lab.isL2 && <Level2 lab={lab} />}
        {lab.isL3 && <Level3 lab={lab} />}
        {lab.isDemo && <AiStand lab={lab} />}
        {lab.isAbout && <Passport />}
        {lab.isFeedback && <Feedback completed={lab.doneCount} />}
      </main>

      <Toast toast={lab.toast} />

      <Footer lab={lab} />
    </div>
  );
}

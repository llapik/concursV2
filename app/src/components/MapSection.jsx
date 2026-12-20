import { ArrowRight, ArrowUpRight, CheckCircle2, Clock3, Layers3, Play } from 'lucide-react';
import book from '../assets/book.webp';
import terminal from '../assets/terminal.webp';
import rocket from '../assets/rocket.webp';
import LabBot from './LabBot';
import { ExtraLinks } from './Workshops';

const steps = [
  { tab: 'l1', title: 'Теория', image: book, desc: 'Разберись, где ИИ ошибается и как проверить его ответ.' },
  { tab: 'l2', title: 'Практика', image: terminal, desc: 'Найди разрывы в процессе, проверь окупаемость и исправь запрос.' },
  { tab: 'l3', title: 'Проект', image: rocket, desc: 'Собери задание для ИИ и проверь результат по чек-листу.' },
];

export default function MapSection({ lab }) {
  const next = lab.tiles.find(tile => !tile.done);
  return (
    <div className="home">
      <section className="hero">
        <div className="intro">
          <div className="eyebrow"><span />ОП.13 · Автоматизация бизнес-процессов</div>
          <h1>ИИ под<br /><em>проверкой</em></h1>
          <p>ИИ предложил решение в 1С. Найди ошибки в схеме процесса, расчётах и запросе.</p>
          <div className="hero-actions">
            <button className="action primary" onClick={lab.doneCount === 0 ? lab.go.l1 : next?.go ?? lab.go.l3}>
              {lab.doneCount === 0 ? 'Начать с теории' : next ? 'Продолжить' : 'Открыть проект'} <ArrowRight size={20} />
            </button>
            <button className="action secondary" onClick={lab.go.demo}><Play size={17} />ИИ-стенд</button>
          </div>
        </div>
        <LabBot />
      </section>
      <section className="route">
        <div className="section-head">
          <h2>Маршрут обучения</h2>
          <div className="meta"><Clock3 />40 минут <i /> <Layers3 />6 заданий</div>
        </div>
        <div className="steps">
          {steps.map(({ tab, title, desc, image }, i) => {
            const complete = lab.tiles.filter(t => t.tab === tab).every(t => t.done);
            return (
              <button key={tab} className={'step ' + tab} onClick={lab.go[tab]}>
                <span className="step-label">Шаг 0{i + 1} {complete && <CheckCircle2 size={18} aria-label="Пройдено" />}</span>
                <img src={image} alt="" />
                <strong>{title}</strong>
                <span className="step-desc">{desc}</span>
                <span className="step-link">Открыть <ArrowRight size={17} /></span>
              </button>
            );
          })}
        </div>
      </section>
      <ExtraLinks lab={lab} />
      <section>
        <div className="section-head"><h2>Все задания курса</h2><span className="meta">Выполнено {lab.doneCount} из 6</span></div>
        <div className="task-list">
          {lab.tiles.map(task => (
            <button key={task.id} onClick={task.go} title={task.desc}>
              <span>{task.code}</span>
              <strong>{task.title}</strong>
              {task.done ? <CheckCircle2 color="var(--ok)" aria-label="Выполнено" /> : <ArrowUpRight />}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

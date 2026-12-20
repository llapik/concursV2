import { useState } from 'react';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, ArrowUp, ArrowDown, CheckCircle2,
  Package, RotateCcw, Workflow,
} from 'lucide-react';

const cases = [
  { id: 'stock', title: 'Склад без дефицита', icon: Package, description: 'Подбери дату и объём поставки по прогнозу спроса.' },
  { id: 'routing', title: 'Кто одобрит заявку?', icon: Workflow, description: 'Отладь правила согласования на тестовых заявках.' },
];

export function ExtraLinks({ lab }) {
  return (
    <section className="extras">
      <div className="section-head">
        <h2>Дополнительные практикумы</h2>
        <span className="meta">Пройдено {cases.filter(item => lab.extraDone[item.id]).length} из 2</span>
      </div>
      <div className="case-links">
        {cases.map(({ id, title, icon: Icon, description }) => (
          <button key={id} onClick={() => lab.setTab(id)}>
            <Icon className="case-icon" />
            <span><strong>{title}</strong>{description}</span>
            {lab.extraDone[id] ? <CheckCircle2 color="var(--ok)" aria-label="Пройдено" /> : <ArrowUpRight />}
          </button>
        ))}
      </div>
    </section>
  );
}

const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт'];
const demand = [8, 11, 14, 6, 9];
const opening = 26;
const reserve = 4;
const capacity = 42;
const pack = 5;
const shippedBeforeDay = demand.map((_, day) => demand.slice(0, day).reduce((sum, n) => sum + n, 0));
const required = demand.reduce((sum, n) => sum + n, 0) + reserve - opening;
const minimum = Math.ceil(required / pack) * pack;

function Warehouse({ submit, clear }) {
  const [day, setDay] = useState(3);
  const [qty, setQty] = useState(25);
  const forecast = demand.map((units, i) => {
    const start = opening - shippedBeforeDay[i] + (i >= day ? qty : 0);
    const end = start - units;
    return { start, end, fail: end < reserve || start > capacity };
  });
  function check() {
    const index = forecast.findIndex(row => row.fail);
    if (index !== -1) {
      const row = forecast[index];
      const reason = row.start > capacity
        ? 'Утром на складе ' + row.start + ' шт. Вмещается только ' + capacity + ' шт. Перенеси поставку или уменьши партию.'
        : 'К вечеру на складе будет ' + row.end + ' шт. Нужно хотя бы 4. Проверь дату поступления и размер партии.';
      submit(false, days[index] + '. ' + reason);
    } else if (qty > minimum) {
      submit(false, 'Заказы выполнены, но можно сэкономить. Попробуй убрать одну упаковку.');
    } else {
      submit(true, 'За неделю уйдёт 48 шт. С учётом резерва нужно докупить 26 шт. Округляем до 6 упаковок по 5. В среду утром к 7 датчикам добавятся 30. Все 37 поместятся на складе.');
    }
  }
  return (
    <>
      <p>ИИ предложил привезти 25 датчиков в четверг. На складе 26 штук. Найди минимальную партию, чтобы каждый вечер оставалось хотя бы 4 датчика. Поставка одна, утром до отгрузки. Вместимость склада — {capacity} шт.</p>
      <div className="simulation">
        <div className="inputs">
          <strong id="delivery-day">День поставки</strong>
          <div className="days" role="group" aria-labelledby="delivery-day">
            {days.map((name, i) => (
              <button key={name} aria-pressed={i === day} onClick={() => { setDay(i); clear(); }}>{name}</button>
            ))}
          </div>
          <label htmlFor="shipment">Партия · {qty} шт. ({qty / pack} уп.)</label>
          <input id="shipment" type="range" min={pack} max="40" step={pack} value={qty}
            onChange={e => { setQty(Number(e.target.value)); clear(); }} />
          <small>Поставка упаковками по 5 штук</small>
        </div>
        <div>
          <strong>Остаток к вечеру, шт.</strong>
          <small>Минус показывает, сколько датчиков не хватит.</small>
          <div className="forecast">
            {forecast.map(({ start, end, fail }, i) => (
              <div key={days[i]} className={fail ? 'failed' : ''}>
                <b>{end}</b>
                <div className="bar">
                  <i style={{
                    bottom: 25 + Math.min(0, end) * 1.25 + '%',
                    height: Math.abs(end) * 1.25 + '%',
                  }} />
                </div>
                <strong>{days[i]}</strong>
                <small>Утро {start}<br />Спрос {demand[i]}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
      <button className="action primary" onClick={check}>Проверить поставку</button>
    </>
  );
}

const rules = [
  { name: 'Любая сумма → руководитель', applies: () => true, result: 'Руководитель' },
  { name: 'От 100 000 ₽ → директор', applies: item => item.amount >= 100000, result: 'Директор' },
  { name: 'Бюджет превышен → возврат', applies: item => item.over, result: 'Возврат' },
];
const requests = [
  { amount: 150000, over: true, expected: 'Возврат' },
  { amount: 100000, over: false, expected: 'Директор' },
  { amount: 74000, over: false, expected: 'Руководитель' },
  { amount: 30000, over: true, expected: 'Возврат' },
];

function Routing({ submit, clear, tested }) {
  const [order, setOrder] = useState(rules);
  const results = requests.map(item => order.find(rule => rule.applies(item)).result);
  function move(index, offset) {
    const next = [...order];
    next.splice(index + offset, 0, ...next.splice(index, 1));
    setOrder(next);
    clear();
  }
  function run() {
    const i = requests.findIndex((item, index) => results[index] !== item.expected);
    if (i < 0) {
      submit(true, 'Все четыре заявки обработаны верно. Сначала проверяем бюджет, затем порог суммы. Общее правило срабатывает последним.');
      return;
    }
    const hint = requests[i].over
      ? 'Превышение бюджета важнее суммы. Какое правило должно сработать раньше?'
      : 'Общее правило перехватывает крупные заявки. Проверь порядок условий.';
    submit(false, 'Заявка №' + (i + 1) + '. ' + hint);
  }
  return (
    <>
      <p>ИИ перепутал приоритеты. Заявку сверх бюджета всегда возвращают. В пределах бюджета суммы от 100 000 ₽ согласует директор, остальные — руководитель. Переставь правила стрелками. Сработает первое подходящее условие.</p>
      <div className="simulation">
        <div className="rules">
          <strong>Порядок проверки</strong>
          {order.map((rule, i) => (
            <div key={rule.name}>
              <span>{rule.name}</span>
              <button disabled={i === 0} aria-label={'Вверх · ' + rule.name} onClick={() => move(i, -1)}><ArrowUp /></button>
              <button disabled={i === order.length - 1} aria-label={'Вниз · ' + rule.name} onClick={() => move(i, 1)}><ArrowDown /></button>
            </div>
          ))}
        </div>
        <div className="requests">
          <strong>Тестовые заявки</strong>
          {requests.map((item, i) => (
            <div key={item.amount}>
              <span>№{i+1} · {item.amount.toLocaleString('ru-RU')} ₽<small>{item.over ? 'Бюджет превышен' : 'В пределах бюджета'}</small></span>
              {tested && <b className={results[i] !== item.expected ? 'failed' : 'passed'}>
                {results[i] === item.expected ? '✓ ' : '✕ '}{results[i]}
              </b>}
            </div>
          ))}
        </div>
      </div>
      <button className="action primary" onClick={run}>Запустить проверку</button>
    </>
  );
}

export default function Workshops({ lab }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  if (lab.tab === 'extra') return <ExtraLinks lab={lab} />;
  const active = cases.find(item => item.id === lab.tab);
  const other = cases.find(item => item !== active);
  const Exercise = active.id === 'stock' ? Warehouse : Routing;
  function submit(success, message) {
    setResult({ success, message });
    if (success) lab.completeExtra(active.id);
  }
  return (
    <section className="workshop">
      <button className="back" onClick={lab.go.map}><ArrowLeft /> На главную</button>
      <div className="section-head">
        <h2>{active.title}</h2>
        <button className="back" onClick={() => { setAttempt(attempt + 1); setResult(null); }}>
          <RotateCcw /> Начать заново
        </button>
      </div>
      <Exercise key={attempt} submit={submit} clear={() => setResult(null)} tested={!!result} />
      <div role="status">
        {result && <p className={result.success ? 'passed' : 'failed'}>
          <strong>{result.success ? 'Практикум пройден. ' : 'Попробуй ещё раз. '}</strong>{result.message}
        </p>}
      </div>
      <button className="back next" onClick={() => lab.setTab(other.id)}>{other.title} <ArrowRight /></button>
    </section>
  );
}

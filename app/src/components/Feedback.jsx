import { useState } from 'react';

const hostname = window.location.hostname;
const pagesEndpoint = hostname === 'llapik.github.io'
  ? 'https://concursv2.alex74s00.workers.dev/api/feedback'
  : '';
const endpoint = import.meta.env.VITE_FEEDBACK_URL ||
  (hostname.endsWith('.github.io') ? pagesEndpoint : '/api/feedback');

export default function Feedback({ completed }) {
  const [status, setStatus] = useState('idle');
  const [receipt] = useState(() => crypto.randomUUID());
  const [snapshot] = useState(completed);

  async function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setStatus('sending');
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receipt, role: values.get('role'), activity: values.get('activity'),
          clarity: Number(values.get('clarity')), completed: snapshot, comment: values.get('comment'),
        }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await res.json();
      if (res.status === 409 && data.existing && data.receipt === receipt) {
        setStatus('alreadySaved');
        return;
      }
      if (!res.ok) throw new Error('save');
      if (!data.saved || data.receipt !== receipt) throw new Error('receipt');
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }

  return (
    <section className="lab-feedback">
      <h2>Обратная связь</h2>
      {status === 'saved' ? <p role="status">Спасибо! Ваш отзыв сохранён.</p> :
        status === 'alreadySaved' ? <p role="status">Первоначальный отзыв уже сохранён.</p> :
        !endpoint ? <p>Приём отзывов пока закрыт.</p> : (
          <form onSubmit={submit}>
            <p>Помогите улучшить задания. Анкета займёт около минуты.</p>
            <fieldset disabled={status === 'sending'}>
              <label>Ваша роль
                <select required name="role" defaultValue="">
                  <option value="" disabled>Выберите роль</option>
                  <option>Студент</option><option>Преподаватель</option><option>Другой участник</option>
                </select>
              </label>
              <label>Как вы использовали модуль?
                <select required name="activity" defaultValue="">
                  <option value="" disabled>Выберите вариант</option>
                  <option>Занятие</option><option>Самостоятельная работа</option><option>Знакомство с модулем</option>
                </select>
              </label>
              <label>Насколько понятна обратная связь в заданиях?
                <select required name="clarity" defaultValue="">
                  <option value="" disabled>Выберите оценку</option>
                  <option value="1">1 — совсем непонятна</option><option>2</option><option>3</option>
                  <option>4</option><option value="5">5 — полностью понятна</option>
                </select>
              </label>
              <label>Какое задание запомнилось? Что стоит улучшить? (по желанию)
                <textarea name="comment" maxLength={1000} rows={3} placeholder="Пожалуйста, без имён и контактов" />
              </label>
              <p>В отзыв войдёт ваш прогресс в этом браузере: {snapshot} из 6 заданий.</p>
              <button className="lab-primary-btn" disabled={status === 'sending'}>
                {status === 'sending' ? 'Отправляем…' : 'Отправить отзыв'}
              </button>
            </fieldset>
            {status === 'error' && <p role="alert">Сохранение не подтверждено. Проверьте соединение и повторите отправку.</p>}
          </form>
        )}
    </section>
  );
}

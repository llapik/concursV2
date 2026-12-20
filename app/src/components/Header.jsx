import logo from '../assets/logo-mgpk.png';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';

const links = [
  ['map', 'Главная'], ['l1', 'Теория'], ['l2', 'Практика'], ['l3', 'Проект'], ['demo', 'ИИ-стенд'],
];
const more = [['extra', 'Практикумы'], ['about', 'Паспорт ЭОР'], ['feedback', 'Обратная связь']];

export default function Header({ lab }) {
  const [menu, setMenu] = useState('');
  const bar = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!menu) return;
    function dismiss(event) {
      if (!bar.current.contains(event.target)) setMenu('');
    }
    function escape(event) {
      if (event.key === 'Escape') {
        setMenu('');
        trigger.current.focus();
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [menu]);

  function open(tab) {
    setMenu('');
    lab.setTab(tab);
  }
  function toggle(event, name) {
    trigger.current = event.currentTarget;
    setMenu(menu === name ? '' : name);
  }
  function link([tab, label]) {
    return (
      <button key={tab} aria-current={lab.tab === tab ? 'page' : undefined} onClick={() => open(tab)}>
        {label}
      </button>
    );
  }
  return (
    <header className="topbar" ref={bar} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setMenu('');
    }}>
      <div className="wrap bar-inner">
        <button className="brand" onClick={() => open('map')} aria-label="1С Lab — главная">
          <img className="brand-mark" src={logo} alt="МГРК" />
          <span>1С LAB</span>
        </button>
        <nav className="wide-nav" aria-label="Разделы">
          {links.map(link)}
          <div className="more">
            <button onClick={e => toggle(e, 'more')} aria-expanded={menu === 'more'}>
              Ещё <ChevronDown size={15} />
            </button>
            {menu === 'more' && <div className="dropdown">{more.map(link)}</div>}
          </div>
        </nav>
        <div className="utilities">
          <div className="progress" title="Выполнено основных заданий">
            <span style={{ '--pct': lab.pct }} />
            <b>{lab.doneCount}</b> из 6
          </div>
          <button className="icon-btn" aria-label="Переключить тему оформления" onClick={lab.toggleTheme}>
            {lab.theme === 'dark' ? <Sun /> : <Moon />}
          </button>
          <button className="icon-btn menu-toggle" aria-label="Меню" aria-expanded={menu === 'mobile'} onClick={e => toggle(e, 'mobile')}>
            {menu === 'mobile' ? <X /> : <Menu />}
          </button>
        </div>
        {menu === 'mobile' && <nav className="dropdown mobile-links">{[...links, ...more].map(link)}</nav>}
      </div>
    </header>
  );
}

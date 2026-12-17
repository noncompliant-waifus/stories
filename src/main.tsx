import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import volume1Pages from './pages.json';
import volume4Pages from './pages-vol-4.json';
import './style.css';

type Language = 'ru' | 'en';
type Page = typeof volume1Pages.en[number];

const base = import.meta.env.BASE_URL;
const volumes = [
  { id: 1, pages: volume1Pages, pdfSize: 59 },
  { id: 4, pages: volume4Pages, pdfSize: 65 },
];
const heroVolumes = [...volumes].reverse();
const featured = heroVolumes[0];

const copy = {
  en: {
    archive: 'The manga archive', intro: 'Real capsuleers. Real trouble.',
    description: 'The adventures of Lala Deviluke, inspired by real events in EVE Online. Somewhere in New Eden, a perfectly good plan is about to go very wrong.',
    read: 'Read volume', resume: 'Continue reading', resumeVolume: 'Continue volume', volume: 'Volume', pages: 'pages',
    download: 'Download PDF', available: 'Available in English & Russian',
    notice: 'Strong language, fictional violence and dark humor.',
    back: 'All volumes', page: 'Page', of: 'of', end: 'End of volume',
    endText: 'You made it through New Eden. Fly safe.', start: 'Read from the beginning',
    footer: 'An independent, non-commercial fan manga. Not affiliated with or endorsed by CCP Games.',
    rights: 'EVE Online and associated names, ships, designs, artwork, trademarks and other game content belong to CCP Games and their respective owners. This material is used with limited permission of CCP Games. References to other fictional works and characters remain the property of their respective rights holders. No rights to third-party intellectual property are claimed.',
    terms: 'EVE Online Content Creation Terms of Use', skip: 'Skip to content',
    fail: 'This page could not be loaded.', retry: 'Try again',
  },
  ru: {
    archive: 'Архив манги', intro: 'Настоящие капсулёры. Настоящие проблемы.',
    description: 'Приключения Лалы Девилюк, вдохновлённые реальными событиями в EVE Online. Где-то в Новом Эдеме безупречный план вот-вот пойдёт совсем не так.',
    read: 'Читать том', resume: 'Продолжить чтение', resumeVolume: 'Продолжить том', volume: 'Том', pages: 'страниц',
    download: 'Скачать PDF', available: 'На русском и английском',
    notice: 'Ненормативная лексика, вымышленное насилие и чёрный юмор.',
    back: 'Все тома', page: 'Страница', of: 'из', end: 'Конец тома',
    endText: 'Вы пережили ещё одно приключение в Новом Эдеме. Fly safe.', start: 'Читать с начала',
    footer: 'Независимая некоммерческая фан-манга. Проект не связан с CCP Games и не одобрен компанией.',
    rights: 'EVE Online и связанные названия, корабли, дизайн, иллюстрации, товарные знаки и другой игровой контент принадлежат CCP Games и соответствующим правообладателям. Материалы используются с ограниченного разрешения CCP Games. Упоминания других произведений и персонажей остаются собственностью их правообладателей. Проект не претендует на права на чужую интеллектуальную собственность.',
    terms: 'Условия создания контента EVE Online', skip: 'Перейти к содержимому',
    fail: 'Не удалось загрузить страницу.', retry: 'Повторить',
  },
};

function readSaved(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* Reading works without storage. */ }
}
function padded(number: number) {
  return String(number).padStart(2, '0');
}
function coverUrl(volume: number, language: Language) {
  return `${base}manga/vol-${volume}/${language}/cover.webp`;
}
function pdfUrl(volume: number, language: Language) {
  return `${base}downloads/Lala_Deviluke_Vol_${volume}_${language.toUpperCase()}.pdf`;
}
function progressKey(volume: number) {
  return `vol-${volume}-page`;
}
function validPage(value: string | null, count: number) {
  const number = Number(value);
  return Number.isInteger(number) ? Math.max(1, Math.min(count, number)) : 1;
}
function savedPage(volume: (typeof volumes)[number], language: Language) {
  return validPage(readSaved(progressKey(volume.id)), volume.pages[language].length);
}
function route() {
  const params = new URLSearchParams(location.hash.slice(1));
  const preference = params.get('lang') ?? readSaved('language') ?? navigator.language;
  const language: Language = preference.startsWith('ru') ? 'ru' : 'en';
  const volume = volumes.find(item => String(item.id) === params.get('volume'));
  return { language, volume, page: volume ? validPage(params.get('page'), volume.pages[language].length) : 1 };
}
function url(language: Language, volume?: number, page = 1) {
  return `#lang=${language}${volume ? `&volume=${volume}&page=${page}` : ''}`;
}

function MangaPage({ page, number, language, volume, eager }: { page: Page; number: number; language: Language; volume: number; eager: boolean }) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const t = copy[language];
  return <figure id={`page-${number}`} className="manga-page" style={{ aspectRatio: `${page.width} / ${page.height}` }}>
    {failed ? <div className="image-error"><p>{t.fail}</p><button onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>{t.retry}</button></div>
      : <img key={attempt} src={`${base}${page.src}${attempt ? `?retry=${attempt}` : ''}`} width={page.width} height={page.height} loading={eager ? 'eager' : 'lazy'} decoding="async" alt={`${t.volume} ${padded(volume)} · ${t.page} ${number}`} onError={() => setFailed(true)} />}
    <figcaption>{padded(number)}</figcaption>
  </figure>;
}

function App() {
  const [view, setView] = useState(route);
  const [current, setCurrent] = useState(view.page);
  const currentRef = useRef(current);
  const { language, volume } = view;
  const t = copy[language];
  const list = volume?.pages[language] ?? [];

  useEffect(() => {
    const onHash = () => setView(route());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.lang = view.language;
    document.title = `${view.volume ? `${t.volume} ${padded(view.volume.id)} · ` : ''}Lala Deviluke · New Eden Stories`;
    save('language', view.language);
    setCurrent(view.page);
    currentRef.current = view.page;
    if (view.volume) document.getElementById(`page-${view.page}`)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [view, t.volume]);

  useEffect(() => {
    if (!view.volume) return;
    const volumeId = view.volume.id;
    let frame = 0;
    const update = () => {
      frame = 0;
      const elements = [...document.querySelectorAll<HTMLElement>('.manga-page')];
      const scrollMargin = Number.parseFloat(getComputedStyle(elements[0]).scrollMarginTop);
      const readingLine = Math.max(window.innerHeight * 0.4, scrollMargin + 1);
      let visible = 1;
      for (let i = 0; i < elements.length; i++) {
        if (elements[i].getBoundingClientRect().top <= readingLine) visible = i + 1;
        else break;
      }
      currentRef.current = visible;
      setCurrent(visible);
      save(progressKey(volumeId), String(visible));
      history.replaceState(null, '', url(view.language, volumeId, visible));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, [view]);

  function jump(page: number) {
    requestAnimationFrame(() => document.getElementById(`page-${page}`)?.scrollIntoView());
  }

  return <>
    <a className="skip" href="#content" onClick={event => { event.preventDefault(); document.getElementById('content')?.focus(); }}>{t.skip}</a>
    <header className="header">
      <a className="brand" href={url(language)} aria-label="New Eden Stories"><span className="brand-mark">N<span>↗</span></span><span>NEW EDEN<span className="brand-sub">STORIES / FAN MANGA</span></span></a>
      <nav aria-label="Language" className="languages">{(['en', 'ru'] as const).map(option => <a key={option} lang={option} aria-label={option === 'en' ? 'English' : 'Русский'} aria-current={language === option ? 'true' : undefined} href={url(option, volume?.id, currentRef.current)}>{option.toUpperCase()}</a>)}</nav>
    </header>

    <main id="content" tabIndex={-1}>
      {volume ? <>
        <div className="reader-toolbar">
          <a href={url(language)}>← <span>{t.back}</span></a>
          <label>{t.volume} {padded(volume.id)} · <select aria-label={t.page} value={current} onChange={event => jump(Number(event.target.value))}>{list.map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select> / {list.length}</label>
          <a className="pdf-link" href={pdfUrl(volume.id, language)} download>PDF ↓</a>
          <div className="progress" style={{ width: `${current / list.length * 100}%` }} />
        </div>
        <div className="reader">{list.map((page, index) => <MangaPage key={page.src} page={page} number={index + 1} language={language} volume={volume.id} eager={Math.abs(index + 1 - view.page) <= 1} />)}</div>
        <section className="end"><span className="eyebrow">TRANSMISSION COMPLETE</span><h1>{t.end} {padded(volume.id)}</h1><p>{t.endText}</p><a className="button" href={url(language)}>{t.back} ↗</a><button className="text-button" onClick={() => jump(1)}>{t.start}</button></section>
      </> : <div className="home">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow"><span className="live-dot" /> EVE ONLINE · FAN MANGA</p>
            <h1>LALA<br /><span>DEVILUKE</span><span className="title-period">.</span></h1>
            <p className="intro">{t.intro}</p>
            <p className="description">{t.description}</p>
            <div className="hero-actions">
              {heroVolumes.map(item => {
                const page = savedPage(item, language);
                return <a key={item.id} className={item === featured ? 'button' : 'button button-secondary'} href={url(language, item.id, page)}>
                  {page > 1 ? t.resumeVolume : t.read} {padded(item.id)}<span aria-hidden="true">↗</span>
                </a>;
              })}
            </div>
            <p className="availability">{t.available}</p>
          </div>
          <a className="hero-art" href={url(language, featured.id, savedPage(featured, language))} aria-label={`${t.volume} ${padded(featured.id)}`}><div className="orbit orbit-one" /><div className="orbit orbit-two" /><span className="coordinates">NEW EDEN / CAPSULEER ARCHIVES</span><img src={coverUrl(featured.id, language)} width={480} height={720} alt={`Lala Deviluke · ${t.volume} ${padded(featured.id)}`} fetchPriority="high" /><span className="art-label">LOG_{String(featured.id).padStart(3, '0')} <span>● ONLINE</span></span></a>
        </section>
        <section className="library">
          <div className="section-heading"><h2>{t.archive}</h2></div>
          {volumes.map(item => {
            const label = padded(item.id);
            const page = savedPage(item, language);
            const readUrl = url(language, item.id);

            return <article className="volume-card" key={item.id}>
              <a className="cover-small" href={readUrl} tabIndex={-1} aria-hidden="true"><img src={coverUrl(item.id, language)} alt="" width={480} height={720} loading="lazy" /></a>
              <div className="volume-info">
                <p className="eyebrow">LALA DEVILUKE</p>
                <h3>{t.volume} {label}</h3>
                <p className="muted">{item.pages[language].length} {t.pages} <span className="separator">/</span> RU + EN</p>
                <a className="text-link" href={readUrl}>{t.read} {label} ↗</a>
                {page > 1 && <a className="text-link resume-link" href={url(language, item.id, page)} aria-label={`${t.resume} · ${t.volume} ${label}`}>{t.resume} ↗</a>}
              </div>
              <a className="download" href={pdfUrl(item.id, language)} download>{t.download} ↓<span>~{item.pdfSize} MB</span></a>
            </article>;
          })}
        </section>
        <p className="content-notice"><span>!</span>{t.notice}</p>
      </div>}
    </main>
    <footer><div className="footer-top"><span className="footer-brand">NEW EDEN STORIES</span><span>NEW EDEN IS DANGEROUS. FLY SAFE. ↗</span></div><p>{t.footer}</p><details><summary>CCP Games / {view.language === 'ru' ? 'Права на материалы' : 'Content credits'}</summary><p>{t.rights}</p><a href="https://support.eveonline.com/hc/en-us/articles/8563917741084-EVE-Online-Content-Creation-Terms-of-Use">{t.terms} ↗</a></details></footer>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);

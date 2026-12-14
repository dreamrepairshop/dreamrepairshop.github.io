(() => {
  'use strict';
  const c = window.DreamRepairSite, {project, ui} = c;
  const header = document.querySelector('#site-header');
  const main = document.querySelector('#site-main');
  const footer = document.querySelector('#site-footer');
  const viewer = document.querySelector('#viewer');
  const preference = 'drs_project_website_language_v1';
  const current = new URL(location.href);
  const published = new URL(project.home);
  const isPublished = current.origin === published.origin && current.pathname.startsWith(published.pathname);
  const playUrl = isPublished ? 'play.html' : project.play;
  const preview = current.searchParams.get('preview') === '1';
  let language = 0;
  try { language = localStorage.getItem(preference) === 'zh' ? 1 : 0; } catch {}
  let lastMediaButton, revision = 0;
  let demonstration;
  const insertSection = node => main.insertBefore(node, demonstration?.section || null);
  const readManifest = isPublished
    ? fetch('website/asset-index.json').then(r => {
        if (!r.ok) throw new Error('asset index unavailable');
        return r.json();
      }).then(list => new Set(list)).catch(() => new Set())
    : Promise.resolve(null);

  function tr(pair) {
    return (Array.isArray(pair) ? pair[language] : pair).replaceAll('{version}', project.version);
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function append(parent, ...nodes) { parent.append(...nodes); return parent; }
  function link(text, href, className = '') {
    const node = el('a', className, text);
    node.href = href;
    return node;
  }
  function press(text, className, handler) {
    const node = el('button', className, text);
    node.type = 'button';
    node.addEventListener('click', handler);
    return node;
  }
  function paragraphs(parent, copy) {
    for (const line of copy) parent.append(el('p', '', tr(line)));
    return parent;
  }
  function getAsset(id) {
    const [file, ratio, caption, alt, chinese, english] = c.assets[id];
    return {path: (language ? chinese : english) || file, ratio, caption: tr(caption), alt: tr(alt)};
  }
  function figure(id, {thumbnail = false} = {}) {
    const {path, ratio, caption, alt} = getAsset(id);
    const frame = el('figure', 'media media-' + ratio + (thumbnail ? ' media-avatar' : ''));
    frame.dataset.asset = id;
    frame.hidden = true;
    const token = revision;
    void readManifest.then(list => {
      if (token !== revision || !path) return;
      const placeholder = () => {
        if (!preview || token !== revision) return;
        frame.hidden = false;
        const place = el('div', 'placeholder');
        place.append(el('strong', '', caption || alt), el('code', '', 'website/assets/' + path));
        frame.replaceChildren(place);
      };
      if (list && !list.has(path)) { placeholder(); return; }
      const img = el('img');
      img.alt = alt;
      img.decoding = 'async';
      img.addEventListener('load', () => {
        if (token !== revision) return;
        const open = press('', 'media-button', () => enlarge(img.currentSrc, alt, caption, open));
        open.setAttribute('aria-label', tr(ui.zoom) + ' · ' + alt);
        open.append(img, el('span', 'zoom-mark', '+'));
        frame.replaceChildren(open);
        if (caption && !thumbnail) frame.append(el('figcaption', '', caption));
        frame.hidden = false;
      }, {once: true});
      img.addEventListener('error', placeholder, {once: true});
      img.src = 'website/assets/' + path;
    });
    return frame;
  }
  function enlarge(src, alt, caption, opener) {
    lastMediaButton = opener;
    const close = press(tr(ui.close), 'button viewer-close', () => viewer.close());
    const image = el('img');
    image.src = src;
    image.alt = alt;
    viewer.replaceChildren(append(el('div', 'viewer-inner'), close, image, el('p', '', caption)));
    viewer.setAttribute('aria-label', caption || alt);
    viewer.showModal();
    document.documentElement.classList.add('viewer-open');
    close.focus();
  }
  viewer.addEventListener('click', (event) => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => {
    document.documentElement.classList.remove('viewer-open');
    lastMediaButton?.focus({preventScroll: true});
  });

  function renderNav(languageFocus) {
    const brand = link(tr(ui.name), '#home', 'brand');
    const skip = link(tr(ui.skip), '#site-main', 'skip-link');
    const nav = el('nav', 'nav-links');
    nav.setAttribute('aria-label', tr(ui.navigation));
    const sections = ['home', 'game', 'mindfulness', 'development', 'research', 'team'];
    ui.nav.forEach((label, i) => nav.append(link(tr(label), '#' + sections[i])));
    const languages = el('div', 'languages');
    languages.setAttribute('role', 'group');
    languages.setAttribute('aria-label', tr(ui.language));
    ['EN', '中文'].forEach((label, i) => {
      const button = press(label, 'language-button', () => {
        if (i === language) return;
        const anchor = [...main.children].reverse().find(node => node.id && node.getBoundingClientRect().top <= 135);
        const offset = anchor?.getBoundingClientRect().top;
        language = i;
        try { localStorage.setItem(preference, i ? 'zh' : 'en'); } catch {}
        render(true);
        if (anchor) {
          const updated = document.getElementById(anchor.id);
          window.scrollBy({top: updated.getBoundingClientRect().top - offset, behavior: 'instant'});
        }
      });
      button.lang = i ? 'zh-Hans' : 'en';
      button.setAttribute('aria-pressed', String(i === language));
      languages.append(button);
    });
    const actions = append(el('div', 'nav-actions'), languages, link(tr(ui.play), playUrl, 'button nav-play'));
    header.replaceChildren(skip, append(el('div', 'nav-inner wrap'), brand, nav, actions));
    if (languageFocus) languages.children[language].focus({preventScroll: true});
  }

  function photoBackground(section) {
    const path = getAsset('background').path;
    const token = revision;
    if (!path) return;
    void readManifest.then(list => {
      if (token !== revision || (list && !list.has(path))) return;
      const image = new Image();
      image.onload = () => {
        if (token === revision) section.style.setProperty('--hero-image', `url("${image.src}")`);
      };
      image.src = 'website/assets/' + path;
    });
  }
  function section(id, title = ui.sections[id], className = '') {
    const outer = el('section', 'section ' + className);
    outer.id = id;
    const inner = el('div', 'wrap');
    const heading = el('h2', 'section-label', tr(title));
    heading.id = id + '-heading';
    outer.setAttribute('aria-labelledby', heading.id);
    inner.append(heading);
    outer.append(inner);
    insertSection(outer);
    return inner;
  }
  function groups(records, className, renderItem) {
    const grid = el('div', className);
    for (const item of records) grid.append(renderItem(item));
    return grid;
  }
  function renderHero() {
    const hero = el('section', 'hero');
    hero.id = 'home';
    photoBackground(hero);
    const title = el('h1', '', tr(ui.name));
    const logo = getAsset('logo');
    if (logo.path) {
      const token = revision;
      void readManifest.then(list => {
        if (token !== revision || (list && !list.has(logo.path))) return;
        const img = new Image();
        img.alt = logo.alt;
        img.onload = () => {
          if (token === revision) {
            title.classList.add('has-logo');
            title.replaceChildren(img);
          }
        };
        img.src = 'website/assets/' + logo.path;
      });
    }
    const text = append(el('div', 'hero-text'),
      title, el('p', 'hero-subtitle', tr(c.hero.subtitle)), el('p', 'chapter', tr(ui.chapter)),
      el('h2', 'hero-line', tr(c.contribution.title)), el('p', 'hero-blurb', tr(c.contribution.text)),
      append(el('div', 'button-row'), link(tr(ui.play), playUrl, 'button primary'),
        link(tr(ui.explore), '#game', 'button outlined')),
      el('p', 'hero-meta', tr(c.hero.details)));
    hero.append(append(el('div', 'wrap hero-inner'), text));
    insertSection(hero);
  }
  function renderAbout() {
    const inner = section('game');
    const copy = paragraphs(append(el('div', 'copy'), el('h3', 'display', tr(c.contribution.title)),
      el('p', '', tr(c.contribution.text))), c.about.copy);
    inner.append(append(el('div', 'split about-split'), copy,
      append(el('div', 'asset-column'), figure('story'), figure('characters'))));
  }
  function renderMindfulness() {
    const inner = section('mindfulness', ui.sections.mindfulness, 'sage');
    inner.append(el('h3', 'display', tr(c.mindfulness.title)));
    inner.append(groups(c.mindfulness.items, 'strategies', item => {
      const article = append(el('article', 'strategy'),
        el('h4', 'strategy-name', tr(item.name)), el('p', 'strategy-term', tr(item.term)));
      return append(paragraphs(article, item.copy), figure(item.media));
    }));
    const theory = el('ul', 'research-implications');
    for (const point of c.mindfulness.theory) theory.append(el('li', '', tr(point)));
    inner.append(el('p', 'reading-note', tr(c.mindfulness.note)), figure('gameLoop'),
      append(el('aside', 'thin-note'), el('h4', '', tr(c.mindfulness.theoryTitle)), theory));
  }
  function renderGameplay() {
    const inner = section('gameplay');
    inner.append(groups(c.gameplay, 'gameplay-list', item => append(el('article', 'gameplay-item'),
      figure(item.media), el('h3', '', tr(item.title)), el('p', '', tr(item.copy)))));
  }
  function renderDevelopment() {
    const inner = section('development', ui.sections.development, 'sage');
    const timeline = el('ol', 'timeline');
    for (const [title, copy] of c.development.stages) {
      timeline.append(append(el('li'), el('h3', '', tr(title)), el('p', '', tr(copy))));
    }
    const panel = append(el('div', 'development-layout'), el('p', 'lead development-lead', tr(c.development.summary)), timeline);
    inner.append(panel, append(el('div', 'asset-pair'), figure('early'), figure('final')));
    const iteration = c.development.iteration;
    const comparison = groups(iteration.stages, 'iteration-comparison', stage =>
      append(el('div'), el('h4', '', tr(stage.label)), el('p', '', tr(stage.copy))));
    const steps = el('ol', 'iteration-steps');
    for (const step of iteration.steps) steps.append(el('li', '', tr(step)));
    inner.append(append(el('article', 'iteration'), el('h3', '', tr(iteration.title)), comparison,
      el('h4', '', tr(iteration.example)), steps, el('p', 'reading-note', tr(iteration.note))));
  }
  function renderTechnical() {
    const inner = section('technical');
    const stack = el('ul', 'tech-list');
    for (const item of c.technical.stack) stack.append(el('li', '', item));
    const copy = paragraphs(append(el('div', 'copy'), el('h3', 'display', tr(c.technical.title))), c.technical.copy);
    copy.append(stack);
    inner.append(append(el('div', 'split tech-split'), copy, figure('architecture')),
      append(el('aside', 'thin-note'), el('h4', '', tr(c.technical.aiTitle)), el('p', '', tr(c.technical.ai))));
  }
  function researchMetrics(entries) {
    const list = el('dl', 'research-metrics');
    for (const [en, zh, value] of entries) {
      list.append(append(el('div'), el('dt', '', tr([en, zh])), el('dd', '', tr(value))));
    }
    return list;
  }
  function researchTable(data) {
    const table = el('table', 'research-table');
    table.append(el('caption', '', tr(data.title)));
    const header = el('tr');
    for (const col of data.columns) {
      const cell = el('th', '', tr(col));
      cell.scope = 'col';
      header.append(cell);
    }
    const body = el('tbody');
    for (const values of data.rows) {
      const row = el('tr');
      values.forEach((value, i) => {
        const cell = el(i === 0 ? 'th' : 'td', '', tr(value));
        if (i === 0) cell.scope = 'row';
        row.append(cell);
      });
      body.append(row);
    }
    table.append(append(el('thead'), header), body);
    return table;
  }
  function renderResearch() {
    const inner = section('research', ui.sections.research, 'research');
    const r = c.research;
    inner.append(el('h3', 'display', tr(r.title)), el('h4', 'research-subheading', tr(r.objective)),
      el('p', 'lead', tr(r.intro)));
    const flow = el('ol', 'research-flow');
    for (const step of r.steps) flow.append(el('li', '', tr(step)));
    inner.append(append(el('div', 'research-method'),
      el('h4', '', tr(r.design)), el('p', '', tr(r.method)), el('p', '', tr(r.platform)),
      el('h4', 'research-procedure', tr(r.procedure)), flow, el('p', '', tr(r.timing)), figure('studyProcedure')));
    inner.append(el('h4', 'research-subheading', tr(r.participants)),
      researchMetrics(r.sampleFlow), el('p', 'research-note', tr(r.sampleDetail)),
      el('h4', 'research-subheading research-findings', tr(r.findings)), el('p', 'research-note', tr(r.reviewNote)));
    inner.append(groups(r.questions, 'research-questions', item => {
      const article = el('article', 'research-question');
      const text = append(el('div', 'research-result-copy'), el('h5', '', item.id + ' — ' + tr(item.topic)),
        el('p', 'sample', tr(r.sampleLabel) + ' · ' + tr(item.sample)), researchMetrics(item.highlights),
        el('p', '', tr(item.finding)));
      for (const note of item.notes || []) text.append(el('p', 'research-note', tr(note)));
      if (item.media) article.append(append(el('div', 'research-result-split'), text, figure(item.media)));
      else article.append(text);
      const tables = groups(item.tables, 'research-tables', researchTable);
      if (item.openTable) article.append(tables);
      else article.append(append(el('details', 'research-details'), el('summary', '', tr(r.detailLabel)), tables));
      return article;
    }));
    const implications = el('ul', 'research-implications');
    for (const point of r.implications) implications.append(el('li', '', tr(point)));
    inner.append(append(el('aside', 'thin-note'), el('h4', '', tr(r.feedbackTitle)), el('p', '', tr(r.feedback))),
      append(el('section', 'thin-note'), el('h4', '', tr(r.reflectionTitle)),
        researchMetrics(r.reflectionMetrics), el('p', '', tr(r.reflectionNote))),
      append(el('aside', 'thin-note'), el('h4', '', tr(r.implicationTitle)), implications),
      append(el('aside', 'thin-note'), el('h4', '', tr(r.limitTitle)), el('p', '', tr(r.limits))),
      append(el('aside', 'thin-note'), el('h4', '', tr(r.conclusionTitle)), el('p', '', tr(r.conclusion))));
    const future = groups(r.future, 'future-directions', ([title, copy]) =>
      append(el('div'), el('h5', '', tr(title)), el('p', '', tr(copy))));
    inner.append(append(el('section', 'thin-note'), el('h4', '', tr(r.futureTitle)), future));
    const references = el('ol', 'reference-list');
    for (const [citation, doi] of r.references) {
      const entry = el('li', '', citation);
      if (doi) entry.append(' ', link('doi:' + doi, 'https://doi.org/' + doi));
      references.append(entry);
    }
    inner.append(append(el('details', 'research-details research-references'),
      el('summary', '', tr(r.referenceTitle)), references));
  }
  function contributionList(items) {
    const list = el('ul', 'contributions');
    for (const item of items) list.append(el('li', '', tr(item)));
    return list;
  }
  function renderTeam() {
    const inner = section('team');
    const team = c.team;
    const copy = append(el('div', 'copy'), el('h3', 'display', tr(team.title)), el('p', '', tr(team.intro)),
      el('p', 'team-course', project.courseCode + ' — ' + tr(project.course)), el('p', 'institution', tr(project.institution)));
    const members = groups(team.members, 'members', member => {
      const avatar = append(el('div', 'member-avatar'), el('span', 'initials', member.initials));
      avatar.setAttribute('aria-hidden', 'true');
      const envelope = el('span', '', '✉');
      envelope.setAttribute('aria-hidden', 'true');
      const email = link(member.email, 'mailto:' + member.email, 'member-email');
      email.prepend(envelope, ' ');
      return append(el('article', 'member'), avatar, el('h4', '', tr(member.name)),
        el('p', 'member-role', tr(member.role)), email, contributionList(member.contributions));
    });
    const details = [ui.name, project.team + ' (' + project.group + ')', project.courseCode,
      project.course, project.instructor, project.institution, project.academicYear];
    const courseInfo = researchMetrics(team.projectLabels.map((label, i) => [...label, details[i]]));
    courseInfo.classList.add('project-details');
    inner.append(copy, members, append(el('div', 'joint-contributions'),
      el('h4', '', tr(team.jointTitle)), contributionList(team.joint), el('p', 'reading-note', tr(team.summary))),
      append(el('section', 'thin-note'), el('h4', '', tr(team.projectTitle)), courseInfo));
  }
  function videoUrl(path, version) {
    if (!path) return '';
    const url = new URL(path, current);
    if (!['http:', 'https:', 'file:'].includes(url.protocol)) return '';
    if (version && url.origin === current.origin) url.searchParams.set('v', version);
    return url.href;
  }
  function createDemonstration(section, inner, intro) {
    const config = c.video;
    const source = videoUrl(config.file, config.version);
    const poster = videoUrl(config.cover, config.version);
    const fallbackUrl = videoUrl(config.fallbackUrl);
    const title = el('h4', 'video-title');
    title.id = 'demonstration-heading';
    const description = el('p', 'video-description');
    const facts = el('ul', 'video-facts');
    const box = append(el('article', 'video-block'), title, description, facts);
    box.setAttribute('aria-labelledby', title.id);
    const player = el('video', 'video-player');
    player.controls = true;
    player.playsInline = true;
    player.preload = 'none';
    player.hidden = true;
    player.setAttribute('aria-labelledby', title.id);
    if (poster) player.poster = poster;
    const fallback = link('', fallbackUrl || source);
    fallback.target = '_blank';
    fallback.rel = 'noopener noreferrer';
    const warning = el('p', 'video-failure');
    warning.hidden = true;
    warning.setAttribute('role', 'status');
    const message = el('span');
    warning.append(message, ' ', fallback);
    const cover = el('img');
    cover.alt = '';
    if (poster) {
      cover.loading = 'lazy';
      cover.src = poster;
      cover.addEventListener('error', () => { cover.hidden = true; }, {once: true});
    } else cover.hidden = true;
    const play = press('', 'button primary video-trigger', () => {
      previewBox.hidden = true;
      player.hidden = false;
      player.src = source;
      player.focus({preventScroll: true});
      player.play().catch(error => {
        if (error.name !== 'AbortError') warning.hidden = false;
      });
    });
    const previewBox = append(el('div', 'video-preview'), cover, play);
    player.addEventListener('error', () => { warning.hidden = false; });
    player.addEventListener('playing', () => { warning.hidden = true; });
    const direct = fallback.cloneNode();
    direct.className = 'button outlined';
    if (source) box.append(append(el('div', 'video-stage'), player, previewBox), warning);
    else if (fallbackUrl) box.append(direct);
    else box.hidden = true;
    inner.append(box);
    return {section, intro, title, description, facts, play, message, fallback, direct};
  }
  function renderClosing() {
    if (!demonstration) {
      const inner = section('play', ui.sections.play, 'closing');
      const intro = el('div', 'play-intro');
      inner.append(intro);
      demonstration = createDemonstration(inner.parentElement, inner, intro);
    }
    const {section: region, intro, title, description, facts, play, message, fallback, direct} = demonstration;
    region.querySelector('.section-label').textContent = tr(ui.sections.play);
    intro.replaceChildren(el('p', 'hero-kicker', tr(c.closing.line)), el('h3', 'display', tr(c.closing.title)),
      el('p', 'closing-chapter', tr(ui.chapter)), el('p', 'hero-meta', tr(c.closing.details)),
      link(tr(ui.play), playUrl, 'button primary'), el('p', 'closing-note', tr(c.closing.note)));
    const config = c.video;
    title.textContent = tr(config.title);
    description.textContent = tr(config.description);
    facts.replaceChildren(...[config.duration, config.language, config.resolution, config.audio]
      .map(text => el('li', '', tr(text))));
    play.textContent = tr(config.play);
    message.textContent = tr(config.failure);
    fallback.textContent = direct.textContent = tr(config.open);
  }
  function renderFooter() {
    const info = append(el('div'),
      el('p', 'footer-brand', tr(ui.name) + ' — ' + project.team),
      el('p', '', project.courseCode + ' — ' + tr(project.course)),
      el('p', '', project.instructor + ' · ' + tr(project.institution)), el('p', '', tr(c.footer.version)));
    const actions = append(el('div', 'footer-links'), link(tr(ui.top), '#home'), link(tr(ui.play), playUrl));
    footer.replaceChildren(append(el('div', 'wrap footer-inner'), info, actions, el('p', 'footer-note', tr(c.footer.note))));
  }

  function render(languageFocus = false) {
    revision++;
    document.documentElement.lang = language ? 'zh-Hans' : 'en';
    document.title = tr(ui.name) + ' | ' + project.team;
    if (viewer.open) viewer.close();
    renderNav(languageFocus);
    for (const child of [...main.children]) {
      if (child !== demonstration?.section) child.remove();
    }
    if (preview) insertSection(append(el('section', 'preview-banner'),
      append(el('div', 'wrap'), el('strong', '', tr(ui.preview)), figure('background'), figure('logo'))));
    renderHero();
    renderAbout();
    renderMindfulness();
    renderGameplay();
    renderDevelopment();
    renderTechnical();
    renderResearch();
    renderTeam();
    renderClosing();
    renderFooter();
  }
  render();
  if (location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) requestAnimationFrame(() => target.scrollIntoView());
  }
})();

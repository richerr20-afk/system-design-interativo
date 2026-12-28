import './style.css';
import { TRACKS, LESSONS, CHEATS } from './data.js';
import { createTerminal, ATTACKER_IP } from './terminal.js';

const $ = (s, el = document) => el.querySelector(s);
const state = {
  tab: 'aprender', track: 'sd', lessonId: 'sd1', selNode: null,
  done: JSON.parse(localStorage.getItem('sdi-done') || '{}'),
  quiz: {}, sliderVal: null, labMsg: '',
};
const term = createTerminal();
let termLines = ['Linux servidor 6.8.0 — terminal simulado. Digite "help" ou toque numa tarefa abaixo.'];
const save = () => localStorage.setItem('sdi-done', JSON.stringify(state.done));
const lesson = () => LESSONS.find(l => l.id === state.lessonId);
const fmt = n => Math.round(n).toLocaleString('pt-BR');

function metrics(l, v) {
  if (!l.slider) return [];
  const u = l.slider.unit;
  if (u.includes('%')) return [[fmt(v) + '%', 'HIT no cache'], [fmt(100 - v) + '%', 'chega ao banco'], [fmt(10000 * (100 - v) / 100), 'leituras/s no banco']];
  if (u === 'servidores') return [[fmt(v), 'servidores'], [fmt(v * 2000), 'req/s de capacidade'], [v === 1 ? '⚠️ ponto único' : '✓ redundante', 'se um cair']];
  if (u === 'MB') return [[fmt(v) + ' MB', 'arquivo'], [(v * 8 / 100).toFixed(1) + 's', 'baixando de longe (100 Mbps)'], [(v * 8 / 800).toFixed(2) + 's', 'da CDN perto (800 Mbps)']];
  if (u.includes('linhas') || u.includes('registros')) return [[fmt(v), u], [(v / 2000000).toFixed(1) + 's', 'full scan sem índice'], ['~2ms', 'com índice']];
  const perSec = u.includes('/dia') ? v * 10 / 86400 : v;
  const servers = Math.max(1, Math.ceil(perSec * 5 / 2000));
  return [[fmt(perSec) + '/s', 'requisições (média)'], [fmt(perSec * 5) + '/s', 'no pico (5×)'], [servers + (servers === 1 ? ' servidor' : ' servidores'), 'para aguentar o pico']];
}

function stageHTML(l) {
  const byId = Object.fromEntries(l.nodes.map(n => [n.id, n]));
  const edges = l.edges.map(([a, b, label], i) => {
    const A = byId[a], B = byId[b];
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 - 4;
    const hot = state.selNode && (a === state.selNode || b === state.selNode);
    const dim = state.selNode && !hot;
    return `<path class="edge ${hot ? 'hot' : ''} ${dim ? 'dim' : ''}" data-edge="${i}" d="M ${A.x * 10} ${A.y * 4.2} Q ${mx * 10} ${my * 4.2} ${B.x * 10} ${B.y * 4.2}" marker-end="url(#arrow)"/>
      ${label ? `<text class="elabel" x="${mx * 10}" y="${my * 4.2 - 4}" text-anchor="middle">${label}</text>` : ''}
      <circle class="pulse" r="5"><animateMotion dur="${2 + (i % 3) * 0.7}s" repeatCount="indefinite" path="M ${A.x * 10} ${A.y * 4.2} Q ${mx * 10} ${my * 4.2} ${B.x * 10} ${B.y * 4.2}"/></circle>`;
  }).join('');
  const nodes = l.nodes.map(n => `
    <button class="node ${state.selNode === n.id ? 'sel' : ''} ${state.selNode && state.selNode !== n.id && !l.edges.some(e => e.includes(state.selNode) && e.includes(n.id)) ? 'dim' : ''}"
      data-node="${n.id}" style="left:${n.x}%;top:${n.y}%;background:${n.color}">
      <span class="ic">${n.icon}</span>${n.label}</button>`).join('');
  const sel = byId[state.selNode] || l.nodes[0];
  return `<section class="card stage">
    <div class="stagehead"><h2>🔗 Fluxo vivo — toque num nó</h2>
      <button class="flowbtn" id="runFlow">▶ Ver o fluxo</button></div>
    <div class="canvas" id="canvas">
      <svg viewBox="0 0 1000 420" preserveAspectRatio="none">
        <defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6 Z" fill="#141414"/></marker></defs>
        ${edges}</svg>${nodes}
    </div>
    <div class="nodedesc"><b>${sel.icon} ${sel.label}</b><br>${sel.desc}</div>
  </section>`;
}

function terminalHTML(l) {
  return `<div class="chips">${(l.tasks || []).map(t => `<button class="chip" data-cmd="${t}">$ ${t}</button>`).join('')}</div>
  <section class="term">
    <div class="bar"><i style="background:#ffadad"></i><i style="background:#fdffb6"></i><i style="background:#b7e4c7"></i></div>
    <div class="termout" id="termOut">${termLines.join('\n')}</div>
    <form class="termin" id="termForm"><span>${term.prompt()}</span>
      <input id="termInput" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="digite um comando e Enter…" /></form>
  </section>
  ${l.lab ? `<section class="card lab"><h2>🎯 Feche o caso</h2>
    <p>Qual é o IP do invasor? Investigue no terminal acima e responda:</p>
    <div class="labrow"><input id="labInput" placeholder="ex.: 203.0.113.10" inputmode="decimal" />
    <button id="labBtn">Verificar</button></div><p id="labMsg"><b>${state.labMsg}</b></p></section>` : ''}`;
}

function lessonHTML(l) {
  const idx = LESSONS.filter(x => x.track === l.track).findIndex(x => x.id === l.id);
  const siblings = LESSONS.filter(x => x.track === l.track);
  const q = state.quiz[l.id];
  const val = state.sliderVal ?? l.slider?.def;
  return `
  <section class="card hero"><small><b>${l.mod}</b> · Lição ${idx + 1} de ${siblings.length} ${state.done[l.id] ? '· ✅ concluída' : ''}</small>
    <h1>${l.title}</h1><p>${l.sub}</p></section>
  <section class="card idea"><b>💡 A ideia</b>${l.idea}<br><br>🎯 <i>${l.analogy}</i></section>
  ${stageHTML(l)}
  ${l.terminal ? terminalHTML(l) : ''}
  ${l.slider ? `<section class="card sim"><h2>🎚️ Simulação</h2>
    <label><b>${l.slider.label}:</b> <span id="simVal">${fmt(val)} ${l.slider.unit}</span></label>
    <input type="range" id="simRange" min="${l.slider.min}" max="${l.slider.max}" value="${val}" step="${Math.max(1, Math.round((l.slider.max - l.slider.min) / 100))}" />
    <div class="metrics" id="simMetrics">${metrics(l, val).map(m => `<div class="metric"><b>${m[0]}</b><span>${m[1]}</span></div>`).join('')}</div></section>` : ''}
  <section class="card quiz"><h2>🧠 Quiz rápido</h2><p><b>${l.quiz.q}</b></p>
    ${l.quiz.opts.map((o, i) => `<button class="opt ${q !== undefined ? (i === l.quiz.a ? 'right' : i === q ? 'wrong' : '') : ''}" data-opt="${i}">${'ABCD'[i]}) ${o}</button>`).join('')}
    ${q !== undefined ? `<div class="why">${q === l.quiz.a ? '✅ Isso aí!' : '❌ Quase!'} ${l.quiz.why}</div>` : ''}
  </section>
  <div class="navrow">
    <button id="prevBtn" ${idx === 0 ? 'disabled style="opacity:.4"' : ''}>← Anterior</button>
    <button class="next" id="nextBtn">${idx === siblings.length - 1 ? '🏁 Concluir trilha' : 'Próxima lição →'}</button>
  </div>`;
}

function render() {
  const l = lesson();
  const trackLessons = LESSONS.filter(x => x.track === state.track);
  const doneCount = LESSONS.filter(x => state.done[x.id]).length;
  const mods = [...new Set(trackLessons.map(x => x.mod))];
  let main = '';
  if (state.tab === 'aprender') main = lessonHTML(l);
  else if (state.tab === 'praticar') main = `<section class="card hero"><h1>🏋️ Praticar</h1><p>Desafios rápidos das duas trilhas. Toque para ir à lição.</p></section>
    <div class="grid">${LESSONS.map(x => `<button class="card cheat" data-goto="${x.id}" style="text-align:left"><b>${x.track === 'sd' ? '🏗️' : '🕵️'} ${x.title}</b>${x.quiz.q}<br><br>${state.done[x.id] ? '✅ concluída' : '▶ fazer agora'}</button>`).join('')}</div>`;
  else if (state.tab === 'lab') main = lessonHTML(LESSONS.find(x => x.id === 'sd12'));
  else main = `<section class="card hero"><h1>📌 Colinhas</h1><p>O essencial para revisar em 2 minutos.</p></section>
    <div class="grid">${CHEATS.map(c => `<div class="card cheat"><b>${c[0]}</b>${c[1]}</div>`).join('')}</div>`;

  $('#app').innerHTML = `
  <header><div class="hrow">
    <div class="logo">System Design <span>Interativo</span></div>
    <button class="menuBtn" id="menuBtn">☰ Lições</button>
    <div class="brand">Richard Soares · ${doneCount}/${LESSONS.length} lições ✓</div></div>
    <nav class="tabs">${[['aprender','📚 Aprender'],['praticar','🏋️ Praticar'],['lab','🧪 Design Lab'],['colinhas','📌 Colinhas']]
      .map(([id, label]) => `<button class="tab ${state.tab === id ? 'on' : ''}" data-tab="${id}">${label}</button>`).join('')}</nav>
  </header>
  <div class="wrap">
    <aside class="card" id="sidebar">
      ${TRACKS.map(t => `<button class="trackbtn ${state.track === t.id ? 'on' : ''}" data-track="${t.id}">${t.emoji} ${t.name}<small>${t.tag}</small></button>`).join('')}
      <div class="progress"><i style="width:${doneCount / LESSONS.length * 100}%"></i></div>
      <small><b>${doneCount} de ${LESSONS.length} lições concluídas</b></small>
      ${mods.map(m => `<div class="mod">📁 ${m}</div>` + trackLessons.filter(x => x.mod === m)
        .map(x => `<button class="lessonbtn ${x.id === state.lessonId && state.tab === 'aprender' ? 'on' : ''}" data-lesson="${x.id}">${x.title}<span class="done">${state.done[x.id] ? '✅' : ''}</span></button>`).join('')).join('')}
    </aside>
    <main>${main}</main>
  </div>
  <footer>Feito para aprender vendo o fluxo · Richard Soares</footer>`;
  bind(l);
}

function runFlow(l) {
  const order = [];
  const seen = new Set();
  const walk = id => { if (seen.has(id)) return; seen.add(id); order.push(id); l.edges.filter(e => e[0] === id).forEach(e => walk(e[1])); };
  walk(l.nodes[0].id);
  l.nodes.forEach(n => { if (!seen.has(n.id)) order.push(n.id); });
  order.forEach((id, i) => setTimeout(() => {
    document.querySelectorAll('.node').forEach(el => el.classList.toggle('run', el.dataset.node === id));
    state.selNode = id;
    const sel = l.nodes.find(n => n.id === id);
    const desc = $('.nodedesc'); if (desc && sel) desc.innerHTML = `<b>${sel.icon} ${sel.label}</b><br>${sel.desc}`;
    if (i === order.length - 1) setTimeout(render, 900);
  }, i * 850));
}

function bind(l) {
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { state.tab = b.dataset.tab; render(); window.scrollTo(0, 0); });
  document.querySelectorAll('[data-track]').forEach(b => b.onclick = () => {
    state.track = b.dataset.track; state.tab = 'aprender';
    state.lessonId = LESSONS.find(x => x.track === state.track).id; state.selNode = null; state.sliderVal = null; render();
  });
  const go = id => { const x = LESSONS.find(y => y.id === id); state.track = x.track; state.lessonId = id; state.tab = 'aprender'; state.selNode = null; state.sliderVal = null; render(); window.scrollTo(0, 0); };
  document.querySelectorAll('[data-lesson]').forEach(b => b.onclick = () => go(b.dataset.lesson));
  document.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => go(b.dataset.goto));
  const menu = $('#menuBtn'); if (menu) menu.onclick = () => $('#sidebar').classList.toggle('open');
  document.querySelectorAll('.node').forEach(el => el.onclick = () => { state.selNode = el.dataset.node; render(); });
  const rf = $('#runFlow'); if (rf) rf.onclick = () => runFlow(state.tab === 'lab' ? LESSONS.find(x => x.id === 'sd12') : l);
  const range = $('#simRange');
  if (range) range.oninput = () => {
    state.sliderVal = +range.value;
    $('#simVal').textContent = `${fmt(state.sliderVal)} ${l.slider.unit}`;
    $('#simMetrics').innerHTML = metrics(l, state.sliderVal).map(m => `<div class="metric"><b>${m[0]}</b><span>${m[1]}</span></div>`).join('');
  };
  document.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
    state.quiz[l.id] = +b.dataset.opt;
    if (+b.dataset.opt === l.quiz.a) { state.done[l.id] = true; save(); }
    render();
  });
  const prev = $('#prevBtn'), next = $('#nextBtn');
  const siblings = LESSONS.filter(x => x.track === l.track);
  const idx = siblings.findIndex(x => x.id === l.id);
  if (prev) prev.onclick = () => idx > 0 && go(siblings[idx - 1].id);
  if (next) next.onclick = () => {
    state.done[l.id] = true; save();
    if (idx < siblings.length - 1) go(siblings[idx + 1].id); else render();
  };
  // terminal
  const form = $('#termForm');
  const exec = cmd => {
    termLines.push(`${term.prompt()} ${cmd}`);
    const out = term.run(cmd);
    if (out.includes('[CLEAR]')) termLines = []; else if (out) termLines.push(out);
    render();
    const outEl = $('#termOut'); if (outEl) outEl.scrollTop = outEl.scrollHeight;
    const inp = $('#termInput'); if (inp) inp.focus();
  };
  if (form) form.onsubmit = e => { e.preventDefault(); const v = $('#termInput').value; if (v.trim()) exec(v); };
  document.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => exec(b.dataset.cmd));
  const labBtn = $('#labBtn');
  if (labBtn) labBtn.onclick = () => {
    const v = $('#labInput').value.trim();
    if (v === ATTACKER_IP) {
      state.labMsg = `🎉 Caso fechado! ${ATTACKER_IP} fez 44 tentativas e entrou como root às 02:47. Próximos passos: bloquear o IP, trocar senhas, desativar login root por SSH e ativar chave + fail2ban.`;
      state.done[l.id] = true; save();
    } else state.labMsg = '❌ Esse não é o invasor. Dica: grep Failed no auth.log e veja qual IP mais se repete.';
    render();
  };
}
render();

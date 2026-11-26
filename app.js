'use strict';
/* ShepherdDesk — privacy-safe AI ministry operations assistant (demo).
   All data below is synthetic. Triage is a transparent keyword model that
   runs locally; every outgoing message requires human approval. */

const CATEGORY_RULES = [
  { cat: 'grief',     words: ['passed away','died','loss','grief','funeral','mourning','widow'] },
  { cat: 'health',    words: ['surgery','hospital','sick','ill','cancer','recovery','healing','pain','diagnosis'] },
  { cat: 'family',    words: ['daughter','son','husband','wife','marriage','children','family','baby','pregnant'] },
  { cat: 'gratitude', words: ['thank','grateful','blessing','praise','answered','joy'] },
  { cat: 'guidance',  words: ['decision','job','direction','wisdom','guidance','future','move','career'] },
];
const URGENT_WORDS = ['urgent','emergency','hospital','surgery tomorrow','passed away','funeral','critical','tonight'];

const REPLIES = {
  health:   'Thank you for trusting us with this. We are praying for healing, strength, and peace for you and your family. A member of our care team will check in soon — you are not alone in this.',
  family:   'Thank you for sharing this with us. We are holding your family in prayer and asking for wisdom and gentleness in every conversation. Please let us know how we can support you practically.',
  grief:    'We are so sorry for your loss. Please know that our church family grieves with you and is praying for comfort in the days ahead. A pastor will reach out personally — take all the time you need.',
  gratitude:'What a joy to hear this! Thank you for sharing your good news with us. We are celebrating with you and giving thanks together.',
  guidance: 'Thank you for asking us to pray with you. We are praying for clear wisdom and peace as you weigh this decision. If it would help, a pastor would be glad to talk and pray with you in person.',
};

let requests = [
  { id:1, name:'Sarah M.', anon:false, text:'Please pray for my mother — she has surgery tomorrow morning and we are anxious about the results.', status:'pending' },
  { id:2, name:'', anon:true, text:'My husband passed away last week. I feel lost and could use prayer and maybe a visit.', status:'pending' },
  { id:3, name:'David K.', anon:false, text:'Grateful to share: our baby daughter arrived safely! Thank you for all the prayers.', status:'pending' },
  { id:4, name:'Ruth A.', anon:false, text:'Praying for wisdom about a job decision — I have an offer in another city and need guidance.', status:'pending' },
  { id:5, name:'', anon:true, text:'Please pray for our marriage. Things have been hard with the children lately.', status:'pending' },
];
let nextId = 6;

function triage(text){
  const t = text.toLowerCase();
  let cat = 'guidance';
  for (const rule of CATEGORY_RULES){
    if (rule.words.some(w => t.includes(w))){ cat = rule.cat; break; }
  }
  const urgent = URGENT_WORDS.some(w => t.includes(w)) || cat === 'grief';
  return { cat, urgent };
}

function displayName(r){
  const hide = document.getElementById('anon-toggle').checked;
  if (r.anon) return 'Anonymous';
  if (hide) return 'Name hidden';
  return r.name || 'Anonymous';
}

function renderInbox(){
  const filter = document.getElementById('filter-cat').value;
  const list = document.getElementById('inbox-list');
  list.innerHTML = '';
  requests.forEach(r => {
    const t = triage(r.text);
    if (filter !== 'all' && t.cat !== filter) return;
    const card = document.createElement('article');
    card.className = 'request-card' + (t.urgent ? ' urgent' : '');
    const draft = REPLIES[t.cat];
    card.innerHTML = `
      <div class="meta">
        <strong>${displayName(r)}</strong>
        <span class="chip">AI category: ${t.cat}</span>
        ${t.urgent ? '<span class="chip urgent">⚠ Urgent — pastor follow-up</span>' : ''}
        ${r.status === 'sent' ? '<span class="chip sent">✓ Reply approved &amp; sent (demo)</span>' : ''}
      </div>
      <p class="req-text">“${r.text}”</p>
      <label>Suggested reply draft — edit freely, a human must approve:</label>
      <div class="draft-box"><textarea rows="3" id="draft-${r.id}" ${r.status==='sent'?'disabled':''}>${draft}</textarea></div>
      <div class="actions">
        <button class="btn primary" data-approve="${r.id}" ${r.status==='sent'?'disabled':''}>Approve &amp; send</button>
        <button class="btn" data-dismiss="${r.id}" ${r.status==='sent'?'disabled':''}>Dismiss draft</button>
      </div>`;
    list.appendChild(card);
  });
  list.querySelectorAll('[data-approve]').forEach(b => b.addEventListener('click', () => {
    const r = requests.find(x => x.id == b.dataset.approve);
    r.status = 'sent'; renderInbox(); renderFollowups();
  }));
  list.querySelectorAll('[data-dismiss]').forEach(b => b.addEventListener('click', () => {
    requests = requests.filter(x => x.id != b.dataset.dismiss);
    renderInbox(); renderFollowups();
  }));
}

/* ---- Scheduler ---- */
const VOLUNTEERS = ['Anna','Ben','Clara','Daniel','Esther','Felix','Grace','Henry'];
const ROLES = ['Welcome team','Worship','Kids ministry','Tech & sound'];
let assignments = { 'Welcome team':'Anna', 'Worship':'', 'Kids ministry':'Clara', 'Tech & sound':'Anna' };

function renderScheduler(){
  const grid = document.getElementById('schedule-grid');
  grid.innerHTML = '';
  ROLES.forEach(role => {
    const card = document.createElement('div');
    card.className = 'role-card';
    const opts = ['<option value="">— unfilled —</option>']
      .concat(VOLUNTEERS.map(v => `<option ${assignments[role]===v?'selected':''}>${v}</option>`)).join('');
    card.innerHTML = `<h3>${role}</h3><select data-role="${role}">${opts}</select>`;
    grid.appendChild(card);
  });
  grid.querySelectorAll('select').forEach(s => s.addEventListener('change', () => {
    assignments[s.dataset.role] = s.value; renderScheduler();
  }));
  const counts = {};
  Object.values(assignments).forEach(v => { if (v) counts[v] = (counts[v]||0)+1; });
  const alerts = [];
  Object.entries(counts).forEach(([v,c]) => { if (c > 1) alerts.push(`⚠ ${v} is double-booked in ${c} roles this Sunday.`); });
  ROLES.forEach(r => { if (!assignments[r]) alerts.push(`⚠ ${r} still needs a volunteer.`); });
  document.getElementById('schedule-alerts').innerHTML = alerts.length
    ? alerts.map(a => `<div class="alert warn">${a}</div>`).join('')
    : '<div class="alert ok">✓ Every role is filled with no conflicts. Thank you, team!</div>';
}

document.getElementById('auto-assign').addEventListener('click', () => {
  const used = new Set(Object.values(assignments).filter(Boolean));
  ROLES.forEach(r => {
    if (!assignments[r]){
      const free = VOLUNTEERS.find(v => !used.has(v));
      if (free){ assignments[r] = free; used.add(free); }
    }
  });
  // resolve double-bookings by keeping the first role only
  const seen = new Set();
  ROLES.forEach(r => {
    const v = assignments[r];
    if (v && seen.has(v)){
      const free = VOLUNTEERS.find(x => !used.has(x));
      assignments[r] = free || ''; if (free) used.add(free);
    } else if (v) seen.add(v);
  });
  renderScheduler();
});

/* ---- Announcement composer ---- */
const TONES = {
  warm:    { open:'Dear church family,', close:'We look forward to seeing you there — all are warmly welcome.' },
  joyful:  { open:'Great news, church family!', close:'Come ready to celebrate — bring a friend!' },
  gentle:  { open:'A gentle invitation for our church family:', close:'We would love to share this time with you.' },
  concise: { open:'Announcement:', close:'See you Sunday.' },
};
document.getElementById('ann-generate').addEventListener('click', () => {
  const lines = document.getElementById('ann-input').value.split('\n').map(s => s.trim()).filter(Boolean);
  const tone = TONES[document.getElementById('ann-tone').value];
  const body = lines.map(l => '• ' + l.charAt(0).toUpperCase() + l.slice(1)).join('\n');
  const out = document.getElementById('ann-output');
  out.textContent = `${tone.open}\n\n${body}\n\n${tone.close}`;
  out.hidden = false;
  document.getElementById('ann-copy').hidden = false;
});
document.getElementById('ann-copy').addEventListener('click', () => {
  navigator.clipboard && navigator.clipboard.writeText(document.getElementById('ann-output').textContent);
});

/* ---- Follow-ups ---- */
const doneFollowups = new Set();
function followupItems(){
  return requests.map(r => {
    const t = triage(r.text);
    let action = 'Send an encouraging message this week';
    if (t.cat === 'grief') action = 'Pastor visit or call within 48 hours';
    else if (t.urgent) action = 'Call today to check in';
    else if (t.cat === 'health') action = 'Check in after the appointment';
    else if (t.cat === 'gratitude') action = 'Celebrate together on Sunday';
    return { id:r.id, who:displayName(r), action, urgent:t.urgent };
  });
}
function renderFollowups(){
  const items = followupItems();
  document.getElementById('followup-count').textContent = items.filter(i => !doneFollowups.has(i.id)).length;
  const list = document.getElementById('followup-list');
  list.innerHTML = items.length ? '' : '<p>No follow-ups right now.</p>';
  items.forEach(i => {
    const row = document.createElement('div');
    row.className = 'followup' + (doneFollowups.has(i.id) ? ' done' : '');
    row.innerHTML = `<div><strong>${i.action}</strong> — ${i.who} ${i.urgent ? '<span class="chip urgent">urgent</span>' : ''}</div>
      <button class="btn" data-done="${i.id}">${doneFollowups.has(i.id) ? 'Undo' : 'Mark done'}</button>`;
    list.appendChild(row);
  });
  list.querySelectorAll('[data-done]').forEach(b => b.addEventListener('click', () => {
    const id = Number(b.dataset.done);
    doneFollowups.has(id) ? doneFollowups.delete(id) : doneFollowups.add(id);
    renderFollowups();
  }));
}

/* ---- Tabs & forms ---- */
document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  tab.classList.add('active');
  document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
}));
document.getElementById('anon-toggle').addEventListener('change', () => { renderInbox(); renderFollowups(); });
document.getElementById('filter-cat').addEventListener('change', renderInbox);
document.getElementById('new-request').addEventListener('submit', e => {
  e.preventDefault();
  const text = document.getElementById('nr-text').value.trim();
  if (!text) return;
  requests.unshift({ id: nextId++, name: document.getElementById('nr-name').value.trim(),
    anon: document.getElementById('nr-anon').checked, text, status:'pending' });
  e.target.reset();
  renderInbox(); renderFollowups();
});

renderInbox(); renderScheduler(); renderFollowups();

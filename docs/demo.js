// NeoWeave AI public simulation.
// Illustrates engine behaviors that are verified by the private engine's automated tests.
// This file is a teaching simulation written for the showcase. It is not engine code.
'use strict';

function el(tag, attrs, children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  for (const child of [].concat(children || [])) {
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function pill(kind, text) {
  return el('span', { class: 'pill ' + kind, text: text });
}

function table(headers, rows) {
  const head = el('tr', {}, headers.map((h) => el('th', { text: h })));
  const body = rows.map((row) => el('tr', {}, row.map((cell) => el('td', {}, [cell]))));
  return el('table', {}, [el('thead', {}, [head]), el('tbody', {}, body)]);
}

function makeLog() {
  const box = el('div', { class: 'log', 'aria-live': 'polite' });
  let tick = 0;
  return {
    node: box,
    add(message) {
      tick += 1;
      box.prepend(el('div', {}, [el('span', { class: 't', text: 'step ' + tick }), message]));
    },
  };
}

function button(label, onclick, extra) {
  return el('button', Object.assign({ class: 'demo-btn', type: 'button', onclick: onclick }, extra || {}), [label]);
}

function frame(title, text, controls, stateNode, log) {
  const left = el('div', { class: 'demo-card' }, [
    el('span', { class: 'demo-label', text: 'SCENARIO' }),
    el('h3', { text: title }),
    el('p', { text: text }),
    el('div', { class: 'demo-actions' }, controls),
  ]);
  const right = el('div', { class: 'demo-card' }, [
    el('span', { class: 'demo-label', text: 'WHAT THE ENGINE DOES' }),
    stateNode,
    el('span', { class: 'demo-label', text: 'EVENT LOG', style: 'margin-top:16px' }),
    log.node,
  ]);
  return el('div', { class: 'demo-grid' }, [left, right]);
}

// 1. Verified publication -------------------------------------------------
function publicationScenario(root, restart) {
  const log = makeLog();
  const state = {
    version: 3,
    lines: [
      { id: 'L1', sku: 'BOLT-M8', qty: 500, eta: '2026-12-14' },
      { id: 'L2', sku: 'NUT-M8', qty: 500, eta: '2026-12-16' },
    ],
    trust: 'verified',
    incident: false,
  };
  const view = el('div', { class: 'state' });
  function render() {
    const trustPill = state.trust === 'verified' ? pill('ok', 'VERIFIED') : pill('warn', 'LAST ACCEPTED VERSION, DEGRADED TRUST');
    view.replaceChildren(
      el('div', { class: 'kv' }, [
        el('span', { text: 'Downstream readers see' }), el('span', {}, ['PO-1042, version ' + state.version + ' ', trustPill]),
        el('span', { text: 'Open incident' }), el('span', {}, [state.incident ? pill('bad', 'INCOMPLETE UPDATE REJECTED') : pill('ok', 'NONE')]),
      ]),
      table(['Line', 'SKU', 'Quantity', 'ETA'], state.lines.map((l) => [l.id, l.sku, String(l.qty), l.eta])),
    );
  }
  function completeUpdate() {
    const next = state.version + 1;
    log.add('Received PO-1042 version ' + next + ': header announces 2 lines, 2 lines present.');
    state.lines = state.lines.map((l, i) => (i === 0 ? Object.assign({}, l, { qty: l.qty + 100 }) : l));
    state.version = next;
    state.trust = 'verified';
    if (state.incident) log.add('Incident resolved: a complete, consistent version was accepted.');
    state.incident = false;
    log.add('Validated, then published as one immutable version. Readers switch from version ' + (next - 1) + ' to ' + next + ' in one step.');
    render();
  }
  function partialUpdate() {
    const next = state.version + 1;
    log.add('Received PO-1042 version ' + next + ': header announces 2 lines, only 1 line present.');
    log.add('Rejected: an incomplete document is never published. Readers keep version ' + state.version + '.');
    state.trust = 'degraded';
    state.incident = true;
    render();
  }
  function interrupted() {
    const next = state.version + 1;
    log.add('Received a complete version ' + next + '. Publication starts.');
    log.add('Crash after writing 1 of 2 lines. Readers still see version ' + state.version + ': nothing half-written is visible.');
    log.add('After restart, the interrupted attempt leaves no trace. Processing the update again publishes version ' + next + ' whole.');
    state.lines = state.lines.map((l, i) => (i === 1 ? Object.assign({}, l, { eta: '2026-12-18' }) : l));
    state.version = next;
    state.trust = 'verified';
    state.incident = false;
    render();
  }
  render();
  log.add('PO-1042 version 3 is published and verified.');
  root.replaceChildren(frame(
    'Verified publication',
    'Downstream systems only ever see complete, accepted versions of a purchase order. An incomplete update or a crash in the middle of publishing never exposes a mixed or partial document.',
    [
      button('ERP sends a complete update', completeUpdate),
      button('ERP sends an update with a missing line', partialUpdate),
      button('Crash in the middle of publishing', interrupted),
      button('Reset scenario', restart, { class: 'demo-btn reset' }),
    ],
    view, log,
  ));
}

// 2. Safe write-back --------------------------------------------------------
function writeBackScenario(root, restart) {
  const log = makeLog();
  const NEW_ETA = '2026-12-20';
  const state = { erpEta: '2026-12-16', applied: 0, status: 'idle', operation: null };
  const modeSelect = el('select', { 'aria-label': 'ERP behavior' }, [
    el('option', { value: 'ok', text: 'confirms normally' }),
    el('option', { value: 'lostAck', text: 'applies the change, but the confirmation is lost' }),
    el('option', { value: 'lostRequest', text: 'never receives the request' }),
    el('option', { value: 'reject', text: 'rejects the change' }),
  ]);
  const view = el('div', { class: 'state' });
  const labels = {
    idle: pill('info', 'NO REQUEST'),
    requested: pill('info', 'AWAITING APPROVAL'),
    approved: pill('info', 'APPROVED, READY TO SEND'),
    unknown: pill('warn', 'OUTCOME UNKNOWN'),
    confirmed: pill('ok', 'CONFIRMED, WRITTEN ONCE'),
    rejected: pill('bad', 'REJECTED, NO EFFECT'),
  };
  const btnRequest = button('1. Request an ETA change', request);
  const btnApprove = button('2. Approve the request', approve);
  const btnSend = button('3. Send to the ERP', send);
  const btnReconcile = button('4. Reconcile the unknown outcome', reconcile);
  const btnRetry = button('Retry immediately, without checking', retry);
  function render() {
    btnRequest.disabled = state.status !== 'idle';
    btnApprove.disabled = state.status !== 'requested';
    btnSend.disabled = state.status !== 'approved';
    btnReconcile.disabled = state.status !== 'unknown';
    btnRetry.disabled = state.status !== 'unknown';
    view.replaceChildren(el('div', { class: 'kv' }, [
      el('span', { text: 'Request status' }), el('span', {}, [labels[state.status]]),
      el('span', { text: 'ERP: line L2 ETA' }), el('span', { text: state.erpEta }),
      el('span', { text: 'ERP: times the change was applied' }), el('span', { text: String(state.applied) }),
    ]));
  }
  function request() {
    state.status = 'requested';
    state.operation = 'op-7f3a';
    log.add('Change requested: PO-1042 line L2, ETA 2026-12-16 to ' + NEW_ETA + ', based on version 4.');
    render();
  }
  function approve() {
    state.status = 'approved';
    log.add('Approved. The exact intent is recorded with operation id ' + state.operation + '. Nothing is sent without this record.');
    render();
  }
  function send() {
    const mode = modeSelect.value;
    log.add('Sent to the ERP with operation id ' + state.operation + '.');
    if (mode === 'reject') {
      state.status = 'rejected';
      log.add('ERP rejected the change. Recorded as rejected with no effect.');
    } else if (mode === 'ok') {
      state.applied += 1;
      state.erpEta = NEW_ETA;
      state.status = 'confirmed';
      log.add('ERP confirmed. Change applied once.');
    } else {
      if (mode === 'lostAck') {
        state.applied += 1;
        state.erpEta = NEW_ETA;
      }
      state.status = 'unknown';
      log.add('Timeout: no confirmation. The engine does not assume the write failed.');
    }
    render();
  }
  function reconcile() {
    log.add('Looking up operation ' + state.operation + ' in the ERP before doing anything else.');
    if (state.erpEta === NEW_ETA) {
      log.add('Found: the ERP already applied it. Confirmed without sending again.');
    } else {
      log.add('Not found: the request never arrived. Sent once more with the same operation id.');
      state.applied += 1;
      state.erpEta = NEW_ETA;
    }
    state.status = 'confirmed';
    render();
  }
  function retry() {
    log.add('Refused: an unknown outcome must be looked up before any retry. A blind retry could apply the change twice.');
  }
  render();
  root.replaceChildren(frame(
    'Safe write-back',
    'Writes to an ERP leave only from an approved, recorded intent. When the ERP does not answer, the engine looks the operation up before any retry instead of resending on a guess. In this simulation, the ERP supports looking an operation up.',
    [
      el('div', { class: 'demo-row' }, ['When the request is sent, the ERP ', modeSelect]),
      btnRequest,
      btnApprove, btnSend, btnReconcile, btnRetry,
      button('Reset scenario', restart, { class: 'demo-btn reset' }),
    ],
    view, log,
  ));
}

// 3. Field ownership --------------------------------------------------------
function ownershipScenario(root, restart) {
  const log = makeLog();
  const fields = {
    quantity: { label: 'Quantity', value: '500', owner: 'ERP' },
    price: { label: 'Unit price', value: '0.42 EUR', owner: 'ERP' },
    eta: { label: 'Supplier ETA', value: '2026-12-16', owner: 'ERP' },
    logistics: { label: 'Logistics ETA', value: '2026-12-17', owner: 'Warehouse system' },
    predicted: { label: 'Predicted ETA (derived)', value: 'not computed', owner: 'NeoWeave' },
  };
  const observations = [];
  const view = el('div', { class: 'state' });
  function render() {
    const rows = Object.values(fields).map((f) => [f.label, f.value, f.owner]);
    const obs = observations.length
      ? observations.map((o) => el('div', { class: 'mini', text: o }))
      : [el('div', { class: 'mini', text: 'No conflicting reports.' })];
    view.replaceChildren(table(['Field (line L2)', 'Value', 'Owner'], rows), el('div', {}, [el('span', { class: 'demo-label', text: 'REPORTS FROM NON-OWNERS' })].concat(obs)));
  }
  function erpPrice() {
    fields.price.value = '0.45 EUR';
    log.add('ERP updates the unit price. The ERP owns this field: accepted.');
    render();
  }
  function warehouseQty() {
    observations.push('Warehouse reported quantity 480; the ERP value 500 is kept.');
    log.add('Warehouse reports quantity 480. The warehouse does not own quantity: kept as an observation, not applied.');
    render();
  }
  function warehouseLogistics() {
    fields.logistics.value = '2026-12-19';
    log.add('Warehouse updates the logistics ETA. The warehouse owns this field: accepted.');
    render();
  }
  function predict() {
    fields.predicted.value = '2026-12-21';
    log.add('NeoWeave computes a predicted ETA. It is stored as a derived value owned by the platform, separate from ERP data.');
    render();
  }
  function writeBackPrediction() {
    log.add('Refused: a derived value is never written back to an ERP. ETA changes go only to the owning source, through an approved request.');
  }
  render();
  root.replaceChildren(frame(
    'Field ownership',
    'When several systems describe the same purchase order, every field has one owner. A system that does not own a field cannot overwrite it, and values computed by the platform stay separate from ERP data.',
    [
      button('ERP updates the unit price', erpPrice),
      button('Warehouse reports a different quantity', warehouseQty),
      button('Warehouse updates the logistics ETA', warehouseLogistics),
      button('Platform computes a predicted ETA', predict),
      button('Try to send the predicted ETA to the ERP', writeBackPrediction),
      button('Reset scenario', restart, { class: 'demo-btn reset' }),
    ],
    view, log,
  ));
}

// 4. Freshness Guardian ------------------------------------------------------
function freshnessScenario(root, restart) {
  const log = makeLog();
  const ARRIVALS = [[2, 1, 1, 1], [1, 3, 0, 1], [3, 1, 2, 0], [0, 2, 1, 1]];
  const sources = [
    { name: 'ERP A', trusted: true, pending: [], latency: null },
    { name: 'ERP B', trusted: true, pending: [], latency: null },
    { name: 'Warehouse system', trusted: true, pending: [], latency: null },
    { name: 'Legacy feed', trusted: false, pending: [], latency: null },
  ];
  const state = { minute: 0, round: 0 };
  const capacity = el('select', { 'aria-label': 'Capacity per cycle' }, [2, 3, 4, 6].map((n) => el('option', { value: String(n), text: n + ' changes per cycle' })));
  capacity.value = '3';
  const view = el('div', { class: 'state' });
  function render() {
    const backlog = sources.reduce((sum, s) => sum + s.pending.length, 0);
    const pressure = backlog > Number(capacity.value)
      ? pill('warn', 'BACKLOG: BACKGROUND WORK REDUCED')
      : pill('ok', 'WITHIN CAPACITY');
    const rows = sources.map((s) => {
      const oldest = s.pending.length ? (state.minute - s.pending[0]) + ' min' : '-';
      let label;
      if (!s.trusted) label = pill('warn', 'UNAVAILABLE: SOURCE TIMESTAMPS NOT TRUSTWORTHY');
      else if (s.latency === null) label = pill('info', 'NO MEASUREMENT YET');
      else label = pill('ok', 'MEASURED: ' + s.latency + ' MIN, SOURCE CHANGE TO PUBLICATION');
      return [s.name, String(s.pending.length), oldest, label];
    });
    view.replaceChildren(
      el('div', { class: 'kv' }, [el('span', { text: 'Virtual clock' }), el('span', { text: state.minute + ' min' }), el('span', { text: 'Load' }), el('span', {}, [pressure])]),
      table(['Source', 'Waiting', 'Oldest waiting', 'Freshness evidence'], rows),
    );
  }
  function cycle() {
    const arrivals = ARRIVALS[state.round % ARRIVALS.length];
    sources.forEach((s, i) => {
      for (let n = 0; n < arrivals[i]; n += 1) s.pending.push(state.minute);
    });
    let budget = Number(capacity.value);
    const processed = [];
    while (budget > 0) {
      const candidates = sources.filter((s) => s.pending.length);
      if (!candidates.length) break;
      candidates.sort((a, b) => a.pending[0] - b.pending[0]);
      const source = candidates[0];
      const changedAt = source.pending.shift();
      if (source.trusted) source.latency = state.minute + 1 - changedAt;
      processed.push(source.name);
      budget -= 1;
    }
    state.minute += 1;
    state.round += 1;
    log.add('Minute ' + state.minute + ': ' + arrivals.reduce((a, b) => a + b, 0) + ' changes arrived; ' + processed.length + ' processed, stalest first (' + (processed.join(', ') || 'none') + ').');
    render();
  }
  capacity.addEventListener('change', () => { log.add('Capacity set to ' + capacity.value + ' changes per cycle.'); render(); });
  render();
  root.replaceChildren(frame(
    'Freshness Guardian',
    'With limited API capacity, the Guardian works on the stalest data first and reduces background work under pressure. Every freshness figure states its evidence; when a source\'s timestamps cannot be trusted, it reports "unavailable" instead of inventing a number. Virtual clock, simulated sources.',
    [
      el('div', { class: 'demo-row' }, ['ERP API capacity: ', capacity]),
      button('Run one cycle', cycle),
      button('Run five cycles', () => { for (let i = 0; i < 5; i += 1) cycle(); }),
      button('Reset scenario', restart, { class: 'demo-btn reset' }),
    ],
    view, log,
  ));
}

// 5. Learning from failures (ARFL) ---------------------------------------------
function arflScenario(root, restart) {
  const log = makeLog();
  const state = { step: 0, suite: 0 };
  const view = el('div', { class: 'state' });
  const raw = 'HTTP 200 OK\n{\n  "status": "error",\n  "message": "Document 4500017321 locked by user MRP_BATCH",\n  "items": []\n}';
  const shape = '{\n  "status": <text: "error">,\n  "message": <text>,\n  "items": <empty list>\n}';
  const btns = [
    button('1. ERP returns an unexpected response', () => advance(1)),
    button('2. Capture and anonymize it', () => advance(2)),
    button('3. Create a regression case', () => advance(3)),
    button('4. Replay it offline', () => advance(4)),
    button('5. Promote it after human review', () => advance(5)),
  ];
  function render() {
    btns.forEach((b, i) => { b.disabled = state.step !== i; });
    const parts = [el('div', { class: 'kv' }, [el('span', { text: 'Cases promoted in this demo' }), el('span', { text: String(state.suite) })])];
    if (state.step >= 1) parts.push(el('span', { class: 'demo-label', text: 'RECEIVED (SYNTHETIC)' }), el('div', { class: 'code-shape', text: raw }));
    if (state.step >= 2) parts.push(el('span', { class: 'demo-label', text: 'KEPT AS A REGRESSION FIXTURE' }), el('div', { class: 'code-shape', text: shape }));
    if (state.step >= 3) {
      const status = state.step >= 5 ? pill('ok', 'IN THE REGRESSION SUITE') : state.step === 4 ? pill('ok', 'REPLAY PASSED, AWAITING REVIEW') : pill('info', 'CANDIDATE');
      parts.push(el('div', { class: 'kv' }, [el('span', { text: 'Expected outcome' }), el('span', { text: 'reject, publish nothing' }), el('span', { text: 'Status' }), el('span', {}, [status])]));
    }
    view.replaceChildren(...parts);
  }
  function advance(step) {
    const messages = {
      1: 'Purchase-order listing returned HTTP 200, but the body reports an error. Transport success is not business success: the response is rejected and nothing is published.',
      2: 'Captured. Values are replaced by their types, so no business data is kept; only the shape of the anomaly remains.',
      3: 'Regression case created with an independent expected outcome: this response must be rejected.',
      4: 'Replayed offline against the engine: rejected as expected. The case passes.',
      5: 'A reviewer promoted the case. The engine never changes its own code; it gains a test.',
    };
    state.step = step;
    if (step === 5) state.suite += 1;
    log.add(messages[step]);
    render();
  }
  render();
  root.replaceChildren(frame(
    'Learning from failures (ARFL)',
    'The Adaptive Reliability Feedback Loop turns an unexpected ERP response into a repeatable regression test. Learning is controlled: captured cases are anonymized, replayed offline and promoted by a person.',
    btns.concat([button('Reset scenario', restart, { class: 'demo-btn reset' })]),
    view, log,
  ));
}

// 6. AI-assisted mapping ------------------------------------------------------
function mappingScenario(root, restart) {
  const log = makeLog();
  const sample = [
    { PO_NUM: '4500017321', VENDOR_NM: 'Acme Fasteners', ITEM_CD: 'BOLT-M8', QTY_ORD: '500', PRICE_CENTS: '42', DELIV_DT: '20261216' },
    { PO_NUM: '4500017322', VENDOR_NM: 'Nordic Steel', ITEM_CD: 'NUT-M8', QTY_ORD: '1200', PRICE_CENTS: '9', DELIV_DT: '20261220' },
    { PO_NUM: '4500017323', VENDOR_NM: 'Acme Fasteners', ITEM_CD: 'WASHER-8', QTY_ORD: '800', PRICE_CENTS: '3', DELIV_DT: '20261218' },
  ];
  const proposal = [
    ['PO number', 'PO_NUM', 'copy', 'Unique 10-digit identifier per document.'],
    ['Supplier', 'VENDOR_NM', 'copy', 'Free text repeated across documents.'],
    ['SKU', 'ITEM_CD', 'copy', 'Short product codes.'],
    ['Quantity', 'QTY_ORD', 'number', 'Positive integers.'],
    ['Unit price', 'PRICE_CENTS', 'divide by 100', 'Name and magnitude suggest cents.'],
    ['ETA', 'DELIV_DT', 'date YYYYMMDD', '8-digit dates in the future.'],
  ];
  const state = { step: 0 };
  const view = el('div', { class: 'state' });
  const bProfile = button('1. Profile the source', () => go(1));
  const bDraft = button('2. Draft a mapping (AI)', () => go(2));
  const bPreview = button('3. Preview on sample records', () => go(3));
  const bReview = button('4. Independent reviewer approves', () => go(4));
  const bActivate = button('5. Activate the mapping', () => go(5));
  function preview() {
    return table(['PO number', 'Supplier', 'SKU', 'Qty', 'Unit price', 'ETA'], sample.map((r) => [
      r.PO_NUM, r.VENDOR_NM, r.ITEM_CD, r.QTY_ORD, (Number(r.PRICE_CENTS) / 100).toFixed(2),
      r.DELIV_DT.slice(0, 4) + '-' + r.DELIV_DT.slice(4, 6) + '-' + r.DELIV_DT.slice(6),
    ]));
  }
  function render() {
    [bProfile, bDraft, bPreview, bReview, bActivate].forEach((b, i) => { b.disabled = state.step !== i; });
    const parts = [];
    if (state.step >= 1) parts.push(el('span', { class: 'demo-label', text: 'SOURCE FIELDS (SYNTHETIC SAMPLE)' }), el('div', { class: 'mini', text: Object.keys(sample[0]).join('  ·  ') }));
    if (state.step >= 2) parts.push(el('span', { class: 'demo-label', text: 'DRAFT MAPPING' }), table(['Target', 'Source', 'Transform', 'Rationale'], proposal));
    if (state.step >= 3) parts.push(el('span', { class: 'demo-label', text: 'PREVIEW' }), preview());
    const status = state.step >= 5 ? pill('ok', 'ACTIVE') : state.step === 4 ? pill('info', 'APPROVED, NOT YET ACTIVE') : state.step >= 2 ? pill('warn', 'DRAFT, NOT ACTIVE') : pill('info', 'NO MAPPING');
    parts.unshift(el('div', { class: 'kv' }, [el('span', { text: 'Mapping status' }), el('span', {}, [status])]));
    view.replaceChildren(...parts);
  }
  function go(step) {
    const messages = {
      1: 'Profiled 6 fields from sample records: types, formats and value ranges.',
      2: 'Draft proposed with a rationale per field. In this demo the AI is a deterministic stand-in, as in the engine\'s default configuration.',
      3: 'Preview computed locally on sample records. Nothing is written or activated.',
      4: 'An independent reviewer approved the exact draft that was previewed.',
      5: 'Activated. Records are now processed with the reviewed mapping; no model is called per record.',
    };
    state.step = step;
    log.add(messages[step]);
    render();
  }
  render();
  root.replaceChildren(frame(
    'AI-assisted mapping',
    'The assistant profiles a source and drafts a field mapping with its reasoning. A draft is only a proposal: it is previewed, approved by an independent reviewer, and only then activated.',
    [bProfile, bDraft, bPreview, bReview, bActivate, button('Reset scenario', restart, { class: 'demo-btn reset' })],
    view, log,
  ));
}

const SCENARIOS = [
  ['publication', 'Verified publication', publicationScenario],
  ['write-back', 'Safe write-back', writeBackScenario],
  ['ownership', 'Field ownership', ownershipScenario],
  ['freshness', 'Freshness Guardian', freshnessScenario],
  ['arfl', 'Learning from failures', arflScenario],
  ['mapping', 'AI-assisted mapping', mappingScenario],
];

function start() {
  const tabs = document.getElementById('demo-tabs');
  const stage = document.getElementById('demo-stage');
  function open(index) {
    const [, , fn] = SCENARIOS[index];
    [...tabs.children].forEach((t, i) => t.setAttribute('aria-selected', String(i === index)));
    fn(stage, () => open(index));
  }
  SCENARIOS.forEach(([id, label], index) => {
    tabs.append(el('button', { class: 'demo-tab', type: 'button', role: 'tab', id: 'tab-' + id, onclick: () => open(index) }, [label]));
  });
  const wanted = SCENARIOS.findIndex(([id]) => '#' + id === window.location.hash);
  open(wanted >= 0 ? wanted : 0);
}

document.addEventListener('DOMContentLoaded', start);

/* Copper Pot — household budget app. Plain JavaScript, no libraries, no network.
   State lives in localStorage under COPPER_POT_KEY; the sample month loads on first visit. */

(function () {
  'use strict';

  var KEY = 'copperpot-v1';
  var MONTH = COPPER_POT_MONTH;
  var MONTH_LABEL = COPPER_POT_MONTH_LABEL;

  var COLORS = ['#1e4d3b', '#b4622a', '#d9a441', '#5b7a99', '#8a6d1a', '#a63a2a',
    '#4a7a5c', '#c2703d', '#7a5a8a', '#3f6d6b', '#96613a', '#6b7a4a'];

  /* ---------- state ---------- */

  function loadState() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === COPPER_POT_VERSION) return parsed;
      }
    } catch (e) { /* corrupted storage: fall through to sample data */ }
    var fresh = sampleState();
    saveState(fresh);
    return fresh;
  }

  function saveState(state) {
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
  }

  var state = loadState();

  /* ---------- helpers ---------- */

  function money(n) {
    var v = Number(n) || 0;
    var sign = v < 0 ? '-' : '';
    var abs = Math.abs(v);
    return sign + '$' + abs.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function moneyShort(n) {
    var v = Number(n) || 0;
    if (Math.abs(v) >= 1000) return '$' + (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return '$' + Math.round(v);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtDate(iso) {
    var parts = String(iso).split('-');
    if (parts.length !== 3) return esc(iso);
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[Number(parts[1]) - 1] + ' ' + Number(parts[2]);
  }

  function monthTx() {
    return state.transactions.filter(function (t) { return String(t.date).slice(0, 7) === MONTH; });
  }

  function totals() {
    var income = 0, spending = 0;
    monthTx().forEach(function (t) {
      if (t.kind === 'income') income += Number(t.amount) || 0;
      else spending += Number(t.amount) || 0;
    });
    return { income: income, spending: spending, remaining: income - spending };
  }

  function categorySpending() {
    var out = {};
    monthTx().forEach(function (t) {
      if (t.kind !== 'expense') return;
      out[t.category] = (out[t.category] || 0) + (Number(t.amount) || 0);
    });
    return out;
  }

  function pct(spent, limit) {
    if (!limit) return 0;
    return Math.round((spent / limit) * 100);
  }

  function pillFor(p) {
    if (p > 100) return '<span class="pill over">Over budget</span>';
    if (p === 100) return '<span class="pill warn">At the limit</span>';
    if (p >= 80) return '<span class="pill warn">Almost there</span>';
    return '<span class="pill">On track</span>';
  }

  function meterClass(p) {
    if (p > 100) return 'over';
    if (p >= 80) return 'warn';
    return '';
  }

  function newId(prefix) {
    return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- charts (drawn in code, no libraries) ---------- */

  function setupCanvas(canvas, heightCss) {
    var dpr = window.devicePixelRatio || 1;
    var w = canvas.clientWidth || 640;
    var h = heightCss || 260;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx: ctx, w: w, h: h };
  }

  function drawDonut(canvas, entries) {
    var s = setupCanvas(canvas, 240);
    var ctx = s.ctx, total = 0;
    entries.forEach(function (e) { total += e.value; });
    if (!total) { ctx.fillStyle = '#5c6656'; ctx.font = '14px sans-serif'; ctx.fillText('No spending yet this month.', 12, 30); return; }
    var cx = 90, cy = 120, r = 78, inner = 48, start = -Math.PI / 2;
    entries.forEach(function (e, i) {
      var sweep = (e.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + sweep);
      ctx.closePath();
      ctx.fillStyle = COLORS[i % COLORS.length];
      ctx.fill();
      start += sweep;
    });
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(cx, cy, inner, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#22301f'; ctx.textAlign = 'center'; ctx.font = 'bold 15px sans-serif';
    ctx.fillText(moneyShort(total), cx, cy - 2);
    ctx.fillStyle = '#5c6656'; ctx.font = '12px sans-serif';
    ctx.fillText('spent', cx, cy + 16);
    ctx.textAlign = 'left';
  }

  function drawMonthBars(canvas, rows) {
    var s = setupCanvas(canvas, 260);
    var ctx = s.ctx;
    var max = 0;
    rows.forEach(function (r) { max = Math.max(max, r.income, r.spending); });
    if (!max) return;
    var padL = 46, padB = 26, padT = 14, chartW = s.w - padL - 12, chartH = s.h - padB - padT;
    var n = rows.length, slot = chartW / n, barW = Math.min(26, (slot - 14) / 2);
    ctx.font = '11px sans-serif'; ctx.fillStyle = '#5c6656'; ctx.strokeStyle = '#e3d9c6';
    [0, 0.5, 1].forEach(function (f) {
      var y = padT + chartH - chartH * f;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(s.w - 6, y); ctx.stroke();
      ctx.fillText(moneyShort(max * f), 4, y + 4);
    });
    rows.forEach(function (r, i) {
      var x0 = padL + i * slot + (slot - barW * 2 - 6) / 2;
      var hI = (r.income / max) * chartH, hS = (r.spending / max) * chartH;
      ctx.fillStyle = '#1e4d3b';
      ctx.fillRect(x0, padT + chartH - hI, barW, hI);
      ctx.fillStyle = '#b4622a';
      ctx.fillRect(x0 + barW + 6, padT + chartH - hS, barW, hS);
      ctx.fillStyle = '#22301f'; ctx.textAlign = 'center';
      ctx.fillText(r.label, padL + i * slot + slot / 2, s.h - 8);
      ctx.textAlign = 'left';
    });
  }

  function drawCategoryBars(canvas, entries) {
    var s = setupCanvas(canvas, Math.max(180, entries.length * 34 + 30));
    var ctx = s.ctx;
    var max = 0;
    entries.forEach(function (e) { max = Math.max(max, e.value); });
    if (!max) { ctx.fillStyle = '#5c6656'; ctx.font = '14px sans-serif'; ctx.fillText('No spending yet this month.', 12, 30); return; }
    ctx.font = '12px sans-serif';
    entries.forEach(function (e, i) {
      var y = 14 + i * 34;
      ctx.fillStyle = '#22301f';
      ctx.fillText(e.label, 4, y + 12);
      var barX = 118, barW = s.w - barX - 70;
      ctx.fillStyle = '#ece4d3';
      ctx.fillRect(barX, y, barW, 16);
      ctx.fillStyle = COLORS[i % COLORS.length];
      ctx.fillRect(barX, y, Math.max(2, (e.value / max) * barW), 16);
      ctx.fillStyle = '#22301f';
      ctx.fillText(money(e.value), barX + barW + 8, y + 12);
    });
  }

  /* ---------- shared bits ---------- */

  function navActive(route) {
    $all('.site-nav a').forEach(function (a) {
      if (a.getAttribute('data-nav') === route) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function statTiles() {
    var t = totals();
    var savingsRate = t.income > 0 ? Math.round(((t.income - t.spending) / t.income) * 100) : 0;
    var spent = categorySpending();
    var overCount = EXPENSE_CATEGORIES.filter(function (c) {
      return state.budgets[c] && (spent[c] || 0) > state.budgets[c];
    }).length;
    return '' +
      '<div class="stats" role="group" aria-label="Month at a glance">' +
      '<div class="stat good"><p class="stat-label">Income</p><p class="stat-value">' + money(t.income) + '</p><p class="stat-note">Paychecks and freelance</p></div>' +
      '<div class="stat"><p class="stat-label">Spending</p><p class="stat-value">' + money(t.spending) + '</p><p class="stat-note">' + monthTx().filter(function (x) { return x.kind === 'expense'; }).length + ' purchases and bills</p></div>' +
      '<div class="stat ' + (t.remaining < 0 ? 'over' : 'good') + '"><p class="stat-label">Left over</p><p class="stat-value">' + money(t.remaining) + '</p><p class="stat-note">' + savingsRate + '% of income kept</p></div>' +
      '<div class="stat ' + (overCount ? 'over' : '') + '"><p class="stat-label">Budgets over limit</p><p class="stat-value">' + overCount + ' of ' + Object.keys(state.budgets).length + '</p><p class="stat-note">' + (overCount ? 'Take a look before month end' : 'Every category inside its limit') + '</p></div>' +
      '</div>';
  }

  function txRow(t, withActions) {
    var cls = t.kind === 'income' ? 'amount-in' : 'amount-out';
    var sign = t.kind === 'income' ? '+' : '−';
    var actions = withActions
      ? '<td><button type="button" class="btn btn-ghost btn-small" data-edit="' + esc(t.id) + '">Edit</button> ' +
        '<button type="button" class="btn btn-danger btn-small" data-delete="' + esc(t.id) + '">Delete</button></td>'
      : '';
    return '<tr><td>' + fmtDate(t.date) + '</td><td><span class="tag' + (t.kind === 'income' ? ' income' : '') + '">' + esc(t.category) + '</span>' +
      '<span class="tx-note">' + esc(t.note) + '</span></td>' +
      '<td class="num ' + cls + '">' + sign + money(t.amount) + '</td>' + actions + '</tr>';
  }

  function txTable(list, withActions, captionText) {
    if (!list.length) return '<p class="empty">Nothing here yet. Add a transaction and it will show up here.</p>';
    return '<div class="table-wrap"><table><caption>' + esc(captionText) + '</caption>' +
      '<thead><tr><th scope="col">Date</th><th scope="col">What</th><th scope="col" class="num">Amount</th>' +
      (withActions ? '<th scope="col">Actions</th>' : '') + '</tr></thead><tbody>' +
      list.map(function (t) { return txRow(t, withActions); }).join('') +
      '</tbody></table></div>';
  }

  function sortedTx(list) {
    return list.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return String(a.id) < String(b.id) ? 1 : -1;
    });
  }

  /* ---------- views ---------- */

  function renderDashboard() {
    var t = totals();
    var spent = categorySpending();
    var recent = sortedTx(monthTx()).slice(0, 8);
    var topCats = EXPENSE_CATEGORIES.map(function (c) {
      return { label: c, value: spent[c] || 0 };
    }).filter(function (e) { return e.value > 0; })
      .sort(function (a, b) { return b.value - a.value; }).slice(0, 6);
    var unpaid = state.bills.filter(function (b) { return !b.paid; });
    var unpaidTotal = unpaid.reduce(function (s, b) { return s + Number(b.amount); }, 0);
    var goal = state.goals[0];

    var html = '<h1>November at a glance</h1>' +
      '<p class="page-intro">The Moreau household: two incomes, two kids, one shared pot. ' +
      'Here is where the money stands with four days left in the month.</p>' +
      statTiles() +
      (unpaid.length
        ? '<div class="alert alert-warn" role="status"><p><strong>' + unpaid.length + ' bill' + (unpaid.length > 1 ? 's' : '') +
          ' still unpaid (' + money(unpaidTotal) + '):</strong> ' + unpaid.map(function (b) { return esc(b.name) + ' due the ' + b.dueDay + 'th'; }).join(', ') +
          '. <a href="#/bills">See bills and goals</a>.</p></div>'
        : '<div class="alert alert-info" role="status"><p><strong>All bills paid.</strong> Nothing due before the end of November.</p></div>') +
      '<div class="grid grid-2">' +
      '<section class="card" aria-labelledby="dash-spending"><h2 id="dash-spending">Where the money went</h2>' +
      '<div class="chart-wrap"><canvas class="chart" id="donut" role="img" aria-label="Donut chart of spending by category this month"></canvas></div>' +
      '<ul class="legend">' + topCats.map(function (e, i) {
        return '<li><span class="swatch" style="background:' + COLORS[i % COLORS.length] + '"></span>' + esc(e.label) + ' ' + money(e.value) + '</li>';
      }).join('') + '</ul>' +
      '<p class="card-link"><a href="#/reports">Full reports and six-month history</a></p></section>' +
      '<section class="card" aria-labelledby="dash-recent"><h2 id="dash-recent">Recent transactions</h2>' +
      txTable(recent, false, 'Most recent transactions, November 2026') +
      '<p class="card-link"><a href="#/transactions">All transactions, add or edit</a></p></section>' +
      '</div>' +
      '<div class="grid grid-2" style="margin-top:1rem">' +
      '<section class="card" aria-labelledby="dash-budget"><h2 id="dash-budget">Budgets to watch</h2>' +
      budgetWatch() +
      '<p class="card-link"><a href="#/budgets">All category budgets</a></p></section>' +
      '<section class="card" aria-labelledby="dash-goal"><h2 id="dash-goal">Savings goal: ' + esc(goal.name) + '</h2>' +
      goalBlock(goal) +
      '<p class="card-link"><a href="#/bills">Bills and all savings goals</a></p></section>' +
      '</div>';
    $('#view').innerHTML = html;
    drawDonut($('#donut'), topCats);
  }

  function budgetWatch() {
    var spent = categorySpending();
    var rows = EXPENSE_CATEGORIES.map(function (c) {
      return { c: c, p: pct(spent[c] || 0, state.budgets[c] || 0), spent: spent[c] || 0, limit: state.budgets[c] || 0 };
    }).filter(function (r) { return r.limit > 0; })
      .sort(function (a, b) { return b.p - a.p; }).slice(0, 4);
    return rows.map(function (r) {
      var left = r.limit - r.spent;
      var cls = meterClass(r.p);
      return '<div class="budget-row"><div class="budget-head"><h3>' + esc(r.c) + '</h3><span class="pct">' + r.p + '% of ' + money(r.limit) + '</span></div>' +
        '<div class="meter ' + cls + '" role="progressbar" aria-valuenow="' + Math.min(100, r.p) + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(r.c) + ' budget used"><span style="width:' + Math.min(100, r.p) + '%"></span></div>' +
        '<div class="meter-row"><span class="spent">' + money(r.spent) + ' spent</span><span class="left' + (left < 0 ? ' over' : '') + '">' + (left < 0 ? money(-left) + ' over' : money(left) + ' left') + '</span></div></div>';
    }).join('');
  }

  function goalBlock(g) {
    var p = g.target ? Math.round((g.saved / g.target) * 100) : 0;
    return '<p class="goal-meta">' + esc(g.note) + '</p>' +
      '<div class="meter" role="progressbar" aria-valuenow="' + Math.min(100, p) + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(g.name) + ' progress"><span style="width:' + Math.min(100, p) + '%"></span></div>' +
      '<div class="meter-row"><span class="spent">' + money(g.saved) + ' saved</span><span class="left">' + p + '% of ' + money(g.target) + '</span></div>';
  }

  function renderTransactions() {
    var html = '<h1>Transactions</h1>' +
      '<p class="page-intro">Every dollar in and out for November 2026. Add a new one, fix a mistake, or remove an entry. Changes save on this device right away.</p>' +
      '<section class="card" aria-labelledby="add-tx"><h2 id="add-tx">Add a transaction</h2>' +
      '<form id="tx-form">' +
      '<div class="form-row-3 form-row">' +
      '<div class="field"><label for="tx-date">Date</label><input id="tx-date" name="date" type="date" value="2026-11-28" required></div>' +
      '<div class="field"><label for="tx-kind">Type</label><select id="tx-kind" name="kind"><option value="expense">Expense</option><option value="income">Income</option></select></div>' +
      '<div class="field"><label for="tx-amount">Amount (USD)</label><input id="tx-amount" name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></div>' +
      '</div>' +
      '<div class="form-row">' +
      '<div class="field"><label for="tx-category">Category</label><select id="tx-category" name="category"></select></div>' +
      '<div class="field"><label for="tx-note">Note</label><input id="tx-note" name="note" type="text" maxlength="120" placeholder="What was it for?"></div>' +
      '</div>' +
      '<div class="btn-row"><button type="submit" class="btn btn-copper">Add transaction</button></div>' +
      '<p id="tx-msg" role="status" aria-live="polite"></p>' +
      '</form></section>' +
      '<section class="card" style="margin-top:1rem" aria-labelledby="tx-list"><h2 id="tx-list">All November transactions</h2>' +
      '<div class="filters" role="search" aria-label="Filter transactions">' +
      '<div class="field search"><label for="f-search">Search notes</label><input id="f-search" type="search" placeholder="e.g. GreenMart"></div>' +
      '<div class="field"><label for="f-cat">Category</label><select id="f-cat"><option value="">All categories</option></select></div>' +
      '<div class="field"><label for="f-kind">Type</label><select id="f-kind"><option value="">Both</option><option value="expense">Expense</option><option value="income">Income</option></select></div>' +
      '</div>' +
      '<div id="tx-editor"></div>' +
      '<div id="tx-table"></div>' +
      '<p id="tx-count" class="chart-note"></p>' +
      '</section>';
    $('#view').innerHTML = html;

    var catSel = $('#tx-category');
    var kindSel = $('#tx-kind');
    function fillCategories() {
      var list = kindSel.value === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      catSel.innerHTML = list.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
    }
    fillCategories();
    kindSel.addEventListener('change', fillCategories);

    var fCat = $('#f-cat');
    EXPENSE_CATEGORIES.concat(INCOME_CATEGORIES).forEach(function (c) {
      var o = document.createElement('option'); o.textContent = c; fCat.appendChild(o);
    });

    function currentList() {
      var q = $('#f-search').value.trim().toLowerCase();
      var cat = fCat.value, kind = $('#f-kind').value;
      return sortedTx(monthTx()).filter(function (t) {
        if (cat && t.category !== cat) return false;
        if (kind && t.kind !== kind) return false;
        if (q && String(t.note).toLowerCase().indexOf(q) === -1 && String(t.category).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
    }

    function refreshTable() {
      var list = currentList();
      $('#tx-table').innerHTML = txTable(list, true, 'Transactions matching the filters');
      var t = totals();
      $('#tx-count').textContent = list.length + ' shown. Month totals: ' + money(t.income) + ' in, ' + money(t.spending) + ' out, ' + money(t.remaining) + ' left.';
    }
    ['#f-search', '#f-cat', '#f-kind'].forEach(function (s) {
      $(s).addEventListener('input', refreshTable);
      $(s).addEventListener('change', refreshTable);
    });
    refreshTable();

    $('#tx-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var amount = Number($('#tx-amount').value);
      if (!(amount > 0)) { $('#tx-msg').textContent = 'Enter an amount above zero.'; return; }
      state.transactions.push({
        id: newId('t'),
        date: $('#tx-date').value || MONTH + '-28',
        kind: kindSel.value,
        category: catSel.value,
        note: $('#tx-note').value.trim() || catSel.value,
        amount: Math.round(amount * 100) / 100
      });
      saveState(state);
      $('#tx-msg').textContent = 'Added. The totals and budgets updated.';
      $('#tx-amount').value = ''; $('#tx-note').value = '';
      refreshTable();
    });

    $('#view').addEventListener('click', function (ev) {
      var del = ev.target.closest('[data-delete]');
      var edit = ev.target.closest('[data-edit]');
      if (del) {
        var id = del.getAttribute('data-delete');
        var tx = state.transactions.find(function (x) { return x.id === id; });
        if (tx && window.confirm('Delete this transaction?\n' + fmtDate(tx.date) + ' — ' + tx.note + ' (' + money(tx.amount) + ')')) {
          state.transactions = state.transactions.filter(function (x) { return x.id !== id; });
          saveState(state);
          refreshTable();
        }
      } else if (edit) {
        openEditor(edit.getAttribute('data-edit'), refreshTable);
      }
    });
  }

  function openEditor(id, afterSave) {
    var tx = state.transactions.find(function (x) { return x.id === id; });
    if (!tx) return;
    var cats = tx.kind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    var box = $('#tx-editor');
    box.innerHTML = '<div class="editor" role="group" aria-label="Edit transaction"><h3>Edit transaction</h3>' +
      '<form id="edit-form">' +
      '<div class="form-row-3 form-row">' +
      '<div class="field"><label for="e-date">Date</label><input id="e-date" type="date" value="' + esc(tx.date) + '" required></div>' +
      '<div class="field"><label for="e-kind">Type</label><select id="e-kind"><option value="expense"' + (tx.kind === 'expense' ? ' selected' : '') + '>Expense</option><option value="income"' + (tx.kind === 'income' ? ' selected' : '') + '>Income</option></select></div>' +
      '<div class="field"><label for="e-amount">Amount (USD)</label><input id="e-amount" type="number" min="0.01" step="0.01" value="' + tx.amount.toFixed(2) + '" required></div>' +
      '</div>' +
      '<div class="form-row">' +
      '<div class="field"><label for="e-category">Category</label><select id="e-category">' + cats.map(function (c) { return '<option' + (c === tx.category ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="e-note">Note</label><input id="e-note" type="text" maxlength="120" value="' + esc(tx.note) + '"></div>' +
      '</div>' +
      '<div class="btn-row"><button type="submit" class="btn btn-primary">Save changes</button>' +
      '<button type="button" class="btn btn-ghost" id="e-cancel">Cancel</button></div>' +
      '</form></div>';
    var kindSel = $('#e-kind'), catSel = $('#e-category');
    kindSel.addEventListener('change', function () {
      var list = kindSel.value === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      catSel.innerHTML = list.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
    });
    $('#e-cancel').addEventListener('click', function () { box.innerHTML = ''; });
    $('#edit-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var amount = Number($('#e-amount').value);
      if (!(amount > 0)) return;
      tx.date = $('#e-date').value; tx.kind = kindSel.value; tx.category = catSel.value;
      tx.note = $('#e-note').value.trim() || catSel.value;
      tx.amount = Math.round(amount * 100) / 100;
      saveState(state);
      box.innerHTML = '';
      afterSave();
    });
    $('#e-date').focus();
  }

  function renderBudgets() {
    var spent = categorySpending();
    var totalLimit = 0, totalSpent = 0;
    EXPENSE_CATEGORIES.forEach(function (c) { totalLimit += state.budgets[c] || 0; totalSpent += spent[c] || 0; });
    var rows = EXPENSE_CATEGORIES.map(function (c) {
      return { c: c, spent: spent[c] || 0, limit: state.budgets[c] || 0 };
    });
    var html = '<h1>Budgets</h1>' +
      '<p class="page-intro">Limits the family set for November 2026. <strong>' + money(totalSpent) + ' of ' + money(totalLimit) +
      ' budgeted spending is used (' + pct(totalSpent, totalLimit) + '%).</strong> Change a limit any time; the bars update at once.</p>' +
      '<div class="card"><div class="meter ' + meterClass(pct(totalSpent, totalLimit)) + '" role="progressbar" aria-valuenow="' + Math.min(100, pct(totalSpent, totalLimit)) + '" aria-valuemin="0" aria-valuemax="100" aria-label="Total budget used"><span style="width:' + Math.min(100, pct(totalSpent, totalLimit)) + '%"></span></div>' +
      '<div class="meter-row"><span class="spent">' + money(totalSpent) + ' spent</span><span class="left">' + money(Math.max(0, totalLimit - totalSpent)) + ' left across all categories</span></div></div>' +
      '<div class="card" style="margin-top:1rem">' +
      rows.map(function (r) {
        var p = pct(r.spent, r.limit);
        var left = r.limit - r.spent;
        var cls = meterClass(p);
        return '<div class="budget-row"><div class="budget-head"><h3>' + esc(r.c) + '</h3><span>' + pillFor(p) + ' <span class="pct">' + p + '%</span></span></div>' +
          '<div class="meter ' + cls + '" role="progressbar" aria-valuenow="' + Math.min(100, p) + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(r.c) + ' budget used"><span style="width:' + Math.min(100, p) + '%"></span></div>' +
          '<div class="meter-row"><span class="spent">' + money(r.spent) + ' of ' + money(r.limit) + '</span><span class="left' + (left < 0 ? ' over' : '') + '">' + (left < 0 ? money(-left) + ' over the limit' : money(left) + ' left') + '</span></div>' +
          '<div class="budget-actions"><button type="button" class="btn btn-ghost btn-small" data-limit="' + esc(r.c) + '">Change limit</button></div>' +
          '<div data-limit-box="' + esc(r.c) + '"></div></div>';
      }).join('') +
      '</div>';
    $('#view').innerHTML = html;

    $('#view').addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-limit]');
      if (!btn) return;
      var cat = btn.getAttribute('data-limit');
      var box = $('[data-limit-box="' + cat + '"]');
      box.innerHTML = '<form class="editor" data-limit-form="' + esc(cat) + '">' +
        '<div class="field"><label for="limit-' + esc(cat) + '">Monthly limit for ' + esc(cat) + ' (USD)</label>' +
        '<input id="limit-' + esc(cat) + '" type="number" min="0" step="1" value="' + (state.budgets[cat] || 0) + '" required></div>' +
        '<div class="btn-row"><button type="submit" class="btn btn-primary btn-small">Save limit</button>' +
        '<button type="button" class="btn btn-ghost btn-small" data-limit-cancel="' + esc(cat) + '">Cancel</button></div></form>';
      var input = $('#limit-' + cat);
      input.focus(); input.select();
      box.querySelector('form').addEventListener('submit', function (e2) {
        e2.preventDefault();
        var v = Math.max(0, Math.round(Number(input.value) || 0));
        state.budgets[cat] = v;
        saveState(state);
        renderBudgets();
      });
      box.querySelector('[data-limit-cancel]').addEventListener('click', function () { box.innerHTML = ''; });
    });
  }

  function renderBills() {
    var today = 28; /* sample "today" for the demo month */
    var unpaid = state.bills.filter(function (b) { return !b.paid; });
    var unpaidTotal = unpaid.reduce(function (s, b) { return s + Number(b.amount); }, 0);
    var html = '<h1>Bills &amp; goals</h1>' +
      '<p class="page-intro">Fixed bills for November 2026 and the family savings goals. Mark a bill paid when the money leaves the account; add to a goal whenever there is money to spare.</p>' +
      '<div class="grid grid-2">' +
      '<section class="card" aria-labelledby="bills-h"><h2 id="bills-h">Recurring bills</h2>' +
      '<p>' + (unpaid.length
        ? '<strong>' + unpaid.length + ' unpaid, ' + money(unpaidTotal) + ' still to go.</strong>'
        : '<strong>All bills paid for November.</strong>') + '</p>' +
      state.bills.map(function (b) {
        var status = b.paid ? '<span class="status-paid">Paid</span>'
          : (b.dueDay < today ? '<span class="status-overdue">Overdue</span>' : '<span class="status-due">Due the ' + b.dueDay + 'th</span>');
        return '<div class="bill-row"><div><p class="bill-name">' + esc(b.name) + '</p>' +
          '<p class="bill-meta">Due day ' + b.dueDay + ' of the month &middot; ' + status + '</p></div>' +
          '<div><span class="bill-amount">' + money(b.amount) + '</span> ' +
          (b.paid
            ? '<button type="button" class="btn btn-ghost btn-small" data-bill-unpay="' + esc(b.id) + '">Mark unpaid</button>'
            : '<button type="button" class="btn btn-primary btn-small" data-bill-pay="' + esc(b.id) + '">Mark paid</button>') +
          '</div></div>';
      }).join('') + '</section>' +
      '<section class="card" aria-labelledby="goals-h"><h2 id="goals-h">Savings goals</h2>' +
      '<p>Money set aside on top of the monthly budget.</p>' +
      state.goals.map(function (g) {
        return '<div class="goal-row"><div style="flex:1 1 100%"><p class="goal-name">' + esc(g.name) + '</p>' +
          '<p class="goal-meta">' + esc(g.note) + '</p>' + goalBlock(g) +
          '<form class="goal-add" data-goal-form="' + esc(g.id) + '" style="margin-top:0.5rem">' +
          '<div class="form-row" style="grid-template-columns:1fr auto;align-items:end">' +
          '<div class="field"><label for="add-' + esc(g.id) + '">Add to this goal (USD)</label>' +
          '<input id="add-' + esc(g.id) + '" type="number" min="1" step="1" placeholder="25"></div>' +
          '<button type="submit" class="btn btn-copper btn-small">Add</button></div></form></div></div>';
      }).join('') +
      '<p class="chart-note">Adding to a goal moves money you already have; it does not change the month spending total.</p>' +
      '</section></div>';
    $('#view').innerHTML = html;

    $('#view').addEventListener('click', function (ev) {
      var pay = ev.target.closest('[data-bill-pay]');
      var unpay = ev.target.closest('[data-bill-unpay]');
      if (pay) {
        var b = state.bills.find(function (x) { return x.id === pay.getAttribute('data-bill-pay'); });
        if (b) { b.paid = true; saveState(state); renderBills(); }
      } else if (unpay) {
        var b2 = state.bills.find(function (x) { return x.id === unpay.getAttribute('data-bill-unpay'); });
        if (b2) { b2.paid = false; saveState(state); renderBills(); }
      }
    });
    $all('[data-goal-form]').forEach(function (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var g = state.goals.find(function (x) { return x.id === form.getAttribute('data-goal-form'); });
        var input = form.querySelector('input');
        var v = Number(input.value);
        if (g && v > 0) {
          g.saved = Math.round((g.saved + v) * 100) / 100;
          saveState(state);
          renderBills();
        }
      });
    });
  }

  function renderReports() {
    var t = totals();
    var spent = categorySpending();
    var rows = state.history.slice();
    rows.push({ month: MONTH, label: 'Nov', income: Math.round(t.income), spending: Math.round(t.spending) });
    var catEntries = EXPENSE_CATEGORIES.map(function (c) { return { label: c, value: spent[c] || 0 }; })
      .filter(function (e) { return e.value > 0; })
      .sort(function (a, b) { return b.value - a.value; });
    var top = catEntries[0];
    var avgSpending = rows.reduce(function (s, r) { return s + r.spending; }, 0) / rows.length;
    var html = '<h1>Reports</h1>' +
      '<p class="page-intro">Six months of the Moreau household, side by side. November is live: change a transaction and these charts move with it.</p>' +
      '<div class="grid grid-2">' +
      '<section class="card" aria-labelledby="rep-months"><h2 id="rep-months">Income vs spending, Jun &ndash; Nov 2026</h2>' +
      '<div class="chart-wrap"><canvas class="chart" id="month-bars" role="img" aria-label="Bar chart of monthly income and spending for June to November 2026"></canvas></div>' +
      '<ul class="legend"><li><span class="swatch" style="background:#1e4d3b"></span>Income</li><li><span class="swatch" style="background:#b4622a"></span>Spending</li></ul>' +
      '<p class="chart-note">Average monthly spending over these six months: <strong>' + money(avgSpending) + '</strong>. November so far: ' + money(t.spending) + '.</p></section>' +
      '<section class="card" aria-labelledby="rep-cats"><h2 id="rep-cats">Spending by category, November</h2>' +
      '<div class="chart-wrap"><canvas class="chart" id="cat-bars" role="img" aria-label="Horizontal bar chart of November spending by category"></canvas></div>' +
      '<p class="chart-note">Housing is the fixed cost; groceries are the biggest flexible one.</p></section>' +
      '</div>' +
      '<section class="card" style="margin-top:1rem" aria-labelledby="rep-insights"><h2 id="rep-insights">What the numbers say</h2>' +
      '<div class="insight"><p><strong>Biggest category:</strong> ' + esc(top ? top.label : 'none yet') + ' at ' + money(top ? top.value : 0) +
      ' — ' + (t.spending ? Math.round(((top ? top.value : 0) / t.spending) * 100) : 0) + '% of November spending.</p></div>' +
      '<div class="insight"><p><strong>Savings rate:</strong> ' + (t.income > 0 ? Math.round(((t.income - t.spending) / t.income) * 100) : 0) +
      '% of income kept this month (' + money(t.remaining) + '). A rate above 20% keeps the emergency fund growing on schedule.</p></div>' +
      '<div class="insight"><p><strong>Trend:</strong> spending is ' + (t.spending > avgSpending ? 'above' : 'below') +
      ' the six-month average of ' + money(avgSpending) + ' by ' + money(Math.abs(t.spending - avgSpending)) + '.</p></div>' +
      '<p class="chart-note">Figures are computed from the transactions on this device. Export them from <a href="#/manage">Manage data</a> to keep a copy.</p>' +
      '</section>';
    $('#view').innerHTML = html;
    drawMonthBars($('#month-bars'), rows);
    drawCategoryBars($('#cat-bars'), catEntries);
  }

  function renderManage() {
    var t = totals();
    var html = '<h1>Manage data</h1>' +
      '<p class="page-intro">Your budget lives only in this browser. Take a copy, bring one back, or start over. Current month: <strong>' + monthTx().length +
      ' transactions, ' + money(t.income) + ' in, ' + money(t.spending) + ' out.</strong></p>' +
      '<div class="grid grid-2">' +
      '<section class="card" aria-labelledby="exp-h"><h2 id="exp-h">Take a copy</h2>' +
      '<p>Download the whole month as a file you can keep or open in a spreadsheet.</p>' +
      '<div class="btn-row"><button type="button" class="btn btn-primary" id="dl-csv">Download CSV</button>' +
      '<button type="button" class="btn btn-ghost" id="dl-json">Download JSON</button></div>' +
      '<p class="chart-note" id="dl-msg" role="status" aria-live="polite"></p></section>' +
      '<section class="card" aria-labelledby="imp-h"><h2 id="imp-h">Bring data back</h2>' +
      '<p>Paste a JSON export made by this site. It replaces the current month, budgets, bills and goals.</p>' +
      '<form id="import-form"><div class="field"><label for="import-text">JSON export</label>' +
      '<textarea id="import-text" rows="5" placeholder="{&quot;version&quot;: 1, ...}"></textarea></div>' +
      '<div class="btn-row"><button type="submit" class="btn btn-primary">Import JSON</button></div>' +
      '<p class="chart-note" id="import-msg" role="status" aria-live="polite"></p></form></section>' +
      '</div>' +
      '<section class="card" style="margin-top:1rem" aria-labelledby="reset-h"><h2 id="reset-h">Start over</h2>' +
      '<p>Reload the November 2026 sample data, or wipe everything and begin with an empty month.</p>' +
      '<div class="btn-row"><button type="button" class="btn btn-copper" id="reset-sample">Reset to sample data</button>' +
      '<button type="button" class="btn btn-danger" id="reset-empty">Clear everything</button></div>' +
      '<p class="chart-note">Resetting cannot be undone on this device. Export a copy first if the data matters.</p></section>' +
      '<section class="card" style="margin-top:1rem" aria-labelledby="about-h"><h2 id="about-h">About Copper Pot</h2>' +
      '<p>Copper Pot is a single-page household budget site. It runs from static files, works offline, and stores everything in this browser\'s local storage. ' +
      'There is no account, no server and no tracking. The Moreau family and the November 2026 figures are sample data so the site can be explored at once; ' +
      'every figure on every page is real data from the month, computed live from the transactions you see.</p>' +
      '<p><a href="#/">Back to the dashboard</a></p></section>';
    $('#view').innerHTML = html;

    function download(name, text, type) {
      var blob = new Blob([text], { type: type });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
    $('#dl-csv').addEventListener('click', function () {
      var lines = ['date,kind,category,note,amount'];
      sortedTx(state.transactions).forEach(function (tx) {
        var note = '"' + String(tx.note).replace(/"/g, '""') + '"';
        lines.push([tx.date, tx.kind, tx.category, note, tx.amount.toFixed(2)].join(','));
      });
      download('copper-pot-november-2026.csv', lines.join('\n'), 'text/csv');
      $('#dl-msg').textContent = 'CSV downloaded: ' + state.transactions.length + ' transactions.';
    });
    $('#dl-json').addEventListener('click', function () {
      download('copper-pot-november-2026.json', JSON.stringify(state, null, 2), 'application/json');
      $('#dl-msg').textContent = 'JSON downloaded: the full month, budgets, bills and goals.';
    });
    $('#import-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = $('#import-msg');
      try {
        var data = JSON.parse($('#import-text').value);
        if (!data || !Array.isArray(data.transactions) || typeof data.budgets !== 'object') throw new Error('bad shape');
        data.version = COPPER_POT_VERSION;
        state = data;
        saveState(state);
        msg.textContent = 'Imported ' + data.transactions.length + ' transactions. The whole site now shows the new data.';
      } catch (e) {
        msg.textContent = 'That did not look like a Copper Pot JSON export. Nothing was changed.';
      }
    });
    $('#reset-sample').addEventListener('click', function () {
      if (window.confirm('Replace everything with the November 2026 sample data?')) {
        state = sampleState(); saveState(state); render();
      }
    });
    $('#reset-empty').addEventListener('click', function () {
      if (window.confirm('Delete all transactions, bills and goals and start with an empty month?')) {
        state = sampleState();
        state.transactions = []; state.bills = []; state.goals = [];
        state.history = [];
        saveState(state); render();
      }
    });
  }

  /* ---------- router ---------- */

  var ROUTES = {
    dashboard: renderDashboard,
    transactions: renderTransactions,
    budgets: renderBudgets,
    bills: renderBills,
    reports: renderReports,
    manage: renderManage
  };

  function render() {
    var hash = window.location.hash || '#/';
    var route = hash.replace(/^#\/?/, '').split('/')[0] || 'dashboard';
    if (!ROUTES[route]) route = 'dashboard';
    navActive(route);
    ROUTES[route]();
    // No programmatic focus here: moving focus to the container on every
    // route change draws a focus ring around the whole page in screenshots,
    // and the skip link already takes keyboard users straight to #view.
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', render);
  document.addEventListener('DOMContentLoaded', render);
  if (document.readyState !== 'loading') render();
})();

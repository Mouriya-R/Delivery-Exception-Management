
// STATE
/** @type {Array<{id:string, deliveryId:string, customerName:string, issueType:string, priority:string, notes:string, status:string}>} */
const exceptions = [];
let idCounter = 1;

// DOM REFERENCES
   
const form          = document.getElementById('exception-form');
const tbodyEl       = document.getElementById('exceptions-tbody');
const emptyState    = document.getElementById('empty-state');
const filterType    = document.getElementById('filter-type');
const filterStatus  = document.getElementById('filter-status');
const successToast  = document.getElementById('success-toast');

const statTotal    = document.getElementById('stat-total');
const statOpen     = document.getElementById('stat-open');
const statResolved = document.getElementById('stat-resolved');
const statHigh     = document.getElementById('stat-high');

// LIVE CLOCK
   
function updateClock() {
  const clockEl = document.getElementById('live-clock');
  if (!clockEl) return;
  const now = new Date();
  clockEl.textContent = now.toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  });
}
updateClock();
setInterval(updateClock, 1000);

// FORM VALIDATION
   
function clearErrors() {
  document.querySelectorAll('.error-msg').forEach(el => el.classList.remove('visible'));
  document.querySelectorAll('input[type="text"], select, textarea').forEach(el => el.classList.remove('invalid'));
  document.querySelector('.radio-group')?.classList.remove('invalid');
}

function validateForm() {
  let isValid = true;

  const deliveryId   = document.getElementById('delivery-id');
  const customerName = document.getElementById('customer-name');
  const issueType    = document.getElementById('issue-type');
  const priorityChecked = document.querySelector('input[name="priority"]:checked');
  const radioGroup   = document.querySelector('.radio-group');

  clearErrors();

  if (!deliveryId.value.trim()) {
    deliveryId.classList.add('invalid');
    document.getElementById('err-delivery-id').classList.add('visible');
    isValid = false;
  }
  if (!customerName.value.trim()) {
    customerName.classList.add('invalid');
    document.getElementById('err-customer-name').classList.add('visible');
    isValid = false;
  }
  if (!issueType.value) {
    issueType.classList.add('invalid');
    document.getElementById('err-issue-type').classList.add('visible');
    isValid = false;
  }
  if (!priorityChecked) {
    radioGroup.classList.add('invalid');
    document.getElementById('err-priority').classList.add('visible');
    isValid = false;
  }

  return isValid;
}

// FORM SUBMISSION
  
form.addEventListener('submit', function (e) {
  e.preventDefault();

  if (!validateForm()) return;

  const newException = {
    id:           String(idCounter++),
    deliveryId:   document.getElementById('delivery-id').value.trim(),
    customerName: document.getElementById('customer-name').value.trim(),
    issueType:    document.getElementById('issue-type').value,
    priority:     document.querySelector('input[name="priority"]:checked').value,
    notes:        document.getElementById('notes').value.trim(),
    status:       'Open'
  };

  exceptions.push(newException);
  addRowToTable(newException);
  updateStats();
  applyFilters();
  showToast();
  form.reset();
  clearErrors();
});

// ROW CREATION
function addRowToTable(exc) {
  emptyState.classList.add('hidden');

  const tr = document.createElement('tr');
  tr.dataset.id       = exc.id;
  tr.dataset.type     = exc.issueType;
  tr.dataset.status   = exc.status;
  tr.dataset.priority = exc.priority;

  if (exc.priority === 'High') tr.classList.add('high-row');
  tr.classList.add('new-row');
  // remove animation class after it plays
  tr.addEventListener('animationend', () => tr.classList.remove('new-row'), { once: true });

  tr.innerHTML = `
    <td class="col-id">${escapeHtml(exc.deliveryId)}</td>
    <td>${escapeHtml(exc.customerName)}</td>
    <td>${escapeHtml(exc.issueType)}</td>
    <td><span class="badge badge-${exc.priority.toLowerCase()}">${exc.priority}</span></td>
    <td><span class="status-badge status-open">Open</span></td>
    <td>
      <div class="actions-cell">
        <button class="btn-resolve" data-action="resolve">Resolve</button>
        <button class="btn-delete"  data-action="delete">Delete</button>
      </div>
    </td>
  `;

  tbodyEl.prepend(tr);
}

// TABLE ACTIONS — event delegation
tbodyEl.addEventListener('click', function (e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;

  const row = btn.closest('tr');
  const id  = row.dataset.id;
  const action = btn.dataset.action;

  if (action === 'resolve') {
    resolveException(row, id);
  } else if (action === 'delete') {
    deleteException(row, id);
  }
});

function resolveException(row, id) {
  const exc = exceptions.find(e => e.id === id);
  if (!exc || exc.status === 'Resolved') return;

  exc.status = 'Resolved';
  row.dataset.status = 'Resolved';
  row.classList.add('resolved-row');
  row.classList.remove('high-row');

  // Update status badge
  const statusCell = row.querySelector('.status-badge');
  statusCell.textContent = 'Resolved';
  statusCell.className = 'status-badge status-resolved';

  // Disable resolve button
  const resolveBtn = row.querySelector('[data-action="resolve"]');
  resolveBtn.disabled = true;

  updateStats();
  applyFilters();
}

function deleteException(row, id) {
  const confirmed = window.confirm('Are you sure you want to delete this exception record? This action cannot be undone.');
  if (!confirmed) return;

  const idx = exceptions.findIndex(e => e.id === id);
  if (idx !== -1) exceptions.splice(idx, 1);

  row.remove();
  updateStats();
  checkEmptyState();
}

// FILTERS
filterType.addEventListener('change',   applyFilters);
filterStatus.addEventListener('change', applyFilters);

function applyFilters() {
  const typeVal   = filterType.value;
  const statusVal = filterStatus.value;

  const rows = tbodyEl.querySelectorAll('tr');
  let visibleCount = 0;

  rows.forEach(row => {
    const matchType   = (typeVal   === 'all') || (row.dataset.type   === typeVal);
    const matchStatus = (statusVal === 'all') || (row.dataset.status === statusVal);

    if (matchType && matchStatus) {
      row.classList.remove('hidden-row');
      visibleCount++;
    } else {
      row.classList.add('hidden-row');
    }
  });

  // Show empty state if no rows visible
  if (exceptions.length === 0 || visibleCount === 0) {
    emptyState.classList.remove('hidden');
    if (exceptions.length > 0 && visibleCount === 0) {
      emptyState.querySelector('p').textContent = 'No exceptions match the selected filters.';
    } else {
      emptyState.querySelector('p').innerHTML = 'No exceptions logged yet.<br/>Use the form to report a delivery issue.';
    }
  } else {
    emptyState.classList.add('hidden');
  }
}

// STATS UPDATE 
function updateStats() {
  const total    = exceptions.length;
  const openCnt  = exceptions.filter(e => e.status === 'Open').length;
  const resCnt   = exceptions.filter(e => e.status === 'Resolved').length;
  const highCnt  = exceptions.filter(e => e.priority === 'High').length;

  animateCounter(statTotal,    parseInt(statTotal.textContent)    || 0, total);
  animateCounter(statOpen,     parseInt(statOpen.textContent)     || 0, openCnt);
  animateCounter(statResolved, parseInt(statResolved.textContent) || 0, resCnt);
  animateCounter(statHigh,     parseInt(statHigh.textContent)     || 0, highCnt);
}

function animateCounter(el, from, to) {
  const duration = 300;
  const start = performance.now();
  function step(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    el.textContent = Math.round(from + (to - from) * progress);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// EMPTY STATE CHECK 
function checkEmptyState() {
  if (exceptions.length === 0) {
    emptyState.classList.remove('hidden');
    emptyState.querySelector('p').innerHTML = 'No exceptions logged yet.<br/>Use the form to report a delivery issue.';
  } else {
    applyFilters();
  }
}

// SUCCESS TOAST 
let toastTimer = null;
function showToast() {
  successToast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => successToast.classList.remove('visible'), 3000);
}

// UTILITY 
function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

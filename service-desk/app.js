const currentUser = getCurrentUser();

if (!currentUser) {
  window.location.replace("login.html");
  throw new Error("Authentication required.");
}

const STORAGE_KEY = `contractManagementContracts:${currentUser.id}`;

document.title = `${currentUser.name} · Gestão de Contratos`;

const seedContracts = [
  {
    id: "CT-2026-001",
    area: "Obras civis",
    scope: "Reforma da ala administrativa com troca de piso, pintura e adequações de layout.",
    startDate: "2026-05-10",
    deadlineMode: "days",
    deadlineDays: 45,
    endDate: "2026-06-24",
    paymentDays: 30,
    bufferDays: 5,
    dueDate: "2026-07-29",
    status: "Em andamento",
    createdAt: "2026-05-10T09:00:00.000Z",
    updatedAt: "2026-06-10T14:30:00.000Z",
    events: [
      "Contrato cadastrado com prazo de vigência em dias.",
      "Fim estimado calculado e vencimento definido."
    ]
  },
  {
    id: "CT-2026-002",
    area: "Elétrica",
    scope: "Modernização do quadro elétrico principal e revisão de pontos críticos de alimentação.",
    startDate: "2026-04-01",
    deadlineMode: "date",
    deadlineDate: "2026-06-20",
    endDate: "2026-06-20",
    paymentDays: 20,
    bufferDays: 2,
    dueDate: "2026-07-12",
    status: "Concluído",
    createdAt: "2026-04-01T08:00:00.000Z",
    updatedAt: "2026-06-20T11:10:00.000Z",
    events: [
      "Contrato cadastrado com data final definida.",
      "Obra concluída e prazo de pagamento consolidado."
    ]
  }
];

let contracts = loadContracts();
let selectedContractId = contracts[0]?.id ?? null;

const views = document.querySelectorAll(".view");
const tabs = document.querySelectorAll(".tab");
const contractForm = document.querySelector("#contractForm");
const contractList = document.querySelector("#contractList");
const contractDetails = document.querySelector("#contractDetails");
const contractCounter = document.querySelector("#contractCounter");
const deadlineTable = document.querySelector("#deadlineTable");
const contractSearchInput = document.querySelector("#contractSearchInput");
const areaFilter = document.querySelector("#areaFilter");
const statusFilter = document.querySelector("#statusFilter");
const clearFilters = document.querySelector("#clearFilters");
const deadlineSearchInput = document.querySelector("#deadlineSearchInput");
const clearData = document.querySelector("#clearData");
const dashboardKpis = document.querySelector("#dashboardKpis");
const dashboardAreaChart = document.querySelector("#dashboardAreaChart");
const dashboardAreaCards = document.querySelector("#dashboardAreaCards");
const toast = document.querySelector("#toast");

const contractIdField = document.querySelector("#contractId");
const contractAreaField = document.querySelector("#contractArea");
const startDateField = document.querySelector("#startDate");
const paymentDaysField = document.querySelector("#paymentDays");
const deadlineModeField = document.querySelector("#deadlineMode");
const deadlineDaysField = document.querySelector("#deadlineDays");
const deadlineDateField = document.querySelector("#deadlineDate");
const deadlineDaysGroup = document.querySelector("#deadlineDaysGroup");
const deadlineDateGroup = document.querySelector("#deadlineDateGroup");
const scopeField = document.querySelector("#scope");
const previewEndDate = document.querySelector("#previewEndDate");
const previewBuffer = document.querySelector("#previewBuffer");
const previewDueDate = document.querySelector("#previewDueDate");
const previewFormula = document.querySelector("#previewFormula");
const currentUserName = document.querySelector("#currentUserName");
const logoutButton = document.querySelector("#logoutButton");

if (currentUserName) {
  currentUserName.textContent = currentUser.displayName || currentUser.name || currentUser.username;
}

if (logoutButton) {
  logoutButton.addEventListener("click", () => logoutUser("login.html"));
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((item) => item.classList.remove("is-active"));
    views.forEach((view) => view.classList.remove("is-active"));
    tab.classList.add("is-active");
    document.querySelector(`#${tab.dataset.view}`).classList.add("is-active");
    render();
  });
});

deadlineModeField.addEventListener("change", syncDeadlineModeFields);

[contractIdField, contractAreaField, startDateField, paymentDaysField, deadlineModeField, deadlineDaysField, deadlineDateField, scopeField].forEach((field) => {
  field.addEventListener("input", renderContractPreview);
  field.addEventListener("change", renderContractPreview);
});

contractForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const contractId = contractIdField.value.trim();
  const area = contractAreaField.value;
  const startDate = startDateField.value;
  const paymentDays = Number(paymentDaysField.value);
  const deadlineMode = deadlineModeField.value;
  const deadlineDays = Number(deadlineDaysField.value);
  const deadlineDate = deadlineDateField.value;
  const scope = scopeField.value.trim();

  if (!contractId || !area || !startDate || Number.isNaN(paymentDays) || paymentDays < 0 || !scope) {
    showToast("Preencha os campos obrigatórios do contrato.");
    return;
  }

  const endDate = deadlineMode === "days"
    ? calculateDateFromDays(startDate, deadlineDays)
    : deadlineDate;

  if (!endDate) {
    showToast("Informe um prazo ou uma data final válida para a obra.");
    return;
  }

  if (endDate < startDate) {
    showToast("A data de fim da obra não pode ser anterior ao início.");
    return;
  }

  const bufferDays = calculateBufferDays(paymentDays);
  const dueDate = addDays(endDate, paymentDays + bufferDays);

  const existingIndex = contracts.findIndex((contract) => contract.id.toLowerCase() === contractId.toLowerCase());
  const contract = {
    id: contractId,
    ownerId: currentUser.id,
    area,
    scope,
    startDate,
    deadlineMode,
    deadlineDays: deadlineMode === "days" ? deadlineDays : null,
    deadlineDate: deadlineMode === "date" ? deadlineDate : null,
    endDate,
    paymentDays,
    bufferDays,
    dueDate,
    status: inferStatus(endDate, dueDate),
    createdAt: existingIndex >= 0 ? contracts[existingIndex].createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    events: existingIndex >= 0
      ? contracts[existingIndex].events.concat(`Contrato atualizado em ${formatDateTime(new Date().toISOString())}.`)
      : [
          `Contrato cadastrado com ID ${contractId}.`,
          `Vencimento calculado para ${formatDate(dueDate)}.`
        ]
  };

  if (existingIndex >= 0) {
    contracts[existingIndex] = contract;
  } else {
    contracts.unshift(contract);
  }

  selectedContractId = contract.id;
  saveContracts();
  contractForm.reset();
  contractAreaField.value = "";
  deadlineModeField.value = "days";
  syncDeadlineModeFields();
  renderContractPreview();
  showToast(`Contrato ${contract.id} salvo com sucesso.`);
  render();
});

contractForm.addEventListener("reset", () => {
  window.setTimeout(() => {
    deadlineModeField.value = "days";
    syncDeadlineModeFields();
    renderContractPreview();
  }, 0);
});

contractSearchInput.addEventListener("input", renderContractList);
areaFilter.addEventListener("change", renderContractList);
statusFilter.addEventListener("change", renderContractList);
clearFilters.addEventListener("click", () => {
  contractSearchInput.value = "";
  areaFilter.value = "";
  statusFilter.value = "";
  renderContractList();
});

deadlineSearchInput.addEventListener("input", renderDeadlinesTable);
clearData.addEventListener("click", () => {
  contracts = [];
  selectedContractId = null;
  saveContracts();
  showToast("Base local limpa.");
  render();
});

syncDeadlineModeFields();
renderContractPreview();

function loadContracts() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    const initialContracts = seedContracts.map((contract) => ({
      ...contract,
      ownerId: currentUser.id
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialContracts));
    return initialContracts;
  }

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [...seedContracts];
  } catch {
    return [...seedContracts];
  }
}

function saveContracts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(contracts));
}

function render() {
  renderContractList();
  renderContractDetails();
  renderDeadlinesTable();
  renderDashboard();
}

function renderContractPreview() {
  const startDate = startDateField.value;
  const paymentDays = Number(paymentDaysField.value);
  const deadlineMode = deadlineModeField.value;
  const deadlineDays = Number(deadlineDaysField.value);
  const deadlineDate = deadlineDateField.value;

  let endDate = "";
  let bufferDays = 0;
  let dueDate = "";

  if (startDate && !Number.isNaN(paymentDays)) {
    if (deadlineMode === "days" && !Number.isNaN(deadlineDays) && deadlineDays > 0) {
      endDate = calculateDateFromDays(startDate, deadlineDays);
    }

    if (deadlineMode === "date" && deadlineDate) {
      endDate = deadlineDate;
    }

    if (endDate) {
      bufferDays = calculateBufferDays(paymentDays);
      dueDate = addDays(endDate, paymentDays + bufferDays);
    }
  }

  previewEndDate.textContent = endDate ? formatDate(endDate) : "Aguardando dados";
  previewBuffer.textContent = endDate ? `${bufferDays} dias` : "-";
  previewDueDate.textContent = dueDate ? formatDate(dueDate) : "Aguardando dados";
  previewFormula.textContent = endDate ? `Fim da obra + ${paymentDays || 0} dias + ${bufferDays} dias` : "Fim da obra + pagamento + 10%";
}

function syncDeadlineModeFields() {
  const isDaysMode = deadlineModeField.value !== "date";
  deadlineDaysGroup.classList.toggle("is-hidden", !isDaysMode);
  deadlineDateGroup.classList.toggle("is-hidden", isDaysMode);
  deadlineDaysField.required = isDaysMode;
  deadlineDateField.required = !isDaysMode;
}

function renderContractList() {
  const term = contractSearchInput.value.trim().toLowerCase();
  const selectedArea = areaFilter.value;
  const selectedStatus = statusFilter.value;

  const filteredContracts = contracts.filter((contract) => contract.ownerId === currentUser.id).filter((contract) => {
    return (
      matchesSearchTerm(contract, term) &&
      (!selectedArea || contract.area === selectedArea) &&
      (!selectedStatus || contract.status === selectedStatus)
    );
  });

  if (!filteredContracts.some((contract) => contract.id === selectedContractId)) {
    selectedContractId = filteredContracts[0]?.id ?? null;
  }

  contractCounter.textContent = `${filteredContracts.length} contrato${filteredContracts.length === 1 ? "" : "s"}`;

  if (filteredContracts.length === 0) {
    contractList.innerHTML = '<div class="empty-state"><p>Nenhum contrato encontrado.</p></div>';
    return;
  }

  contractList.innerHTML = filteredContracts.map((contract) => `
    <button class="contract-card ${contract.id === selectedContractId ? "is-selected" : ""}" data-contract-id="${escapeHtml(contract.id)}">
      <span class="contract-title">${escapeHtml(contract.id)} · ${escapeHtml(contract.area)}</span>
      <span class="contract-meta">Vence em ${formatDate(contract.dueDate)} · ${escapeHtml(contract.status)}</span>
      <span class="badge-row">
        ${renderBadge(`Fim: ${formatDate(contract.endDate)}`, "badge-neutral")}
        ${renderBadge(`Buffer ${contract.bufferDays}d`, "badge-neutral")}
      </span>
    </button>
  `).join("");

  document.querySelectorAll(".contract-card").forEach((card) => {
    card.addEventListener("click", () => {
      selectedContractId = card.dataset.contractId;
      renderContractList();
      renderContractDetails();
    });
  });
}

function renderContractDetails() {
  const contract = contracts.find((item) => item.id === selectedContractId);

  if (!contract) {
    contractDetails.innerHTML = `
      <div class="empty-state">
        <h3>Selecione um contrato</h3>
        <p>Ao escolher um contrato, você vê os dados completos, o status atual e o histórico de alterações.</p>
      </div>
    `;
    return;
  }

  contractDetails.innerHTML = `
    <div class="details-header">
      <div>
        <p class="eyebrow">Contrato ${escapeHtml(contract.id)}</p>
        <h3>${escapeHtml(contract.area)}</h3>
        <p class="ticket-meta">Início da obra: ${formatDate(contract.startDate)} · Atualizado em ${formatDateTime(contract.updatedAt)}</p>
      </div>
      ${renderBadge(contract.status, statusClass(contract.status), statusIcon(contract.status))}
    </div>

    <div class="details-grid">
      <div class="detail-card">
        <strong>Fim da obra</strong>
        <p>${formatDate(contract.endDate)}</p>
      </div>
      <div class="detail-card">
        <strong>Prazo de pagamento</strong>
        <p>${contract.paymentDays} dias</p>
      </div>
      <div class="detail-card">
        <strong>Buffer de 10%</strong>
        <p>${contract.bufferDays} dias</p>
      </div>
      <div class="detail-card">
        <strong>Vencimento</strong>
        <p>${formatDate(contract.dueDate)}</p>
      </div>
    </div>

    <div class="description-box">
      <strong>Escopo</strong>
      <p>${escapeHtml(contract.scope)}</p>
    </div>

    <div class="history-box">
      <strong>Histórico do contrato</strong>
      <ul>
        ${contract.events.map((event) => `<li class="history-line">${escapeHtml(event)}</li>`).join("")}
      </ul>
    </div>
  `;
}

function renderDeadlinesTable() {
  const term = deadlineSearchInput.value.trim().toLowerCase();

  const filteredContracts = contracts.filter((contract) => contract.ownerId === currentUser.id).filter((contract) => matchesSearchTerm(contract, term));

  deadlineTable.innerHTML = filteredContracts.map((contract) => `
    <tr>
      <td>${escapeHtml(contract.id)}</td>
      <td>${escapeHtml(contract.area)}</td>
      <td>${formatDate(contract.endDate)}</td>
      <td>${contract.paymentDays} dias</td>
      <td>${contract.bufferDays} dias</td>
      <td><strong>${formatDate(contract.dueDate)}</strong></td>
      <td>${renderBadge(contract.status, statusClass(contract.status), statusIcon(contract.status))}</td>
      <td><button class="table-action focus-contract" type="button" data-contract-id="${escapeHtml(contract.id)}">Abrir</button></td>
    </tr>
  `).join("");

  document.querySelectorAll(".focus-contract").forEach((button) => {
    button.addEventListener("click", () => {
      selectedContractId = button.dataset.contractId;
      switchToContractsTab();
      render();
    });
  });
}

function renderDashboard() {
  const dashboardData = buildDashboardData();

  dashboardKpis.innerHTML = [
    {
      label: "Total de contratos",
      value: dashboardData.totalContracts,
      hint: `${dashboardData.activeContracts} ativos`
    },
    {
      label: "Concluídos",
      value: dashboardData.completedContracts,
      hint: `${dashboardData.onTimeContracts} no prazo`
    },
    {
      label: "Vencimentos próximos",
      value: dashboardData.nearDueContracts,
      hint: "Até 15 dias"
    },
    {
      label: "Atrasados",
      value: dashboardData.overdueContracts,
      hint: "Aguardando regularização"
    }
  ].map((item) => `
    <article class="kpi-card">
      <p>${escapeHtml(item.label)}</p>
      <strong>${escapeHtml(String(item.value))}</strong>
      <span>${escapeHtml(item.hint)}</span>
    </article>
  `).join("");

  dashboardAreaChart.innerHTML = dashboardData.areas.map((area) => `
    <article class="category-bar-card">
      <div class="category-bar-head">
        <div>
          <strong>${escapeHtml(area.name)}</strong>
          <p>${area.total} contratos · ${area.completed} concluídos</p>
        </div>
        <span class="category-score ${scoreClass(area.score)}">${area.score}%</span>
      </div>
      <div class="bar-track" aria-hidden="true">
        <div class="bar-fill" style="width: ${area.score}%"></div>
      </div>
      <div class="category-bar-foot">
        <span>${area.overdue} atrasados</span>
        <span>${area.nearDue} próximos de vencer</span>
      </div>
    </article>
  `).join("");

  dashboardAreaCards.innerHTML = dashboardData.areas.map((area) => `
    <article class="team-card">
      <div class="team-card-head">
        <div>
          <p class="eyebrow">${escapeHtml(area.name)}</p>
          <h4>${escapeHtml(area.owner)}</h4>
        </div>
        <span class="team-score ${scoreClass(area.score)}">${area.score}%</span>
      </div>
      <p class="team-summary">${area.total} contratos cadastrados, ${area.completed} concluídos e ${area.overdue} atrasados.</p>
      <ul class="team-metrics">
        <li><strong>${area.avgPaymentDays}d</strong><span>pagamento médio</span></li>
        <li><strong>${formatSignedDays(area.avgDaysToDue)}</strong><span>até o vencimento</span></li>
        <li><strong>${area.nearDue}</strong><span>vencimento próximo</span></li>
      </ul>
    </article>
  `).join("");
}

function buildDashboardData() {
  const areas = ["Obras civis", "Elétrica", "Hidráulica", "Infraestrutura", "Manutenção", "TI", "Outros"];
  const owners = {
    "Obras civis": "Equipe de Obras",
    "Elétrica": "Equipe Elétrica",
    "Hidráulica": "Equipe Hidráulica",
    "Infraestrutura": "Equipe de Infraestrutura",
    "Manutenção": "Equipe de Manutenção",
    "TI": "Equipe de Tecnologia",
    "Outros": "Triagem Geral"
  };

  const today = new Date();
  const userContracts = contracts.filter((contract) => contract.ownerId === currentUser.id);

  const areaStats = areas.map((name) => {
    const groupContracts = userContracts.filter((contract) => contract.area === name);
    const completed = groupContracts.filter((contract) => contract.status === "Concluído");
    const overdue = groupContracts.filter((contract) => isOverdue(contract.dueDate, today));
    const nearDue = groupContracts.filter((contract) => daysBetween(today, contract.dueDate) <= 15 && daysBetween(today, contract.dueDate) >= 0);
    const avgPaymentDays = groupContracts.length
      ? Math.round(groupContracts.reduce((sum, contract) => sum + contract.paymentDays, 0) / groupContracts.length)
      : 0;
    const avgDaysToDue = groupContracts.length
      ? Math.round(groupContracts.reduce((sum, contract) => sum + daysBetween(today, contract.dueDate), 0) / groupContracts.length)
      : 0;
    const completionRate = groupContracts.length ? Math.round((completed.length / groupContracts.length) * 100) : 0;
    const riskPenalty = Math.min(overdue.length * 20 + nearDue.length * 10, 60);
    const score = Math.max(0, Math.min(100, completionRate + (40 - riskPenalty)));

    return {
      name,
      owner: owners[name],
      total: groupContracts.length,
      completed: completed.length,
      overdue: overdue.length,
      nearDue: nearDue.length,
      avgPaymentDays,
      avgDaysToDue,
      score
    };
  });

  const totalContracts = userContracts.length;
  const completedContracts = userContracts.filter((contract) => contract.status === "Concluído").length;
  const activeContracts = totalContracts - completedContracts;
  const overdueContracts = userContracts.filter((contract) => isOverdue(contract.dueDate, today)).length;
  const nearDueContracts = userContracts.filter((contract) => {
    const remainingDays = daysBetween(today, contract.dueDate);
    return remainingDays >= 0 && remainingDays <= 15;
  }).length;
  const onTimeContracts = userContracts.filter((contract) => !isOverdue(contract.dueDate, today)).length;

  return {
    totalContracts,
    completedContracts,
    activeContracts,
    overdueContracts,
    nearDueContracts,
    onTimeContracts,
    areas: areaStats
  };
}

function calculateBufferDays(paymentDays) {
  return Math.max(1, Math.ceil(paymentDays * 0.1));
}

function calculateDateFromDays(startDate, workDays) {
  if (!startDate || Number.isNaN(workDays) || workDays <= 0) {
    return "";
  }

  return addDays(startDate, workDays);
}

function addDays(dateValue, days) {
  const date = new Date(`${dateValue}T00:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function daysBetween(start, end) {
  const startDate = new Date(`${typeof start === "string" ? start : start.toISOString().slice(0, 10)}T00:00:00`);
  const endDate = new Date(`${typeof end === "string" ? end : end.toISOString().slice(0, 10)}T00:00:00`);
  return Math.round((endDate.getTime() - startDate.getTime()) / 86400000);
}

function isOverdue(dueDate, referenceDate = new Date()) {
  return daysBetween(referenceDate, dueDate) < 0;
}

function inferStatus(endDate, dueDate) {
  const today = new Date();

  if (isOverdue(dueDate, today)) {
    return "Em atraso";
  }

  if (isOverdue(endDate, today)) {
    return "Concluído";
  }

  return "Em andamento";
}

function matchesSearchTerm(contract, term) {
  if (!term) return true;

  return (
    contract.id.toLowerCase().includes(term) ||
    contract.area.toLowerCase().includes(term) ||
    contract.scope.toLowerCase().includes(term) ||
    contract.status.toLowerCase().includes(term)
  );
}

function renderBadge(label, className, iconName) {
  return `
    <span class="badge ${className}">
      ${iconSvg(iconName)}
      <span>${escapeHtml(label)}</span>
    </span>
  `;
}

function statusIcon(status) {
  const icons = {
    "Em andamento": "clock",
    "Concluído": "check",
    "Em atraso": "alert"
  };

  return icons[status] ?? "circle";
}

function iconSvg(name) {
  const icons = {
    alert: '<path d="M12 4 3.5 19h17L12 4Z"></path><path d="M12 9v4"></path><path d="M12 16h.01"></path>',
    check: '<path d="M20 6 9 17l-5-5"></path>',
    circle: '<circle cx="12" cy="12" r="7"></circle>',
    clock: '<circle cx="12" cy="12" r="8"></circle><path d="M12 7v5l3 2"></path>'
  };

  return `<svg class="badge-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] ?? icons.circle}</svg>`;
}

function statusClass(status) {
  return `status-${status.toLowerCase().replaceAll(" ", "-")}`;
}

function scoreClass(score) {
  if (score >= 80) return "score-good";
  if (score >= 60) return "score-warning";
  return "score-bad";
}

function formatDate(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short"
  }).format(new Date(`${value}T00:00:00`));
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(value));
}

function formatSignedDays(value) {
  if (value > 0) return `${value}d`;
  if (value < 0) return `${Math.abs(value)}d atras`;
  return "0d";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.hideTimer);
  showToast.hideTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function switchToContractsTab() {
  tabs.forEach((item) => item.classList.remove("is-active"));
  views.forEach((view) => view.classList.remove("is-active"));
  document.querySelector('[data-view="contractsView"]').classList.add("is-active");
  document.querySelector("#contractsView").classList.add("is-active");
}

render();
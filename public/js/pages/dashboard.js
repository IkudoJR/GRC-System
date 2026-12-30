/* ═══ Dashboard Page ═══ */
const DashboardPage = {
  view: 'residual',
  risks: [],

  async render() {
    const el = document.getElementById('main-content');
    el.innerHTML = Components.spinner();
    try {
      const canReadRisks = Components.canDo('RISK', 'read');
      const [stats, risks] = await Promise.all([
        API.stats(),
        canReadRisks ? API.risks.list() : [],
        canReadRisks ? RiskMatrix.load() : null
      ]);
      this.risks = risks.filter((r) => r.status !== 'CLOSED');

      const c = stats.counts;
      const urgent = (stats.risksByLevel?.HIGH || 0) + (stats.risksByLevel?.VERY_HIGH || 0);
      const implemented = stats.controlsByStatus?.IMPLEMENTED || 0;

      el.innerHTML = `
        <div class="page-header"><div><h1>Dashboard</h1><p>Which risks need attention first, and what is being done about them</p></div></div>
        <div class="stats-grid">
          ${stats.risksByLevel ? this.statCard('High or very high risks', urgent, `of ${c.risks} risks`, '#/risks') : ''}
          ${stats.risksByLevel ? this.statCard('Overdue treatments', stats.overdueRisks, 'past their due date', '#/risks') : ''}
          ${stats.controlsByStatus ? this.statCard('Controls in place', implemented, `of ${c.controls} controls`, '#/controls') : ''}
          ${c.assets !== undefined ? this.statCard('Assets', c.assets, 'in the inventory', '#/assets') : ''}
        </div>
        <div class="dashboard-grid">
          ${stats.topRisks ? `<div class="dash-card">
            <div class="dash-card-head"><h3>Risk matrix</h3>
              <div class="segmented" role="group" aria-label="Rating to show">
                ${this.viewButton('inherent', 'Before controls')}${this.viewButton('residual', 'With controls')}
              </div></div>
            <div id="matrix">${RiskMatrix.html(this.risks, this.view)}</div>
          </div>
          <div class="dash-card">
            <h3>Top risks</h3><p class="card-note">By residual risk, then by the priority set in the register</p>
            <div class="recent-list">${stats.topRisks.map((r) => this.topRisk(r)).join('') || '<p class="no-related">No active risks</p>'}</div>
          </div>` : ''}
          ${stats.frameworks ? `<div class="dash-card">
            <h3>Compliance by framework</h3>
            ${this.frameworks(stats.frameworks)}
          </div>` : ''}
          ${stats.controlsByStatus ? `<div class="dash-card">
            <h3>Controls by status</h3>
            ${this.chartBars(stats.controlsByStatus, c.controls, ['IMPLEMENTED','PLANNED','NOT_IMPLEMENTED'])}
          </div>` : ''}
        </div>`;
    } catch (e) { el.innerHTML = Components.error(e); }
  },

  viewButton(view, label) {
    return `<button data-view="${view}" class="${this.view === view ? 'active' : ''}" aria-pressed="${this.view === view}"
      onclick="DashboardPage.setView('${view}')">${label}</button>`;
  },

  setView(view) {
    this.view = view;
    document.getElementById('matrix').innerHTML = RiskMatrix.html(this.risks, view);
    document.querySelectorAll('.segmented button').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === view);
      b.setAttribute('aria-pressed', b.dataset.view === view);
    });
  },

  statCard(label, value, note, link) {
    return `<a class="stat-card" href="${link}">
      <div class="stat-label">${label}</div>
      <div class="stat-value">${value}</div>
      <div class="stat-note">${note}</div>
    </a>`;
  },

  topRisk(r) {
    const due = r.dueDate ? `, due ${Utils.formatDate(r.dueDate)}` : '';
    return `<div class="recent-item" onclick="RisksPage.showDetail(${r.id})">
      <div><div class="recent-item-name">${Utils.escapeHtml(r.ref)} ${Utils.escapeHtml(r.name)}</div>
        <div class="recent-item-meta">${Utils.escapeHtml(r.owner || 'No owner')}${due}${r.overdue ? ' <b class="overdue">Overdue</b>' : ''}</div></div>
      ${Utils.badge(r.residualRisk)}
    </div>`;
  },

  frameworks(rows) {
    if (!rows.length) return '<p class="no-related">No requirements yet</p>';
    const statuses = ['COMPLIANT', 'PARTIAL', 'NON_COMPLIANT', 'NOT_ASSESSED'];
    return `<div class="framework-list">${rows.map((f) => {
      const parts = statuses.filter((s) => f.byStatus[s]).map((s) =>
        `<div class="seg ${s.toLowerCase()}" style="flex:${f.byStatus[s]}" title="${Utils.label(s)}: ${f.byStatus[s]}">${f.byStatus[s]}</div>`).join('');
      const note = f.applicable
        ? `${f.byStatus.COMPLIANT || 0} of ${f.applicable} compliant`
        : 'Not applicable';
      return `<div><div class="framework-name"><span>${Utils.escapeHtml(f.name)} <small>${Utils.escapeHtml(f.version)}</small></span><span>${note}</span></div>
        <div class="seg-bar">${parts || '<div class="seg not_applicable" style="flex:1">Out of scope</div>'}</div></div>`;
    }).join('')}</div>
    <div class="matrix-legend">${statuses.map((s) => `<span><i class="${s.toLowerCase()}"></i>${Utils.label(s)}</span>`).join('')}</div>`;
  },

  chartBars(data, total, keys) {
    if (!total) return '<p class="no-related">No data yet</p>';
    return `<div class="chart-bars">${keys.map((k) => {
      const count = data[k] || 0;
      return `<div class="chart-bar-row">
        <span class="chart-bar-label">${Utils.label(k)}</span>
        <div class="chart-bar-track"><div class="chart-bar-fill ${k.toLowerCase()}" style="width:${(count / total) * 100}%"></div></div>
        <span class="chart-bar-value">${count}</span>
      </div>`;
    }).join('')}</div>`;
  }
};

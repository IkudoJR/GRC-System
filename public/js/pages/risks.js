/* ═══ Risks Page ═══ */
const RisksPage = {
  sortKey: 'residualRisk',
  sortAsc: false,
  items: [],

  toggleSort(key) {
    if (this.sortKey === key) this.sortAsc = !this.sortAsc;
    else { this.sortKey = key; this.sortAsc = !key.endsWith('Risk'); } // the highest risks first
    this.render(document.getElementById('search-input')?.value || '');
  },

  sorted(risks) {
    const value = (r) => {
      if (this.sortKey.endsWith('Risk')) return RiskMatrix.rank(r[this.sortKey]);
      if (this.sortKey === 'dueDate') return r.dueDate || '9999';
      return String(r[this.sortKey] || '').toLowerCase();
    };
    return [...risks].sort((a, b) => {
      const [x, y] = [value(a), value(b)];
      const order = x < y ? -1 : x > y ? 1 : 0;
      return (this.sortAsc ? order : -order) || (a.priority || 9999) - (b.priority || 9999) || a.ref.localeCompare(b.ref);
    });
  },

  async render(search) {
    const el = document.getElementById('main-content');
    el.innerHTML = `<div class="page-header"><div><h1>Risk register</h1><p>Rated with the NIST SP 800-30 matrix, before and after the current controls</p></div>
      <div class="page-actions">${Components.searchBar('Search risks...', 'RisksPage.render', search)}
      <button class="btn btn-ghost" onclick="RisksPage.exportCsv()">Export CSV</button>
      ${Components.canDo('RISK', 'create') ? Components.addButton('Add Risk', 'RisksPage.showForm()') : ''}</div></div>
      <div id="risks-table">${Components.spinner()}</div>`;
    try {
      const [risks] = await Promise.all([API.risks.list(search), RiskMatrix.load()]);
      this.items = this.sorted(risks);
      const rows = this.items.map((r) => `<tr onclick="RisksPage.showDetail(${r.id})">
        <td class="nowrap">${Utils.escapeHtml(r.ref)}</td>
        <td>${Utils.escapeHtml(r.name)}${Components.hiddenBadge(r)}${r.warnings.length ? ' <span class="warn-dot" title="Check this rating">!</span>' : ''}</td>
        <td class="table-hide-mobile">${Utils.badge(r.inherentRisk)}</td>
        <td>${Utils.badge(r.residualRisk)}</td>
        <td class="table-hide-mobile">${Utils.escapeHtml(r.owner || '—')}</td>
        <td class="table-hide-mobile nowrap">${Utils.formatDate(r.dueDate)}${r.overdue ? ' <b class="overdue">Overdue</b>' : ''}</td>
        <td>${Utils.badge(r.status)}</td></tr>`).join('');
      const th = (key, label, cls = '') => {
        const arrow = this.sortKey === key ? (this.sortAsc ? ' ↑' : ' ↓') : '';
        return `<th class="sortable ${cls}" onclick="RisksPage.toggleSort('${key}')">${label}${arrow}</th>`;
      };
      document.getElementById('risks-table').innerHTML = this.items.length
        ? `<div class="table-container"><table class="data-table"><thead><tr>${th('ref', 'ID')}${th('name', 'Risk')}${th('inherentRisk', 'Inherent', 'table-hide-mobile')}${th('residualRisk', 'Residual')}${th('owner', 'Owner', 'table-hide-mobile')}${th('dueDate', 'Due', 'table-hide-mobile')}${th('status', 'Status')}</tr></thead><tbody>${rows}</tbody></table></div>`
        : Components.emptyState('No risks found');
    } catch (e) { document.getElementById('risks-table').innerHTML = Components.error(e); }
  },

  exportCsv() {
    const header = ['ID', 'Risk', 'Risk statement', 'Evidence', 'Inherent likelihood', 'Inherent impact', 'Inherent risk',
      'Residual likelihood', 'Residual impact', 'Residual risk', 'Priority', 'Treatment', 'Treatment plan', 'Owner', 'Due date',
      'Status', 'Uncertainty', 'Assets', 'Controls'];
    const names = (links, key) => (links || []).map((l) => l[key].name).join('; ');
    const rows = this.items.map((r) => [r.ref, r.name, r.description, r.evidence,
      Utils.label(r.inherentLikelihood), Utils.label(r.inherentImpact), Utils.label(r.inherentRisk),
      Utils.label(r.residualLikelihood), Utils.label(r.residualImpact), Utils.label(r.residualRisk), r.priority,
      Utils.label(r.treatment), r.treatmentPlan, r.owner, (r.dueDate || '').slice(0, 10), Utils.label(r.status), r.uncertainty,
      names(r.assets, 'asset'), names(r.controls, 'control')]);
    Utils.downloadCsv('risk-register.csv', [header, ...rows]);
  },

  rating(title, likelihood, impact, risk) {
    return `<div class="rating"><div class="rating-title">${title}</div>${Utils.badge(risk)}
      <div class="rating-parts">Likelihood: ${Utils.label(likelihood)}<br>Impact: ${Utils.label(impact)}</div></div>`;
  },

  async showDetail(id) {
    try {
      const r = await API.risks.get(id);
      const assets = r.assets?.map((a) => a.asset) || [];
      const controls = r.controls?.map((c) => c.control) || [];
      const requirements = Components.unique(controls.flatMap((c) => (c.compliances || []).map((x) => x.compliance)));
      const text = (label, value) => (value ? `<div class="detail-item detail-full"><label>${label}</label><p>${Utils.escapeHtml(value)}</p></div>` : '');
      Components.openModal(`${Utils.escapeHtml(r.ref)} ${Utils.escapeHtml(r.name)}${Components.hiddenBadge(r)}`, `
        ${Components.warnings(r.warnings)}
        <div class="ratings">
          ${this.rating('Inherent risk', r.inherentLikelihood, r.inherentImpact, r.inherentRisk)}
          <div class="rating-arrow">→</div>
          ${this.rating('Residual risk', r.residualLikelihood, r.residualImpact, r.residualRisk)}
        </div>
        <div class="detail-grid">
          ${text('Risk statement', r.description)}
          <div class="detail-item"><label>Owner</label><span>${Utils.escapeHtml(r.owner || '—')}</span></div>
          <div class="detail-item"><label>Due date</label><span>${Utils.formatDate(r.dueDate)}${r.overdue ? ' <b class="overdue">Overdue</b>' : ''}</span></div>
          <div class="detail-item"><label>Treatment</label>${Utils.badge(r.treatment)}</div>
          <div class="detail-item"><label>Status</label>${Utils.badge(r.status)}</div>
          <div class="detail-item"><label>Priority</label><span>${r.priority || '—'}</span></div>
          ${text(r.treatment === 'ACCEPT' ? 'Reason for accepting' : 'Treatment plan', r.treatmentPlan)}
          ${text('Still to check', r.uncertainty)}
          ${text('Evidence', r.evidence)}
        </div>
        ${Components.related('Affected assets', assets.map((a) => Components.tag('AssetsPage', a.id, a.name, a.classification)))}
        ${Components.related('Controls', controls.map((c) => Components.tag('ControlsPage', c.id, c.name, c.status)))}
        ${Components.related('Requirements these controls support', requirements.map((q) => Components.tag('CompliancePage', q.id, `${q.framework.name} ${q.reference}`, q.status)))}`,
        `${Components.canDo('RISK', 'update') ? `<button class="btn btn-ghost" onclick="RisksPage.showForm(${r.id})">Edit</button>` : ''}
         ${Components.canDo('RISK', 'delete') ? `<button class="btn btn-danger btn-sm" onclick="RisksPage.remove(${r.id})">Delete</button>` : ''}`);
    } catch (e) { Utils.toast(e.message, 'error'); }
  },

  async showForm(id) {
    try {
      await RiskMatrix.load();
      const risk = id ? await API.risks.get(id) : {
        inherentLikelihood: 'MODERATE', inherentImpact: 'MODERATE',
        residualLikelihood: 'MODERATE', residualImpact: 'MODERATE',
        treatment: 'MITIGATE', status: 'OPEN'
      };
      const [assets, controls] = await Promise.all([
        Components.canDo('ASSET', 'read') ? API.assets.list() : [],
        Components.canDo('CONTROL', 'read') ? API.controls.list() : []
      ]);
      const level = (field, label) => `<div class="form-group"><label for="f-${field}">${label}</label>
        <select id="f-${field}" onchange="RisksPage.updateRatings()">${Components.options(RiskMatrix.levels, risk[field])}</select></div>`;
      const area = (field, label, hint = '') => `<div class="form-group"><label for="f-${field}">${label}</label>
        <textarea id="f-${field}" placeholder="${hint}">${Utils.escapeHtml(risk[field])}</textarea></div>`;

      Components.openModal(id ? `Edit ${Utils.escapeHtml(risk.ref)}` : 'New Risk', `
        <div class="form-group"><label for="f-name">Name</label><input id="f-name" value="${Utils.escapeHtml(risk.name)}"></div>
        ${area('description', 'Risk statement', 'If [event], then [effect on the business], because [weakness].')}
        <div class="form-row">
          <div class="form-group"><label for="f-evidence">Evidence</label><input id="f-evidence" value="${Utils.escapeHtml(risk.evidence)}"></div>
          <div class="form-group"><label for="f-priority">Priority (1 = first)</label><input type="number" min="1" id="f-priority" value="${Utils.escapeHtml(risk.priority)}"></div>
        </div>
        <fieldset><legend>Inherent risk: before any controls</legend>
          <div class="form-row">${level('inherentLikelihood', 'Likelihood')}${level('inherentImpact', 'Impact')}</div>
          <div class="rating-result">Result: <span id="r-inherent"></span></div></fieldset>
        <fieldset><legend>Residual risk: with the controls that work today</legend>
          <div class="form-row">${level('residualLikelihood', 'Likelihood')}${level('residualImpact', 'Impact')}</div>
          <div class="rating-result">Result: <span id="r-residual"></span></div></fieldset>
        <div class="form-row">
          <div class="form-group"><label for="f-treatment">Treatment</label><select id="f-treatment">${Components.options(['MITIGATE','TRANSFER','ACCEPT','AVOID'], risk.treatment)}</select></div>
          <div class="form-group"><label for="f-status">Status</label><select id="f-status">${Components.options(['OPEN','IN_TREATMENT','MITIGATED','ACCEPTED','CLOSED'], risk.status)}</select></div>
        </div>
        ${area('treatmentPlan', 'Treatment plan, or the reason for accepting')}
        <div class="form-row">
          <div class="form-group"><label for="f-owner">Owner</label><input id="f-owner" value="${Utils.escapeHtml(risk.owner)}"></div>
          <div class="form-group"><label for="f-dueDate">Due date</label><input type="date" id="f-dueDate" value="${(risk.dueDate || '').slice(0, 10)}"></div>
        </div>
        ${area('uncertainty', 'Still to check')}
        <div class="form-group"><label>Affected assets</label>${Components.multiSelect('f-assets', assets, risk.assets?.map((a) => a.assetId))}</div>
        <div class="form-group"><label>Controls</label>${Components.multiSelect('f-controls', controls, risk.controls?.map((c) => c.controlId))}</div>`,
        `${Components.hiddenToggle(risk)}
         <button class="btn btn-ghost" onclick="Components.closeModal()">Cancel</button>
         <button class="btn btn-primary" onclick="RisksPage.save(${id || 'null'})">Save</button>`);
      this.updateRatings();
    } catch (e) { Utils.toast(e.message, 'error'); }
  },

  /** Shows the level while the user chooses. The server calculates it again when saving. */
  updateRatings() {
    const value = (field) => document.getElementById(`f-${field}`).value;
    for (const kind of ['inherent', 'residual']) {
      document.getElementById(`r-${kind}`).innerHTML = Utils.badge(RiskMatrix.rate(value(`${kind}Likelihood`), value(`${kind}Impact`)));
    }
  },

  async save(id) {
    const fields = ['name', 'description', 'evidence', 'priority', 'inherentLikelihood', 'inherentImpact', 'residualLikelihood',
      'residualImpact', 'treatment', 'status', 'treatmentPlan', 'owner', 'dueDate', 'uncertainty'];
    const data = Object.fromEntries(fields.map((f) => [f, document.getElementById(`f-${f}`).value.trim()]));
    data.assetIds = Components.getSelectedIds('f-assets');
    data.controlIds = Components.getSelectedIds('f-controls');
    if (App.currentUser?.role === 'ADMIN') data.isHidden = Components.isHiddenSelected();
    try {
      if (id) await API.risks.update(id, data); else await API.risks.create(data);
      Components.closeModal();
      Utils.toast(id ? 'Risk updated. The old version is in the archive.' : 'Risk created');
      Router.navigate();
    } catch (e) { Utils.toast(e.message, 'error'); } // the form stays open, so nothing is lost
  },

  remove(id) {
    Components.openModal('Delete this risk?',
      '<p class="modal-text">A copy stays in the archive, where an administrator can restore it.</p>',
      `<button class="btn btn-ghost" onclick="Components.closeModal()">Cancel</button>
       <button class="btn btn-danger" onclick="RisksPage.executeRemove(${id})">Delete</button>`);
  },

  async executeRemove(id) {
    try { await API.risks.delete(id); Components.closeModal(); Utils.toast('Risk deleted'); Router.navigate(); }
    catch (e) { Utils.toast(e.message, 'error'); }
  }
};

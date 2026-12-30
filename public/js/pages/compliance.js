/* ═══ Compliance Page ═══ */
const CompliancePage = {
  frameworkId: '',
  items: [],
  STATUSES: ['COMPLIANT', 'PARTIAL', 'NON_COMPLIANT', 'NOT_ASSESSED', 'NOT_APPLICABLE'],

  async render(search) {
    const el = document.getElementById('main-content');
    el.innerHTML = `<div class="page-header"><div><h1>Compliance</h1><p>Requirements by framework, and the controls that support them</p></div>
      <div class="page-actions"><select id="framework-filter" class="filter" aria-label="Framework" onchange="CompliancePage.setFramework(this.value)"><option value="">All frameworks</option></select>
      ${Components.searchBar('Search requirements...', 'CompliancePage.render', search)}
      ${Components.canDo('COMPLIANCE', 'create') ? Components.addButton('Add Requirement', 'CompliancePage.showForm()') : ''}</div></div>
      <div id="comp-table">${Components.spinner()}</div>`;
    try {
      const [items, frameworks] = await Promise.all([API.compliance.list(search), API.compliance.frameworks()]);
      this.items = items;
      document.getElementById('framework-filter').innerHTML = `<option value="">All frameworks</option>${frameworks.map((f) =>
        `<option value="${f.id}" ${String(f.id) === this.frameworkId ? 'selected' : ''}>${Utils.escapeHtml(`${f.name} (${f.version})`)}</option>`).join('')}`;
      this.renderTable();
    } catch (e) { document.getElementById('comp-table').innerHTML = Components.error(e); }
  },

  setFramework(id) {
    this.frameworkId = id;
    this.renderTable();
  },

  renderTable() {
    // A.5.9 comes before A.5.10, so the numbers are compared as numbers.
    const items = this.items
      .filter((c) => !this.frameworkId || String(c.frameworkId) === this.frameworkId)
      .sort((a, b) => a.frameworkId - b.frameworkId || a.reference.localeCompare(b.reference, 'en', { numeric: true }));
    const rows = items.map((c) => `<tr onclick="CompliancePage.showDetail(${c.id})">
      <td class="table-hide-mobile nowrap">${Utils.escapeHtml(c.framework.name)}</td>
      <td class="nowrap">${Utils.escapeHtml(c.reference)}</td>
      <td>${Utils.escapeHtml(c.requirement)}${Components.hiddenBadge(c)}${c.warnings.length ? ' <span class="warn-dot" title="Check this status">!</span>' : ''}</td>
      <td>${Utils.badge(c.status)}</td>
      <td class="table-hide-mobile">${c.controls?.length || 0}</td></tr>`).join('');
    document.getElementById('comp-table').innerHTML = items.length
      ? `<div class="table-container"><table class="data-table"><thead><tr><th class="table-hide-mobile">Framework</th><th>Reference</th><th>Requirement</th><th>Status</th><th class="table-hide-mobile">Controls</th></tr></thead><tbody>${rows}</tbody></table></div>`
      : Components.emptyState('No requirements found');
  },

  async showDetail(id) {
    try {
      const c = await API.compliance.get(id);
      const controls = c.controls?.map((x) => x.control) || [];
      const risks = Components.unique(controls.flatMap((ct) => (ct.risks || []).map((r) => r.risk)));
      const assets = Components.unique(risks.flatMap((r) => (r.assets || []).map((a) => a.asset)));
      Components.openModal(`${Utils.escapeHtml(c.framework.name)} ${Utils.escapeHtml(c.reference)}${Components.hiddenBadge(c)}`, `
        ${Components.warnings(c.warnings)}
        <div class="detail-grid">
          <div class="detail-item detail-full"><label>Requirement</label><p>${Utils.escapeHtml(c.requirement)}</p></div>
          <div class="detail-item detail-full"><label>What it asks for</label><p>${Utils.escapeHtml(c.description)}</p></div>
          <div class="detail-item"><label>Status</label>${Utils.badge(c.status)}</div>
          <div class="detail-item"><label>Version</label><span>${Utils.escapeHtml(c.framework.version)}</span></div>
          ${c.justification ? `<div class="detail-item detail-full"><label>Reason</label><p>${Utils.escapeHtml(c.justification)}</p></div>` : ''}
        </div>
        ${Components.related('Controls', controls.map((ct) => Components.tag('ControlsPage', ct.id, ct.name, ct.status)))}
        ${Components.related('Risks these controls treat', risks.map((r) => Components.tag('RisksPage', r.id, `${r.ref} ${r.name}`, r.residualRisk)))}
        ${Components.related('Assets behind those risks', assets.map((a) => Components.tag('AssetsPage', a.id, a.name)))}`,
        `${Components.canDo('COMPLIANCE', 'update') ? `<button class="btn btn-ghost" onclick="CompliancePage.showForm(${c.id})">Edit</button>` : ''}
         ${Components.canDo('COMPLIANCE', 'delete') ? `<button class="btn btn-danger btn-sm" onclick="CompliancePage.remove(${c.id})">Delete</button>` : ''}`);
    } catch (e) { Utils.toast(e.message, 'error'); }
  },

  async showForm(id) {
    try {
      const [c, frameworks, controls] = await Promise.all([
        id ? API.compliance.get(id) : { status: 'NOT_ASSESSED', frameworkId: Number(this.frameworkId) },
        API.compliance.frameworks(),
        Components.canDo('CONTROL', 'read') ? API.controls.list() : []
      ]);
      Components.openModal(id ? 'Edit Requirement' : 'New Requirement', `
        <div class="form-row">
          <div class="form-group"><label for="f-frameworkId">Framework</label><select id="f-frameworkId">${frameworks.map((f) =>
            `<option value="${f.id}" ${f.id === c.frameworkId ? 'selected' : ''}>${Utils.escapeHtml(`${f.name} (${f.version})`)}</option>`).join('')}</select></div>
          <div class="form-group"><label for="f-reference">Reference</label><input id="f-reference" placeholder="A.8.13" value="${Utils.escapeHtml(c.reference)}"></div>
        </div>
        <div class="form-group"><label for="f-requirement">Requirement</label><input id="f-requirement" value="${Utils.escapeHtml(c.requirement)}"></div>
        <div class="form-group"><label for="f-description">What it asks for</label><textarea id="f-description">${Utils.escapeHtml(c.description)}</textarea></div>
        <div class="form-group"><label for="f-status">Status</label><select id="f-status">${Components.options(this.STATUSES, c.status)}</select></div>
        <div class="form-group"><label for="f-justification">Reason (required if it is not applicable)</label><textarea id="f-justification">${Utils.escapeHtml(c.justification)}</textarea></div>
        <div class="form-group"><label>Controls</label>${Components.multiSelect('f-ctrls', controls, c.controls?.map((x) => x.controlId))}</div>`,
        `${Components.hiddenToggle(c)}
         <button class="btn btn-ghost" onclick="Components.closeModal()">Cancel</button>
         <button class="btn btn-primary" onclick="CompliancePage.save(${id || 'null'})">Save</button>`);
    } catch (e) { Utils.toast(e.message, 'error'); }
  },

  async save(id) {
    const fields = ['frameworkId', 'reference', 'requirement', 'description', 'status', 'justification'];
    const data = Object.fromEntries(fields.map((f) => [f, document.getElementById(`f-${f}`).value.trim()]));
    data.controlIds = Components.getSelectedIds('f-ctrls');
    if (App.currentUser?.role === 'ADMIN') data.isHidden = Components.isHiddenSelected();
    try {
      if (id) await API.compliance.update(id, data); else await API.compliance.create(data);
      Components.closeModal();
      Utils.toast(id ? 'Requirement updated. The old version is in the archive.' : 'Requirement created');
      Router.navigate();
    } catch (e) { Utils.toast(e.message, 'error'); }
  },

  remove(id) {
    Components.openModal('Delete this requirement?',
      '<p class="modal-text">A copy stays in the archive, where an administrator can restore it.</p>',
      `<button class="btn btn-ghost" onclick="Components.closeModal()">Cancel</button>
       <button class="btn btn-danger" onclick="CompliancePage.executeRemove(${id})">Delete</button>`);
  },

  async executeRemove(id) {
    try { await API.compliance.delete(id); Components.closeModal(); Utils.toast('Requirement deleted'); Router.navigate(); }
    catch (e) { Utils.toast(e.message, 'error'); }
  }
};

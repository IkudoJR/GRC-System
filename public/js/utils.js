/* ═══ Utility Functions ═══ */
const Utils = {
  $(sel) { return document.querySelector(sel); },
  $$(sel) { return document.querySelectorAll(sel); },

  formatDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' });
  },

  /** VERY_HIGH becomes "Very high". */
  label(val) {
    if (val === 'NON_COMPLIANT') return 'Non-compliant';
    const text = String(val).replace(/_/g, ' ').toLowerCase();
    return text.charAt(0).toUpperCase() + text.slice(1);
  },

  badge(val) {
    if (!val) return '';
    const cls = String(val).toLowerCase().replace(/[^a-z_]/g, '');
    return `<span class="badge badge-${cls}">${this.escapeHtml(this.label(val))}</span>`;
  },

  toast(msg, type = 'success') {
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    const icons = { success:'✓', error:'✕', info:'ℹ' };
    t.textContent = `${icons[type] || ''} ${msg}`; // textContent, so a message can never run as code
    document.getElementById('toast-container').appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 4000);
  },

  /**
   * Makes text safe to put inside HTML, also inside an attribute.
   * Every value that comes from the database goes through this.
   */
  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    const entities = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
    return String(str).replace(/[&<>"']/g, (c) => entities[c]);
  },

  /** Shortens a text and makes it safe. */
  truncate(str, len = 60) {
    if (!str) return '';
    return this.escapeHtml(str.length > len ? str.substring(0, len) + '…' : str);
  },

  /** Downloads rows as a CSV file. The first row is the header. */
  downloadCsv(filename, rows) {
    const cell = (value) => {
      let text = value === null || value === undefined ? '' : String(value);
      // Excel runs a cell that starts with one of these as a formula.
      if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };
    const csv = '\ufeff' + rows.map((row) => row.map(cell).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
};

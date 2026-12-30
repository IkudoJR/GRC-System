/* ═══ Risk matrix (NIST SP 800-30 Rev. 1, Table I-2) ═══ */
const RiskMatrix = {
  levels: [],
  table: {},

  /** The matrix comes from the server, so there is only one copy of it. */
  async load() {
    if (this.levels.length) return;
    const { levels, matrix } = await API.risks.matrix();
    this.levels = levels;
    this.table = matrix;
  },

  rate(likelihood, impact) {
    return this.table[likelihood]?.[this.levels.indexOf(impact)] || '';
  },

  rank(level) { return this.levels.indexOf(level); },

  /** Draws the 5x5 matrix with each risk in its cell. kind is "residual" or "inherent". */
  html(risks, kind) {
    const rows = [...this.levels].reverse().map((likelihood) => {
      const cells = this.levels.map((impact) => {
        const level = this.rate(likelihood, impact);
        const here = risks.filter((r) => r[`${kind}Likelihood`] === likelihood && r[`${kind}Impact`] === impact);
        const chips = here.map((r) => `<button class="matrix-risk" onclick="RisksPage.showDetail(${r.id})"
          title="${Utils.escapeHtml(`${r.ref} ${r.name}`)}">${Utils.escapeHtml(r.ref)}</button>`).join('');
        return `<td class="matrix-cell level-${level.toLowerCase()}"
          title="Likelihood ${Utils.label(likelihood)}, impact ${Utils.label(impact)}: ${Utils.label(level)} risk">${chips}</td>`;
      }).join('');
      return `<tr><th scope="row">${Utils.label(likelihood)}</th>${cells}</tr>`;
    }).join('');

    const legend = [...this.levels].reverse()
      .map((level) => `<span><i class="level-${level.toLowerCase()}"></i>${Utils.label(level)}</span>`).join('');

    return `<div class="matrix-scroll"><table class="matrix">
        <caption>Rows: likelihood. Columns: impact.</caption>
        <tbody>${rows}</tbody>
        <tfoot><tr><td></td>${this.levels.map((impact) => `<th scope="col">${Utils.label(impact)}</th>`).join('')}</tr></tfoot>
      </table></div>
      <div class="matrix-legend"><b>Risk level</b>${legend}</div>`;
  }
};

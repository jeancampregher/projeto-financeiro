/* FinMonitor - Utilities */
const Utils = (() => {
  function formatBRL(value) {
    const n = parseFloat(value) || 0;
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function formatDate(dateStr) {
    if (!dateStr) return '-';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function parseLocalDate(str) {
    if (!str) return null;
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  /**
   * Calcula o status efetivo de um lançamento:
   * - 'deduzido' → despesas quitadas (type=pagar marcado pago, ou type=pago)
   * - 'recebido' → receitas recebidas (receber, salario, outras_rendas)
   * - 'atrasado' → aberto com vencimento passado (só despesas)
   * - 'aberto'   → ainda pendente
   */
  function calcStatus(tx) {
    // Status já finalizado armazenado explicitamente
    if (tx.status === 'deduzido') return 'deduzido';
    if (tx.status === 'recebido') return 'recebido';
    // Legado: 'pago' → 'deduzido' para despesas, 'recebido' para receitas
    if (tx.status === 'pago') {
      return isExpenseType(tx.type) || tx.type === 'pago' ? 'deduzido' : 'recebido';
    }

    // Tipo 'pago' (lançamento manual de despesa já quitada) → sempre deduzido
    if (tx.type === 'pago') return 'deduzido';

    // Tipos de renda (salario, outras_rendas, receber) → nunca atrasado quando aberto
    if (isIncomeType(tx.type)) {
      const today = parseLocalDate(todayStr());
      const due = parseLocalDate(tx.dueDate);
      // Receitas vencidas ficam só como 'aberto', não 'atrasado'
      return 'aberto';
    }

    // Despesas (pagar): verificar vencimento
    const today = parseLocalDate(todayStr());
    const due = parseLocalDate(tx.dueDate);
    if (!due) return 'aberto';
    return due < today ? 'atrasado' : 'aberto';
  }

  function statusBadge(status) {
    const map = {
      deduzido: { cls: 'badge-purple', label: '✓ Deduzido' },
      recebido: { cls: 'badge-green',  label: '✓ Recebido' },
      atrasado: { cls: 'badge-red',    label: '⚑ Atrasado' },
      aberto:   { cls: 'badge-yellow', label: '● Aberto'   },
      // Legado
      pago:     { cls: 'badge-purple', label: '✓ Deduzido' },
    };
    const s = map[status] || { cls: 'badge-gray', label: status };
    return `<span class="badge ${s.cls}">${s.label}</span>`;
  }

  function typeBadge(type) {
    const map = {
      pagar:         { cls: 'type-pagar',         label: 'Pagar' },
      receber:       { cls: 'type-receber',        label: 'Receber' },
      pago:          { cls: 'type-pago',           label: 'Pago (Manual)' },
      salario:       { cls: 'type-salario',        label: 'Salário' },
      outras_rendas: { cls: 'type-outras_rendas',  label: 'Outras Rendas' },
    };
    const t = map[type] || { cls: 'badge-gray', label: type };
    return `<span class="badge ${t.cls}">${t.label}</span>`;
  }

  function responsibleChip(r) {
    if (!r) return '-';
    const cls = r === 'Jean' ? 'resp-jean' : 'resp-samara';
    return `<span class="resp-chip ${cls}">${r}</span>`;
  }

  function isExpenseType(type) { return type === 'pagar'; }
  function isIncomeType(type)  { return ['receber', 'salario', 'outras_rendas'].includes(type); }

  function getMonthYear(dateStr) {
    if (!dateStr) return null;
    const [y, m] = dateStr.split('-');
    return { year: parseInt(y), month: parseInt(m) };
  }

  function monthName(m) {
    const names = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    return names[m - 1] || '';
  }

  function applyMoneyMask(input) {
    input.addEventListener('input', function () {
      let v = this.value.replace(/\D/g, '');
      if (!v) { this.value = ''; return; }
      v = (parseInt(v, 10) / 100).toFixed(2);
      this.value = parseFloat(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    });
  }

  function parseBRL(str) {
    if (!str) return 0;
    return parseFloat(str.replace(/\./g, '').replace(',', '.')) || 0;
  }

  function addMonths(dateStr, n) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1 + n, d);
    const ny = dt.getFullYear();
    const nm = String(dt.getMonth() + 1).padStart(2, '0');
    const nd = String(dt.getDate()).padStart(2, '0');
    return `${ny}-${nm}-${nd}`;
  }

  return {
    formatBRL, formatDate, todayStr, calcStatus, statusBadge,
    typeBadge, responsibleChip, isExpenseType, isIncomeType,
    getMonthYear, monthName, applyMoneyMask, parseBRL, addMonths
  };
})();

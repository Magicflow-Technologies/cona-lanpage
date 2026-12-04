const MIN_YEAR = 1926;
const MAX_YEAR = 2008;
const MONTH_NAMES = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre'
];
const DECADE_GROUPS = [
    { start: 2000, end: 2008 },
    { start: 1990, end: 1999 },
    { start: 1980, end: 1989 },
    { start: 1970, end: 1979 },
    { start: 1960, end: 1969 },
    { start: 1950, end: 1959 },
    { start: 1940, end: 1949 },
    { start: 1930, end: 1939 },
    { start: 1926, end: 1929 }
];
/**
 * Selector guiado de fecha de nacimiento paso a paso (Bottom Sheet / Modal).
 * Diseñado con tarjetas grandes táctiles (Día -> Mes -> Año -> Confirmación)
 * y validaciones estrictas de calendario, años bisiestos y rango 1926–2008.
 */
export class DobStepPicker {
    constructor(options = {}) {
        this.isOpen = false;
        this.step = 1;
        this.draftDay = null;
        this.draftMonth = null;
        this.draftYear = null;
        this.selectedDecade = null;
        this.confirmedDay = null;
        this.confirmedMonth = null;
        this.confirmedYear = null;
        this.previousBodyOverflow = '';
        this.onConfirmCallback = options.onConfirm;
        this.triggerBtn = document.getElementById('dobTriggerBtn');
        this.triggerText = document.getElementById('dobTriggerText');
        this.triggerAction = document.getElementById('dobTriggerAction');
        this.hiddenInput = document.getElementById('fecha_nacimiento');
        this.overlay = document.getElementById('dobModalOverlay');
        this.sheet = document.getElementById('dobModalSheet');
        this.closeBtn = document.getElementById('dobModalCloseBtn');
        this.stepPills = [
            document.getElementById('dobStepPill1'),
            document.getElementById('dobStepPill2'),
            document.getElementById('dobStepPill3')
        ];
        this.previewValue = document.getElementById('dobPreviewValue');
        this.modalBody = document.getElementById('dobModalBody');
        this.modalTitle = document.getElementById('dobModalTitle');
        this.modalSubtitle = document.getElementById('dobModalSubtitle');
        this.modalContent = document.getElementById('dobModalContent');
        this.modalFooter = document.getElementById('dobModalFooter');
        this.backBtn = document.getElementById('dobBackBtn');
        this.cancelBtn = document.getElementById('dobCancelBtn');
        this.bindEvents();
    }
    getTriggerButton() {
        return this.triggerBtn;
    }
    getValue() {
        return this.hiddenInput ? this.hiddenInput.value.trim() : '';
    }
    reset() {
        this.confirmedDay = null;
        this.confirmedMonth = null;
        this.confirmedYear = null;
        this.draftDay = null;
        this.draftMonth = null;
        this.draftYear = null;
        this.selectedDecade = null;
        this.step = 1;
        if (this.hiddenInput) {
            this.hiddenInput.value = '';
        }
        if (this.triggerBtn) {
            this.triggerBtn.classList.remove('is-selected', 'is-valid', 'is-invalid');
            this.triggerBtn.removeAttribute('aria-invalid');
        }
        if (this.triggerText) {
            this.triggerText.textContent = 'Toca aquí para elegir tu fecha';
            this.triggerText.classList.add('is-placeholder');
        }
        if (this.triggerAction) {
            this.triggerAction.textContent = 'Iniciar';
        }
    }
    open() {
        if (!this.overlay)
            return;
        this.draftDay = this.confirmedDay;
        this.draftMonth = this.confirmedMonth;
        this.draftYear = this.confirmedYear;
        this.selectedDecade = null;
        this.step = 1;
        this.isOpen = true;
        this.previousBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        this.overlay.hidden = false;
        this.triggerBtn?.setAttribute('aria-expanded', 'true');
        this.render();
        this.closeBtn?.focus();
    }
    close(returnFocus = true) {
        if (!this.overlay || !this.isOpen)
            return;
        this.isOpen = false;
        this.overlay.hidden = true;
        document.body.style.overflow = this.previousBodyOverflow;
        this.triggerBtn?.setAttribute('aria-expanded', 'false');
        if (returnFocus) {
            this.triggerBtn?.focus();
        }
    }
    bindEvents() {
        this.triggerBtn?.addEventListener('click', () => {
            this.open();
        });
        this.closeBtn?.addEventListener('click', () => {
            this.close(true);
        });
        this.cancelBtn?.addEventListener('click', () => {
            this.close(true);
        });
        this.overlay?.addEventListener('click', (e) => {
            if (e.target === this.overlay) {
                this.close(true);
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen) {
                e.preventDefault();
                this.close(true);
            }
        });
        this.backBtn?.addEventListener('click', () => {
            this.goBack();
        });
        this.stepPills.forEach((pill, index) => {
            if (!pill)
                return;
            const targetStep = (index + 1);
            pill.addEventListener('click', () => {
                if (pill.disabled)
                    return;
                this.selectedDecade = null;
                this.step = targetStep;
                this.render();
            });
        });
    }
    goBack() {
        if (this.step === 3 && this.selectedDecade) {
            this.selectedDecade = null;
            this.render();
            return;
        }
        if (this.step === 3) {
            this.step = 2;
            this.render();
            return;
        }
        if (this.step === 2) {
            this.step = 1;
            this.render();
        }
    }
    monthHasDay(month, day) {
        const maxDays = new Date(Date.UTC(2000, month, 0)).getUTCDate();
        return day >= 1 && day <= maxDays;
    }
    isValidCalendarDate(day, month, year) {
        if (year < MIN_YEAR || year > MAX_YEAR)
            return false;
        if (month < 1 || month > 12)
            return false;
        if (day < 1 || day > 31)
            return false;
        const candidate = new Date(Date.UTC(year, month - 1, day));
        if (candidate.getUTCFullYear() !== year ||
            candidate.getUTCMonth() !== month - 1 ||
            candidate.getUTCDate() !== day) {
            return false;
        }
        const now = new Date();
        const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        return candidate.getTime() <= todayUtc;
    }
    formatHumanDate(day, month, year) {
        return `${day} de ${MONTH_NAMES[month - 1]} de ${year}`;
    }
    formatNumericDate(day, month, year) {
        return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
    }
    formatIsoDate(day, month, year) {
        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    updateHeaderAndPreview() {
        // 1. Píldoras de pasos
        const [pill1, pill2, pill3] = this.stepPills;
        if (pill1) {
            pill1.disabled = false;
            pill1.classList.toggle('is-active', this.step === 1);
            pill1.classList.toggle('is-done', this.step > 1 && this.draftDay !== null);
        }
        if (pill2) {
            const canAccessStep2 = this.draftDay !== null;
            pill2.disabled = !canAccessStep2;
            pill2.classList.toggle('is-active', this.step === 2);
            pill2.classList.toggle('is-done', this.step > 2 && this.draftMonth !== null);
        }
        if (pill3) {
            const canAccessStep3 = this.draftDay !== null && this.draftMonth !== null;
            pill3.disabled = !canAccessStep3;
            pill3.classList.toggle('is-active', this.step === 3);
            pill3.classList.toggle('is-done', this.step === 4 && this.draftYear !== null);
        }
        // 2. Barra de vista previa en vivo
        if (this.previewValue) {
            if (this.draftDay === null) {
                this.previewValue.textContent = 'Aún sin completar';
            }
            else if (this.draftMonth === null) {
                this.previewValue.textContent = `Día ${this.draftDay} de ____`;
            }
            else if (this.draftYear === null) {
                this.previewValue.textContent = `${this.draftDay} de ${MONTH_NAMES[this.draftMonth - 1]} de ____`;
            }
            else {
                this.previewValue.textContent = this.formatHumanDate(this.draftDay, this.draftMonth, this.draftYear);
            }
        }
        // 3. Pie del modal (visible en pasos 1, 2 y 3; oculto en paso 4)
        if (this.modalFooter) {
            this.modalFooter.hidden = this.step === 4;
        }
        if (this.backBtn) {
            this.backBtn.hidden = this.step === 1;
        }
    }
    render() {
        if (!this.modalTitle || !this.modalSubtitle || !this.modalContent || !this.modalBody)
            return;
        this.updateHeaderAndPreview();
        this.modalBody.classList.toggle('is-confirm-step', this.step === 4);
        this.modalContent.innerHTML = '';
        this.modalBody.scrollTop = 0;
        if (this.step === 1) {
            this.renderStepDay();
        }
        else if (this.step === 2) {
            this.renderStepMonth();
        }
        else if (this.step === 3) {
            if (this.selectedDecade) {
                this.renderStepYearList(this.selectedDecade);
            }
            else {
                this.renderStepYearDecades();
            }
        }
        else {
            this.renderStepConfirm();
        }
    }
    renderStepDay() {
        this.modalTitle.textContent = 'Paso 1: ¿Qué DÍA naciste?';
        this.modalSubtitle.textContent = 'Toca el número del día en que naciste (del 1 al 31).';
        const grid = document.createElement('div');
        grid.className = 'dob-days-grid';
        for (let day = 1; day <= 31; day++) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dob-card-btn dob-day-btn';
            if (this.draftDay === day) {
                btn.classList.add('is-selected');
            }
            btn.textContent = String(day);
            btn.setAttribute('aria-label', `Día ${day}`);
            btn.addEventListener('click', () => {
                this.draftDay = day;
                if (this.draftMonth !== null && !this.monthHasDay(this.draftMonth, day)) {
                    this.draftMonth = null;
                    this.draftYear = null;
                    this.selectedDecade = null;
                }
                else if (this.draftMonth !== null &&
                    this.draftYear !== null &&
                    !this.isValidCalendarDate(day, this.draftMonth, this.draftYear)) {
                    this.draftYear = null;
                }
                this.step = 2;
                this.render();
            });
            grid.appendChild(btn);
        }
        this.modalContent.appendChild(grid);
    }
    renderStepMonth() {
        const day = this.draftDay ?? 1;
        this.modalTitle.textContent = 'Paso 2: ¿En qué MES naciste?';
        this.modalSubtitle.textContent = `Elegiste el día ${day}. Ahora toca el mes de tu nacimiento.`;
        const grid = document.createElement('div');
        grid.className = 'dob-months-grid';
        MONTH_NAMES.forEach((name, idx) => {
            const monthNumber = idx + 1;
            const valid = this.monthHasDay(monthNumber, day);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dob-card-btn dob-month-btn';
            btn.disabled = !valid;
            if (valid && this.draftMonth === monthNumber) {
                btn.classList.add('is-selected');
            }
            const titleSpan = document.createElement('span');
            titleSpan.className = 'dob-month-name';
            titleSpan.textContent = name;
            const subSpan = document.createElement('span');
            subSpan.className = 'dob-month-sub';
            subSpan.textContent = `Mes ${String(monthNumber).padStart(2, '0')}`;
            btn.appendChild(titleSpan);
            btn.appendChild(subSpan);
            if (valid) {
                btn.addEventListener('click', () => {
                    this.draftMonth = monthNumber;
                    if (this.draftYear !== null &&
                        !this.isValidCalendarDate(day, monthNumber, this.draftYear)) {
                        this.draftYear = null;
                    }
                    this.selectedDecade = null;
                    this.step = 3;
                    this.render();
                });
            }
            grid.appendChild(btn);
        });
        this.modalContent.appendChild(grid);
    }
    renderStepYearDecades() {
        const day = this.draftDay ?? 1;
        const month = this.draftMonth ?? 1;
        this.modalTitle.textContent = 'Paso 3: ¿En qué AÑO naciste?';
        this.modalSubtitle.textContent =
            'Elige el grupo de años donde naciste, o escríbelo directamente abajo.';
        // Bloque rápido opcional para escribir el año directamente
        const quickWrap = document.createElement('div');
        quickWrap.className = 'dob-year-quick';
        const quickInput = document.createElement('input');
        quickInput.type = 'text';
        quickInput.inputMode = 'numeric';
        quickInput.maxLength = 4;
        quickInput.className = 'dob-year-quick-input';
        quickInput.placeholder = 'Escribe tu año (ej. 1975)';
        quickInput.setAttribute('aria-label', `Escribe tu año de nacimiento entre ${MIN_YEAR} y ${MAX_YEAR}`);
        if (this.draftYear !== null) {
            quickInput.value = String(this.draftYear);
        }
        const quickBtn = document.createElement('button');
        quickBtn.type = 'button';
        quickBtn.className = 'dob-year-quick-btn';
        quickBtn.textContent = 'Usar año';
        const quickError = document.createElement('p');
        quickError.className = 'dob-year-quick-error';
        quickError.setAttribute('role', 'alert');
        quickError.hidden = true;
        const tryCommitQuickYear = (fromManualButton) => {
            const cleaned = quickInput.value.replace(/\D/g, '').slice(0, 4);
            quickInput.value = cleaned;
            if (cleaned.length < 4) {
                if (fromManualButton) {
                    quickError.textContent = `Escribe un año de 4 dígitos entre ${MIN_YEAR} y ${MAX_YEAR}.`;
                    quickError.hidden = false;
                    quickInput.focus();
                }
                else {
                    quickError.hidden = true;
                }
                return;
            }
            const yearNum = Number.parseInt(cleaned, 10);
            if (yearNum < MIN_YEAR || yearNum > MAX_YEAR) {
                quickError.textContent = `Solo se permiten años entre ${MIN_YEAR} y ${MAX_YEAR}.`;
                quickError.hidden = false;
                return;
            }
            if (!this.isValidCalendarDate(day, month, yearNum)) {
                quickError.textContent = `${day} de ${MONTH_NAMES[month - 1]} no existe en el año ${yearNum}.`;
                quickError.hidden = false;
                return;
            }
            quickError.hidden = true;
            this.draftYear = yearNum;
            this.step = 4;
            this.render();
        };
        quickInput.addEventListener('input', () => tryCommitQuickYear(false));
        quickInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                tryCommitQuickYear(true);
            }
        });
        quickBtn.addEventListener('click', () => tryCommitQuickYear(true));
        quickWrap.appendChild(quickInput);
        quickWrap.appendChild(quickBtn);
        this.modalContent.appendChild(quickWrap);
        this.modalContent.appendChild(quickError);
        // Separador
        const divider = document.createElement('div');
        divider.className = 'dob-year-divider';
        divider.textContent = '— o toca tu grupo de años —';
        this.modalContent.appendChild(divider);
        // Grilla de décadas (2 columnas)
        const grid = document.createElement('div');
        grid.className = 'dob-decades-grid';
        DECADE_GROUPS.forEach((group) => {
            let hasAnyValidYear = false;
            for (let y = group.start; y <= group.end; y++) {
                if (this.isValidCalendarDate(day, month, y)) {
                    hasAnyValidYear = true;
                    break;
                }
            }
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dob-card-btn dob-decade-btn';
            btn.disabled = !hasAnyValidYear;
            if (this.draftYear !== null &&
                this.draftYear >= group.start &&
                this.draftYear <= group.end) {
                btn.classList.add('is-selected');
            }
            btn.textContent = `${group.start} – ${group.end}`;
            btn.addEventListener('click', () => {
                this.selectedDecade = group;
                this.render();
            });
            grid.appendChild(btn);
        });
        this.modalContent.appendChild(grid);
    }
    renderStepYearList(group) {
        const day = this.draftDay ?? 1;
        const month = this.draftMonth ?? 1;
        this.modalTitle.textContent = 'Paso 3: ¿En qué AÑO naciste?';
        this.modalSubtitle.textContent = `Toca tu año exacto entre ${group.start} y ${group.end}.`;
        const backDecadeBtn = document.createElement('button');
        backDecadeBtn.type = 'button';
        backDecadeBtn.className = 'dob-decade-back-btn';
        backDecadeBtn.textContent = '← Elegir otro grupo de años';
        backDecadeBtn.addEventListener('click', () => {
            this.selectedDecade = null;
            this.render();
        });
        this.modalContent.appendChild(backDecadeBtn);
        const grid = document.createElement('div');
        grid.className = 'dob-years-grid';
        for (let year = group.start; year <= group.end; year++) {
            const valid = this.isValidCalendarDate(day, month, year);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dob-card-btn dob-year-btn';
            btn.disabled = !valid;
            if (valid && this.draftYear === year) {
                btn.classList.add('is-selected');
            }
            btn.textContent = String(year);
            if (valid) {
                btn.addEventListener('click', () => {
                    this.draftYear = year;
                    this.step = 4;
                    this.render();
                });
            }
            grid.appendChild(btn);
        }
        this.modalContent.appendChild(grid);
    }
    renderStepConfirm() {
        const day = this.draftDay ?? 1;
        const month = this.draftMonth ?? 1;
        const year = this.draftYear ?? MAX_YEAR;
        const humanText = this.formatHumanDate(day, month, year);
        const numericText = this.formatNumericDate(day, month, year);
        this.modalTitle.textContent = 'Confirma tu fecha de nacimiento';
        this.modalSubtitle.textContent = 'Revisa si la fecha que elegiste es correcta.';
        const box = document.createElement('div');
        box.className = 'dob-confirm-box';
        const icon = document.createElement('div');
        icon.className = 'dob-confirm-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = '✓';
        const humanEl = document.createElement('p');
        humanEl.className = 'dob-confirm-human';
        humanEl.textContent = humanText;
        const numericEl = document.createElement('p');
        numericEl.className = 'dob-confirm-numeric';
        numericEl.textContent = `Formato numérico: ${numericText}`;
        const actions = document.createElement('div');
        actions.className = 'dob-confirm-actions';
        const confirmBtn = document.createElement('button');
        confirmBtn.type = 'button';
        confirmBtn.className = 'dob-confirm-primary';
        confirmBtn.textContent = '✓ Sí, es correcta';
        confirmBtn.addEventListener('click', () => {
            this.commitSelection(day, month, year);
        });
        const changeBtn = document.createElement('button');
        changeBtn.type = 'button';
        changeBtn.className = 'dob-confirm-secondary';
        changeBtn.textContent = 'Cambiar fecha';
        changeBtn.addEventListener('click', () => {
            this.selectedDecade = null;
            this.step = 1;
            this.render();
        });
        actions.appendChild(confirmBtn);
        actions.appendChild(changeBtn);
        box.appendChild(icon);
        box.appendChild(humanEl);
        box.appendChild(numericEl);
        box.appendChild(actions);
        this.modalContent.appendChild(box);
    }
    commitSelection(day, month, year) {
        const isoDate = this.formatIsoDate(day, month, year);
        const humanText = this.formatHumanDate(day, month, year);
        const numericText = this.formatNumericDate(day, month, year);
        this.confirmedDay = day;
        this.confirmedMonth = month;
        this.confirmedYear = year;
        if (this.hiddenInput) {
            this.hiddenInput.value = isoDate;
        }
        if (this.triggerText) {
            this.triggerText.textContent = `${humanText} (${numericText})`;
            this.triggerText.classList.remove('is-placeholder');
        }
        if (this.triggerAction) {
            this.triggerAction.textContent = 'Cambiar';
        }
        if (this.triggerBtn) {
            this.triggerBtn.classList.add('is-selected', 'is-valid');
            this.triggerBtn.classList.remove('is-invalid');
            this.triggerBtn.setAttribute('aria-invalid', 'false');
        }
        if (this.onConfirmCallback) {
            this.onConfirmCallback(isoDate);
        }
        this.close(true);
    }
}

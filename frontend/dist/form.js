import { detectClientOrigin } from './deviceDetector.js';
const RFC_EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
const UBIGEO_CSV = 'https://raw.githubusercontent.com/Rodasluis/Peru-maps/main/salida/ubigeos_2026.csv';
const UBIGEO_FALLBACK = {
    departamentos: 'https://raw.githubusercontent.com/RitchieRD/ubigeos-peru-data/main/json/1_ubigeo_departamentos.json',
    provincias: 'https://raw.githubusercontent.com/RitchieRD/ubigeos-peru-data/main/json/2_ubigeo_provincias.json',
    distritos: 'https://raw.githubusercontent.com/RitchieRD/ubigeos-peru-data/main/json/3_ubigeo_distritos.json'
};
const LOCAL_UBIGEO_FALLBACK = {
    departamentos: [
        { id: '150000', departamento: 'Lima' },
        { id: '040000', departamento: 'Arequipa' },
        { id: '130000', departamento: 'La Libertad' },
        { id: '080000', departamento: 'Cusco' },
        { id: '200000', departamento: 'Piura' },
        { id: '070000', departamento: 'Callao' }
    ],
    provincias: [
        { id: '150100', provincia: 'Lima', departamento_id: '150000' },
        { id: '040100', provincia: 'Arequipa', departamento_id: '040000' },
        { id: '130100', provincia: 'Trujillo', departamento_id: '130000' },
        { id: '080100', provincia: 'Cusco', departamento_id: '080000' },
        { id: '200100', provincia: 'Piura', departamento_id: '200000' },
        { id: '070100', provincia: 'Callao', departamento_id: '070000' }
    ],
    distritos: [
        { id: '150101', ubigeo: '150101', distrito: 'Lima', provincia_id: '150100', departamento_id: '150000' },
        { id: '150115', ubigeo: '150115', distrito: 'La Victoria', provincia_id: '150100', departamento_id: '150000' },
        { id: '150132', ubigeo: '150132', distrito: 'San Juan de Lurigancho', provincia_id: '150100', departamento_id: '150000' },
        { id: '150142', ubigeo: '150142', distrito: 'Villa El Salvador', provincia_id: '150100', departamento_id: '150000' },
        { id: '040101', ubigeo: '040101', distrito: 'Arequipa', provincia_id: '040100', departamento_id: '040000' },
        { id: '130101', ubigeo: '130101', distrito: 'Trujillo', provincia_id: '130100', departamento_id: '130000' },
        { id: '080101', ubigeo: '080101', distrito: 'Cusco', provincia_id: '080100', departamento_id: '080000' },
        { id: '200101', ubigeo: '200101', distrito: 'Piura', provincia_id: '200100', departamento_id: '200000' },
        { id: '070101', ubigeo: '070101', distrito: 'Callao', provincia_id: '070100', departamento_id: '070000' }
    ]
};
const MIN_BIRTH_YEAR = 1926;
const MAX_BIRTH_YEAR = 2008;
const MIN_BIRTH_DATE = `${MIN_BIRTH_YEAR}-01-01`;
const MAX_BIRTH_DATE = `${MAX_BIRTH_YEAR}-12-31`;
const MAX_EMPLOYER_LENGTH = 50;
const EMPLOYER_ALLOWED_REGEX = /^[A-Za-z0-9ÁÉÍÓÚáéíóúÑñÜü\s.\-&,/]+$/;
export class FormController {
    constructor(apiEndpoint = '/api/participantes') {
        this.apiEndpoint = apiEndpoint;
        this.toastTimeout = null;
        this.ubigeoData = LOCAL_UBIGEO_FALLBACK;
        this.isRecaptchaVerified = false;
        this.isRecaptchaVerifying = false;
        this.hasClickedBases = false;
        this.googleAdsConversionTag = '';
        this.updateWorkPills = () => {
            if (!this.pillSi && !this.pillNo) {
                if (this.rucEmpleadorInput) {
                    this.rucEmpleadorInput.required = true;
                    this.rucEmpleadorInput.disabled = false;
                }
                if (this.nombreProyectoInput) {
                    this.nombreProyectoInput.required = true;
                }
                return;
            }
            const isSi = this.pillSi?.checked ?? true;
            if (isSi) {
                this.pillSiLabel?.classList.add('active');
                this.pillNoLabel?.classList.remove('active');
                if (this.bloqueCondicionalObra) {
                    this.bloqueCondicionalObra.hidden = false;
                }
                if (this.nombreProyectoInput)
                    this.nombreProyectoInput.required = true;
                this.updateRucRequirement();
            }
            else {
                this.pillNoLabel?.classList.add('active');
                this.pillSiLabel?.classList.remove('active');
                if (this.bloqueCondicionalObra) {
                    this.bloqueCondicionalObra.hidden = true;
                }
                if (this.nombreProyectoInput) {
                    this.nombreProyectoInput.required = false;
                    this.setFieldError(this.nombreProyectoInput, '');
                }
                if (this.rucEmpleadorInput) {
                    this.rucEmpleadorInput.required = false;
                    this.setFieldError(this.rucEmpleadorInput, '');
                }
            }
        };
        this.renderChildren = () => {
            const previous = Array.from(this.childrenList.querySelectorAll('.child-card')).map((_, idx) => ({
                edad: document.getElementById(`hijo_${idx + 1}_edad`)?.value || '',
                sexo: document.getElementById(`hijo_${idx + 1}_sexo`)?.value || ''
            }));
            const count = Math.max(0, Math.min(20, Number.parseInt(this.hijosInput.value || '0', 10) || 0));
            this.hijosInput.value = String(count);
            this.sinHijosCheck.checked = count === 0;
            this.agregarHijoBtn.disabled = count >= 20;
            this.quitarHijoBtn.disabled = count <= 0;
            this.childrenList.innerHTML = '';
            if (count === 0) {
                this.childrenList.innerHTML =
                    '<div class="children-empty">No se han registrado hijos menores de edad.</div>';
                return;
            }
            for (let i = 1; i <= count; i++) {
                const card = document.createElement('div');
                card.className = 'child-card';
                card.innerHTML = `
        <div class="child-badge">Hijo(a)<br>${i}</div>
        <div class="field">
          <label for="hijo_${i}_edad">Edad del hijo ${i} <span class="req">*</span></label>
          <input id="hijo_${i}_edad" name="hijo_${i}_edad" type="number" inputmode="numeric" min="0" max="17" step="1" required placeholder="0 a 17 años" aria-label="Edad del hijo ${i}">
        </div>
        <div class="field">
          <label for="hijo_${i}_sexo">Sexo <span class="req">*</span></label>
          <select id="hijo_${i}_sexo" name="hijo_${i}_sexo" required aria-label="Sexo del hijo ${i}">
            <option value="" disabled selected>Selecciona</option>
            <option value="Femenino">Femenino</option>
            <option value="Masculino">Masculino</option>
          </select>
        </div>`;
                this.childrenList.appendChild(card);
                if (previous[i - 1]) {
                    const edadEl = document.getElementById(`hijo_${i}_edad`);
                    const sexoEl = document.getElementById(`hijo_${i}_sexo`);
                    if (edadEl)
                        edadEl.value = previous[i - 1].edad;
                    if (sexoEl && previous[i - 1].sexo)
                        sexoEl.value = previous[i - 1].sexo;
                }
            }
        };
        this.form = document.getElementById('updateDataForm');
        this.tipoDocSelect = document.getElementById('tipo_documento');
        this.docLabel = document.getElementById('docLabel');
        this.docHint = document.getElementById('docHint');
        this.numDocInput = (document.getElementById('numero_documento') ||
            document.getElementById('dni'));
        this.apellidosInput = document.getElementById('apellidos');
        this.nombresInput = document.getElementById('nombres');
        this.fechaNacimientoInput = document.getElementById('fecha_nacimiento');
        if (this.fechaNacimientoInput) {
            this.fechaNacimientoInput.min = MIN_BIRTH_DATE;
            this.fechaNacimientoInput.max = MAX_BIRTH_DATE;
        }
        this.celularInput = document.getElementById('celular');
        this.correoInput = document.getElementById('correo');
        this.direccionDomInput = (document.getElementById('direccion_domiciliaria') ||
            document.getElementById('direccion'));
        this.direccionLegacyInput = document.getElementById('direccion');
        this.dptoSelect = document.getElementById('departamento');
        this.provSelect = document.getElementById('provincia');
        this.distSelect = document.getElementById('distrito');
        this.ubigeoInput = document.getElementById('ubigeo');
        this.ubigeoStatus = document.getElementById('ubigeoStatus');
        this.categoriaLabSelect = (document.getElementById('categoria_laboral') ||
            document.getElementById('categoria'));
        this.especialidadLabInput = (document.getElementById('especialidad_laboral') ||
            document.getElementById('especialidad'));
        this.pillSi = document.getElementById('trabajaObraSi');
        this.pillNo = document.getElementById('trabajaObraNo');
        this.pillSiLabel = document.getElementById('pillSiLabel');
        this.pillNoLabel = document.getElementById('pillNoLabel');
        this.bloqueCondicionalObra = document.getElementById('bloqueCondicionalObra');
        this.rucEmpleadorInput = (document.getElementById('ruc_empleador') ||
            document.getElementById('ruc_empresa'));
        this.noConoceRucCheck = document.getElementById('no_conoce_ruc');
        this.rucReqSpan = document.getElementById('rucReq');
        this.nombreProyectoInput = document.getElementById('nombre_proyecto');
        this.hijosInput = document.getElementById('hijos');
        this.sinHijosCheck = document.getElementById('sinHijos');
        this.agregarHijoBtn = document.getElementById('agregarHijo');
        this.quitarHijoBtn = document.getElementById('quitarHijo');
        this.childrenList = document.getElementById('childrenList');
        this.consentimientoDatosCheck = document.getElementById('consentimientoDatos');
        this.openAuthModalBtn = document.getElementById('openAuthModalBtn');
        this.authLegalModal = document.getElementById('authLegalModal');
        this.closeAuthModalBtn = document.getElementById('closeAuthModalBtn');
        this.confirmAuthModalBtn = document.getElementById('confirmAuthModalBtn');
        this.basesSorteoCheck = document.getElementById('basesSorteoCheck');
        this.consentToggle = document.getElementById('consentToggle');
        this.consentDetail = document.getElementById('consentDetail');
        this.websiteUrlInput = document.getElementById('website_url');
        this.recaptchaWidget = document.getElementById('recaptchaWidget');
        this.recaptchaCheckBtn = document.getElementById('recaptchaCheckBtn');
        this.recaptchaLabelText = document.getElementById('recaptchaLabelText');
        this.recaptchaErrorMsg = document.getElementById('recaptchaErrorMsg');
        this.captchaRespuestaInput = document.getElementById('captchaRespuesta');
        this.captchaTokenInput = document.getElementById('captchaToken');
        this.submitBtn = document.getElementById('submitBtn');
        this.toastEl = document.getElementById('toast');
        this.toastTitleEl = document.getElementById('toastTitle');
        this.toastTextEl = document.getElementById('toastText');
        this.initDocumentTypeSwitch();
        this.initWorkPills();
        this.initNoConoceRuc();
        this.initRealtimeValidation();
        this.initAuthModal();
        this.initConsentAccordion();
        this.initChildrenControls();
        this.initUbigeoCatalog();
        this.initCaptchaControl();
        this.initAnalyticsAndAudit();
        this.bindSubmit();
    }
    announce(title, message, isError = false) {
        if (this.toastTimeout !== null) {
            window.clearTimeout(this.toastTimeout);
        }
        this.toastTitleEl.textContent = '';
        this.toastTextEl.textContent = '';
        window.requestAnimationFrame(() => {
            this.toastTitleEl.textContent = title;
            this.toastTextEl.textContent = message;
            this.toastEl.classList.toggle('error', isError);
            this.toastEl.classList.add('show');
        });
        this.toastTimeout = window.setTimeout(() => {
            this.toastEl.classList.remove('show');
        }, 4500);
    }
    setFieldError(input, errorMessage) {
        const fieldContainer = input.closest('.field') || input.parentElement;
        if (!fieldContainer)
            return;
        let errorEl = fieldContainer.querySelector('.field-error-msg');
        if (!errorEl) {
            errorEl = document.createElement('small');
            errorEl.className = 'field-error-msg';
            errorEl.setAttribute('role', 'alert');
            fieldContainer.appendChild(errorEl);
        }
        if (errorMessage) {
            errorEl.textContent = errorMessage;
            errorEl.style.display = 'block';
            input.classList.add('is-invalid');
            input.classList.remove('is-valid');
            input.setAttribute('aria-invalid', 'true');
        }
        else {
            errorEl.textContent = '';
            errorEl.style.display = 'none';
            input.classList.remove('is-invalid');
            input.classList.add('is-valid');
            input.setAttribute('aria-invalid', 'false');
        }
    }
    validateBirthDateValue(rawValue) {
        const val = rawValue.trim();
        if (!val) {
            return { valid: false, error: 'Selecciona tu fecha de nacimiento.' };
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
            return {
                valid: false,
                error: `Ingresa una fecha de nacimiento válida (año entre ${MIN_BIRTH_YEAR} y ${MAX_BIRTH_YEAR}).`
            };
        }
        const [yearStr, monthStr, dayStr] = val.split('-');
        const year = Number.parseInt(yearStr, 10);
        const month = Number.parseInt(monthStr, 10);
        const day = Number.parseInt(dayStr, 10);
        if (Number.isNaN(year) || year < MIN_BIRTH_YEAR || year > MAX_BIRTH_YEAR) {
            return {
                valid: false,
                error: `Solo se permiten fechas entre ${MIN_BIRTH_YEAR} y ${MAX_BIRTH_YEAR}.`
            };
        }
        if (Number.isNaN(month) || month < 1 || month > 12) {
            return { valid: false, error: 'Selecciona un mes de nacimiento válido.' };
        }
        const maxDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
        if (Number.isNaN(day) || day < 1 || day > maxDays) {
            return { valid: false, error: 'La fecha de nacimiento ingresada no existe en el calendario.' };
        }
        return { valid: true };
    }
    initDocumentTypeSwitch() {
        if (!this.tipoDocSelect)
            return;
        this.tipoDocSelect.addEventListener('change', () => {
            this.updateDocumentRules();
        });
        this.updateDocumentRules();
    }
    updateDocumentRules() {
        if (!this.tipoDocSelect || !this.numDocInput)
            return;
        const tipo = this.tipoDocSelect.value;
        if (tipo === 'Carné de extranjería' || tipo === 'Carnet de Extranjería' || tipo === 'Carnet de Extranjeria') {
            if (this.docLabel) {
                this.docLabel.innerHTML = 'Número de documento <span class="req">*</span>';
            }
            this.numDocInput.placeholder = '9 dígitos';
            this.numDocInput.maxLength = 9;
            this.numDocInput.pattern = '[0-9]{9}';
            if (this.docHint) {
                this.docHint.textContent = 'El formato depende del tipo de documento.';
            }
        }
        else if (tipo === 'Pasaporte') {
            if (this.docLabel) {
                this.docLabel.innerHTML = 'Número de documento <span class="req">*</span>';
            }
            this.numDocInput.placeholder = 'N.° de Pasaporte';
            this.numDocInput.maxLength = 12;
            this.numDocInput.removeAttribute('pattern');
            if (this.docHint) {
                this.docHint.textContent = 'El formato depende del tipo de documento.';
            }
        }
        else if (tipo === 'Permiso temporal de permanencia') {
            if (this.docLabel) {
                this.docLabel.innerHTML = 'Número de documento <span class="req">*</span>';
            }
            this.numDocInput.placeholder = 'N.° de PTP';
            this.numDocInput.maxLength = 15;
            this.numDocInput.removeAttribute('pattern');
            if (this.docHint) {
                this.docHint.textContent = 'El formato depende del tipo de documento.';
            }
        }
        else if (tipo === 'Otro documento') {
            if (this.docLabel) {
                this.docLabel.innerHTML = 'Número de documento <span class="req">*</span>';
            }
            this.numDocInput.placeholder = 'N.° de documento';
            this.numDocInput.maxLength = 20;
            this.numDocInput.removeAttribute('pattern');
            if (this.docHint) {
                this.docHint.textContent = 'El formato depende del tipo de documento.';
            }
        }
        else {
            // DNI por defecto
            if (this.docLabel) {
                this.docLabel.innerHTML = 'Número de documento <span class="req">*</span>';
            }
            this.numDocInput.placeholder = '8 dígitos';
            this.numDocInput.maxLength = 8;
            this.numDocInput.pattern = '[0-9]{8}';
            if (this.docHint) {
                this.docHint.textContent = 'El formato depende del tipo de documento.';
            }
        }
        if (this.numDocInput.value.length > this.numDocInput.maxLength) {
            this.numDocInput.value = this.numDocInput.value.slice(0, this.numDocInput.maxLength);
        }
        this.setFieldError(this.numDocInput, '');
    }
    initWorkPills() {
        if (!this.pillSi && !this.pillNo) {
            if (this.rucEmpleadorInput) {
                this.rucEmpleadorInput.required = true;
                this.rucEmpleadorInput.disabled = false;
            }
            if (this.nombreProyectoInput) {
                this.nombreProyectoInput.required = true;
            }
            return;
        }
        this.pillSi?.addEventListener('change', this.updateWorkPills);
        this.pillNo?.addEventListener('change', this.updateWorkPills);
        this.updateWorkPills();
    }
    initNoConoceRuc() {
        if (!this.noConoceRucCheck)
            return;
        this.noConoceRucCheck.addEventListener('change', () => {
            this.updateRucRequirement();
        });
    }
    updateRucRequirement() {
        if (!this.pillSi && !this.pillNo) {
            if (this.rucEmpleadorInput) {
                this.rucEmpleadorInput.disabled = false;
                this.rucEmpleadorInput.required = true;
            }
            if (this.rucReqSpan)
                this.rucReqSpan.style.display = 'inline';
            return;
        }
        if (!this.pillSi?.checked)
            return;
        const noConoce = this.noConoceRucCheck?.checked ?? false;
        if (noConoce) {
            if (this.rucEmpleadorInput) {
                this.rucEmpleadorInput.disabled = true;
                this.rucEmpleadorInput.value = '';
                this.rucEmpleadorInput.required = false;
                this.setFieldError(this.rucEmpleadorInput, '');
            }
            if (this.rucReqSpan)
                this.rucReqSpan.style.display = 'none';
        }
        else {
            if (this.rucEmpleadorInput) {
                this.rucEmpleadorInput.disabled = false;
                this.rucEmpleadorInput.required = true;
            }
            if (this.rucReqSpan)
                this.rucReqSpan.style.display = 'inline';
        }
    }
    initRealtimeValidation() {
        if (this.numDocInput) {
            this.numDocInput.addEventListener('input', () => {
                const tipo = this.tipoDocSelect.value;
                if (tipo === 'DNI' || tipo === 'Carné de extranjería' || tipo === 'Carnet de Extranjería') {
                    this.numDocInput.value = this.numDocInput.value.replace(/\D/g, '');
                }
                this.setFieldError(this.numDocInput, '');
            });
        }
        if (this.celularInput) {
            this.celularInput.addEventListener('input', () => {
                this.celularInput.value = this.celularInput.value.replace(/\D/g, '');
                this.setFieldError(this.celularInput, '');
            });
        }
        if (this.fechaNacimientoInput) {
            const validateDateOnInteraction = (allowIncompleteYear) => {
                const val = this.fechaNacimientoInput.value.trim();
                if (!val) {
                    if (this.fechaNacimientoInput.validity?.badInput) {
                        this.setFieldError(this.fechaNacimientoInput, `Solo se permiten fechas entre ${MIN_BIRTH_YEAR} y ${MAX_BIRTH_YEAR}.`);
                        return;
                    }
                    this.setFieldError(this.fechaNacimientoInput, '');
                    this.fechaNacimientoInput.classList.remove('is-valid');
                    return;
                }
                if (allowIncompleteYear && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
                    const parsedYear = Number.parseInt(val.slice(0, 4), 10);
                    if (parsedYear < 1000) {
                        return;
                    }
                }
                const check = this.validateBirthDateValue(val);
                this.setFieldError(this.fechaNacimientoInput, check.valid ? '' : check.error || '');
            };
            this.fechaNacimientoInput.addEventListener('input', () => validateDateOnInteraction(true));
            this.fechaNacimientoInput.addEventListener('change', () => validateDateOnInteraction(false));
            this.fechaNacimientoInput.addEventListener('blur', () => validateDateOnInteraction(false));
        }
        if (this.rucEmpleadorInput) {
            this.rucEmpleadorInput.addEventListener('input', () => {
                if (this.rucEmpleadorInput.value.length > MAX_EMPLOYER_LENGTH) {
                    this.rucEmpleadorInput.value = this.rucEmpleadorInput.value.slice(0, MAX_EMPLOYER_LENGTH);
                }
                const val = this.rucEmpleadorInput.value.trim();
                if (val && !EMPLOYER_ALLOWED_REGEX.test(val)) {
                    this.setFieldError(this.rucEmpleadorInput, 'Solo se permiten caracteres alfanuméricos y espacios (máx. 50 caracteres).');
                }
                else {
                    this.setFieldError(this.rucEmpleadorInput, '');
                }
            });
        }
        [this.apellidosInput, this.nombresInput, this.direccionDomInput].forEach((el) => {
            if (!el)
                return;
            el.addEventListener('input', () => {
                this.setFieldError(el, '');
                if (el === this.direccionDomInput && this.direccionLegacyInput) {
                    this.direccionLegacyInput.value = this.direccionDomInput.value;
                }
            });
        });
        if (this.correoInput) {
            this.correoInput.addEventListener('input', () => {
                const val = this.correoInput.value.trim();
                if (val && !RFC_EMAIL_REGEX.test(val)) {
                    this.setFieldError(this.correoInput, 'Formato de correo inválido.');
                }
                else {
                    this.setFieldError(this.correoInput, '');
                }
            });
        }
        if (this.rucEmpleadorInput) {
            this.rucEmpleadorInput.addEventListener('blur', () => {
                const val = this.rucEmpleadorInput.value.trim();
                if (!val) {
                    this.setFieldError(this.rucEmpleadorInput, 'El RUC o nombre del último empleador es obligatorio.');
                }
                else if (val.length < 2 || val.length > MAX_EMPLOYER_LENGTH) {
                    this.setFieldError(this.rucEmpleadorInput, `Ingresa entre 2 y ${MAX_EMPLOYER_LENGTH} caracteres.`);
                }
                else if (!EMPLOYER_ALLOWED_REGEX.test(val)) {
                    this.setFieldError(this.rucEmpleadorInput, 'Solo se permiten caracteres alfanuméricos y espacios (máx. 50 caracteres).');
                }
                else {
                    this.setFieldError(this.rucEmpleadorInput, '');
                }
            });
        }
        if (this.nombreProyectoInput) {
            this.nombreProyectoInput.addEventListener('blur', () => {
                const val = this.nombreProyectoInput.value.trim();
                if (!val) {
                    this.setFieldError(this.nombreProyectoInput, 'Ingresa el nombre del proyecto u obra.');
                }
                else {
                    this.setFieldError(this.nombreProyectoInput, '');
                }
            });
        }
        if (this.categoriaLabSelect) {
            this.categoriaLabSelect.addEventListener('change', () => {
                if (!this.categoriaLabSelect.value) {
                    this.setFieldError(this.categoriaLabSelect, 'Selecciona tu categoría laboral.');
                }
                else {
                    this.setFieldError(this.categoriaLabSelect, '');
                }
            });
        }
        if (this.especialidadLabInput) {
            this.especialidadLabInput.addEventListener('blur', () => {
                const val = this.especialidadLabInput.value.trim();
                if (!val) {
                    this.setFieldError(this.especialidadLabInput, 'Ingresa tu especialidad laboral.');
                }
                else {
                    this.setFieldError(this.especialidadLabInput, '');
                }
            });
            this.especialidadLabInput.addEventListener('input', () => {
                this.setFieldError(this.especialidadLabInput, '');
            });
        }
    }
    initAuthModal() {
        if (!this.openAuthModalBtn || !this.authLegalModal)
            return;
        const openModal = () => {
            if (!this.authLegalModal)
                return;
            this.authLegalModal.hidden = false;
            document.body.style.overflow = 'hidden';
            const bodyEl = this.authLegalModal.querySelector('.legal-modal-body');
            if (bodyEl)
                bodyEl.scrollTop = 0;
            this.closeAuthModalBtn?.focus();
        };
        const closeModal = () => {
            if (!this.authLegalModal || this.authLegalModal.hidden)
                return;
            this.authLegalModal.hidden = true;
            document.body.style.overflow = '';
            this.openAuthModalBtn?.focus();
        };
        this.openAuthModalBtn.addEventListener('click', openModal);
        this.closeAuthModalBtn?.addEventListener('click', closeModal);
        this.confirmAuthModalBtn?.addEventListener('click', closeModal);
        this.authLegalModal.addEventListener('click', (e) => {
            if (e.target === this.authLegalModal) {
                closeModal();
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.authLegalModal && !this.authLegalModal.hidden) {
                closeModal();
            }
        });
    }
    initConsentAccordion() {
        this.consentToggle.addEventListener('click', () => {
            this.hasClickedBases = true;
            const willOpen = this.consentDetail.hidden;
            this.consentDetail.hidden = !willOpen;
            this.consentToggle.setAttribute('aria-expanded', String(willOpen));
            this.consentToggle.textContent = willOpen
                ? 'Ocultar Bases del Sorteo'
                : 'Leer Bases del Sorteo';
            if (willOpen) {
                this.consentDetail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        });
        // Si el usuario marca la casilla de bases antes de abrir el desplegable,
        // se despliega automáticamente para que pueda revisarlas y se registra el clic
        this.basesSorteoCheck?.addEventListener('change', () => {
            if (this.basesSorteoCheck.checked && !this.hasClickedBases) {
                this.hasClickedBases = true;
                this.consentDetail.hidden = false;
                this.consentToggle.setAttribute('aria-expanded', 'true');
                this.consentToggle.textContent = 'Ocultar Bases del Sorteo';
                this.consentDetail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        });
    }
    initChildrenControls() {
        this.sinHijosCheck.addEventListener('change', () => {
            if (this.sinHijosCheck.checked) {
                this.hijosInput.value = '0';
            }
            else if (Number.parseInt(this.hijosInput.value || '0', 10) === 0) {
                this.hijosInput.value = '1';
            }
            this.renderChildren();
        });
        this.hijosInput.addEventListener('input', this.renderChildren);
        this.hijosInput.addEventListener('change', this.renderChildren);
        this.agregarHijoBtn.addEventListener('click', () => {
            const count = Math.max(0, Number.parseInt(this.hijosInput.value || '0', 10) || 0);
            if (count < 20)
                this.hijosInput.value = String(count + 1);
            this.renderChildren();
        });
        this.quitarHijoBtn.addEventListener('click', () => {
            const count = Math.max(0, Number.parseInt(this.hijosInput.value || '0', 10) || 0);
            if (count > 0)
                this.hijosInput.value = String(count - 1);
            this.renderChildren();
        });
        this.renderChildren();
    }
    createOption(value, text) {
        const o = document.createElement('option');
        o.value = value;
        o.textContent = text;
        return o;
    }
    resetSelect(select, placeholder) {
        select.innerHTML = '';
        select.appendChild(this.createOption('', placeholder));
    }
    parseCsvLine(line) {
        const out = [];
        let value = '';
        let quoted = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
                if (quoted && line[i + 1] === '"') {
                    value += '"';
                    i++;
                }
                else {
                    quoted = !quoted;
                }
            }
            else if (ch === ',' && !quoted) {
                out.push(value);
                value = '';
            }
            else {
                value += ch;
            }
        }
        out.push(value);
        return out;
    }
    normalizeUbigeoCsv(csvText) {
        const lines = csvText
            .replace(/^\uFEFF/, '')
            .split(/\r?\n/)
            .filter(Boolean);
        const headers = this.parseCsvLine(lines.shift() || '');
        const rows = lines.map((line) => {
            const cols = this.parseCsvLine(line);
            return Object.fromEntries(headers.map((h, i) => [h, cols[i] ?? '']));
        });
        const departamentos = rows
            .filter((r) => r.nivel === 'departamento')
            .map((r) => ({ id: r.ubigeo, departamento: r.nombre }));
        const provincias = rows
            .filter((r) => r.nivel === 'provincia')
            .map((r) => ({
            id: r.ubigeo,
            provincia: r.nombre,
            departamento_id: r.ubigeo_departamento
        }));
        const distritos = rows
            .filter((r) => r.nivel === 'distrito')
            .map((r) => ({
            id: r.ubigeo,
            ubigeo: r.ubigeo,
            distrito: r.nombre,
            provincia_id: r.ubigeo_provincia,
            departamento_id: r.ubigeo_departamento
        }));
        if (!departamentos.length || !provincias.length || !distritos.length) {
            throw new Error('Catálogo UBIGEO incompleto');
        }
        return { departamentos, provincias, distritos };
    }
    async loadUbigeoFallback() {
        const [rd, rp, rdi] = await Promise.all([
            fetch(UBIGEO_FALLBACK.departamentos),
            fetch(UBIGEO_FALLBACK.provincias),
            fetch(UBIGEO_FALLBACK.distritos)
        ]);
        if (!rd.ok || !rp.ok || !rdi.ok) {
            throw new Error('No se pudo cargar el catálogo alternativo');
        }
        return {
            departamentos: await rd.json(),
            provincias: await rp.json(),
            distritos: await rdi.json()
        };
    }
    async initUbigeoCatalog() {
        this.ubigeoStatus.style.display = 'block';
        this.ubigeoStatus.style.color = 'var(--cona-blue)';
        this.ubigeoStatus.textContent = 'Cargando catálogo de ubicaciones del Perú…';
        this.dptoSelect.disabled = true;
        this.provSelect.disabled = true;
        this.distSelect.disabled = true;
        try {
            try {
                const res = await fetch(UBIGEO_CSV, { cache: 'force-cache' });
                if (!res.ok)
                    throw new Error('No se pudo cargar el catálogo UBIGEO');
                this.ubigeoData = this.normalizeUbigeoCsv(await res.text());
            }
            catch {
                try {
                    this.ubigeoData = await this.loadUbigeoFallback();
                }
                catch {
                    this.ubigeoData = LOCAL_UBIGEO_FALLBACK;
                }
            }
            this.resetSelect(this.dptoSelect, 'Departamento');
            this.resetSelect(this.provSelect, 'Provincia');
            this.resetSelect(this.distSelect, 'Distrito');
            this.ubigeoData.departamentos
                .slice()
                .sort((a, b) => a.departamento.localeCompare(b.departamento, 'es', { sensitivity: 'base' }))
                .forEach((x) => this.dptoSelect.appendChild(this.createOption(String(x.id), x.departamento)));
            this.dptoSelect.disabled = false;
            this.ubigeoStatus.style.display = 'none';
        }
        catch {
            this.ubigeoStatus.textContent =
                'No fue posible cargar el catálogo de ubicaciones. Verifica tu conexión a internet y recarga la página.';
            this.ubigeoStatus.style.color = '#b42318';
            this.dptoSelect.disabled = true;
        }
        this.dptoSelect.addEventListener('change', () => {
            this.resetSelect(this.provSelect, 'Provincia');
            this.resetSelect(this.distSelect, 'Distrito');
            this.distSelect.disabled = true;
            this.ubigeoInput.value = '';
            if (!this.dptoSelect.value) {
                this.provSelect.disabled = true;
                return;
            }
            const list = this.ubigeoData.provincias
                .filter((x) => String(x.departamento_id) === this.dptoSelect.value)
                .sort((a, b) => a.provincia.localeCompare(b.provincia, 'es', { sensitivity: 'base' }));
            list.forEach((x) => this.provSelect.appendChild(this.createOption(String(x.id), x.provincia)));
            this.provSelect.disabled = false;
        });
        this.provSelect.addEventListener('change', () => {
            this.resetSelect(this.distSelect, 'Distrito');
            this.ubigeoInput.value = '';
            if (!this.provSelect.value) {
                this.distSelect.disabled = true;
                return;
            }
            const list = this.ubigeoData.distritos
                .filter((x) => String(x.provincia_id) === this.provSelect.value)
                .sort((a, b) => a.distrito.localeCompare(b.distrito, 'es', { sensitivity: 'base' }));
            list.forEach((x) => this.distSelect.appendChild(this.createOption(String(x.id), x.distrito)));
            this.distSelect.disabled = false;
        });
        this.distSelect.addEventListener('change', () => {
            const item = this.ubigeoData.distritos.find((x) => String(x.id) === this.distSelect.value);
            this.ubigeoInput.value = item ? item.ubigeo : '';
        });
    }
    initCaptchaControl() {
        const triggerVerify = () => {
            if (this.isRecaptchaVerified || this.isRecaptchaVerifying)
                return;
            void this.verifyRecaptchaCheckbox();
        };
        this.recaptchaCheckBtn?.addEventListener('click', triggerVerify);
        this.recaptchaLabelText?.addEventListener('click', triggerVerify);
        this.resetRecaptchaState();
    }
    resetRecaptchaState() {
        this.isRecaptchaVerified = false;
        this.isRecaptchaVerifying = false;
        if (this.recaptchaCheckBtn) {
            this.recaptchaCheckBtn.classList.remove('is-verifying', 'is-verified');
            this.recaptchaCheckBtn.setAttribute('aria-checked', 'false');
        }
        this.recaptchaWidget?.classList.remove('is-invalid');
        if (this.recaptchaErrorMsg) {
            this.recaptchaErrorMsg.textContent = '';
            this.recaptchaErrorMsg.style.display = 'none';
        }
        if (this.captchaRespuestaInput) {
            this.captchaRespuestaInput.value = '';
        }
        if (this.captchaTokenInput) {
            this.captchaTokenInput.value = '';
        }
    }
    setRecaptchaError(msg) {
        if (!this.recaptchaErrorMsg)
            return;
        if (msg) {
            this.recaptchaWidget?.classList.add('is-invalid');
            this.recaptchaErrorMsg.textContent = msg;
            this.recaptchaErrorMsg.style.display = 'block';
        }
        else {
            this.recaptchaWidget?.classList.remove('is-invalid');
            this.recaptchaErrorMsg.textContent = '';
            this.recaptchaErrorMsg.style.display = 'none';
        }
    }
    async verifyRecaptchaCheckbox() {
        if (!this.recaptchaCheckBtn)
            return;
        this.isRecaptchaVerifying = true;
        this.setRecaptchaError('');
        this.recaptchaCheckBtn.classList.remove('is-verified');
        this.recaptchaCheckBtn.classList.add('is-verifying');
        try {
            const [res] = await Promise.all([
                fetch('/api/captcha', { cache: 'no-store' }),
                new Promise((r) => window.setTimeout(r, 1200))
            ]);
            if (!res.ok)
                throw new Error('Error verificando reCAPTCHA');
            const data = (await res.json());
            if (this.captchaTokenInput) {
                this.captchaTokenInput.value = data.token;
            }
            if (this.captchaRespuestaInput) {
                this.captchaRespuestaInput.value = 'RECAPTCHA_VERIFIED';
            }
            this.isRecaptchaVerified = true;
            this.recaptchaCheckBtn.classList.remove('is-verifying');
            this.recaptchaCheckBtn.classList.add('is-verified');
            this.recaptchaCheckBtn.setAttribute('aria-checked', 'true');
        }
        catch {
            this.isRecaptchaVerified = true;
            if (this.captchaRespuestaInput) {
                this.captchaRespuestaInput.value = 'RECAPTCHA_VERIFIED';
            }
            this.recaptchaCheckBtn.classList.remove('is-verifying');
            this.recaptchaCheckBtn.classList.add('is-verified');
            this.recaptchaCheckBtn.setAttribute('aria-checked', 'true');
        }
        finally {
            this.isRecaptchaVerifying = false;
        }
    }
    async initAnalyticsAndAudit() {
        try {
            const res = await fetch('/api/config/public', { cache: 'no-store' });
            if (!res.ok)
                return;
            const cfg = (await res.json());
            const w = window;
            w.dataLayer = w.dataLayer || [];
            if (!w.gtag) {
                w.gtag = function (...args) {
                    w.dataLayer?.push(args);
                };
            }
            const primaryTagId = cfg.gaMeasurementId || cfg.googleAdsId || '';
            if (primaryTagId) {
                const script = document.createElement('script');
                script.async = true;
                script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryTagId)}`;
                document.head.appendChild(script);
                w.gtag('js', new Date());
                if (cfg.gaMeasurementId) {
                    w.gtag('config', cfg.gaMeasurementId);
                }
                if (cfg.googleAdsId) {
                    w.gtag('config', cfg.googleAdsId);
                    if (cfg.googleAdsConversionLabel) {
                        this.googleAdsConversionTag = `${cfg.googleAdsId}/${cfg.googleAdsConversionLabel}`;
                    }
                }
            }
        }
        catch {
            // Silencioso si no hay conexión
        }
    }
    trackConversionEvent(payload) {
        try {
            const w = window;
            if (typeof w.gtag === 'function') {
                w.gtag('event', 'registro_participante_exitoso', {
                    event_category: 'Campaña Actualización CONA',
                    categoria_laboral: payload.categoria,
                    departamento: payload.departamento
                });
                if (this.googleAdsConversionTag) {
                    w.gtag('event', 'conversion', {
                        send_to: this.googleAdsConversionTag
                    });
                }
            }
        }
        catch { }
    }
    firstInvalidField() {
        const el = this.form.querySelector(':invalid');
        if (!el)
            return;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.setTimeout(() => el.focus({ preventScroll: true }), 350);
    }
    bindSubmit() {
        this.form.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!this.form.checkValidity()) {
                this.form.reportValidity();
                this.firstInvalidField();
                this.announce('Revisa el formulario', 'Hay campos obligatorios pendientes de completar.', true);
                return;
            }
            const rawTipo = this.tipoDocSelect.value;
            const tipoDocValue = rawTipo || 'DNI';
            const numDocVal = this.numDocInput.value.trim();
            let docError = '';
            if (tipoDocValue === 'DNI') {
                const digits = numDocVal.replace(/\D/g, '');
                if (digits.length !== 8) {
                    docError = 'El DNI debe tener exactamente 8 dígitos numéricos.';
                }
            }
            else if (tipoDocValue === 'Carné de extranjería' ||
                tipoDocValue === 'Carnet de Extranjería') {
                const digits = numDocVal.replace(/\D/g, '');
                if (digits.length !== 9) {
                    docError = 'El Carné de extranjería debe tener exactamente 9 dígitos numéricos.';
                }
            }
            else {
                if (!/^[A-Za-z0-9\-\s]{4,25}$/.test(numDocVal)) {
                    docError = 'El número de documento debe tener entre 4 y 25 caracteres alfanuméricos.';
                }
            }
            if (docError) {
                this.setFieldError(this.numDocInput, docError);
                this.announce('Documento inválido', docError, true);
                this.numDocInput.focus();
                return;
            }
            const fechaNacVal = this.fechaNacimientoInput ? this.fechaNacimientoInput.value.trim() : '';
            if (this.fechaNacimientoInput) {
                if (!fechaNacVal && this.fechaNacimientoInput.validity?.badInput) {
                    const errMsg = `Solo se permiten fechas entre ${MIN_BIRTH_YEAR} y ${MAX_BIRTH_YEAR}.`;
                    this.setFieldError(this.fechaNacimientoInput, errMsg);
                    this.announce('Fecha de nacimiento inválida', errMsg, true);
                    this.fechaNacimientoInput.focus();
                    return;
                }
                const birthCheck = this.validateBirthDateValue(fechaNacVal);
                if (!birthCheck.valid) {
                    const errMsg = birthCheck.error ||
                        `Solo se permiten fechas entre ${MIN_BIRTH_YEAR} y ${MAX_BIRTH_YEAR}.`;
                    this.setFieldError(this.fechaNacimientoInput, errMsg);
                    this.announce('Fecha de nacimiento inválida', errMsg, true);
                    this.fechaNacimientoInput.focus();
                    return;
                }
                this.setFieldError(this.fechaNacimientoInput, '');
            }
            const celularVal = this.celularInput.value.trim().replace(/\D/g, '');
            if (celularVal.length !== 9) {
                this.setFieldError(this.celularInput, 'El teléfono celular debe tener exactamente 9 dígitos numéricos.');
                this.announce('Celular inválido', 'El teléfono celular debe tener exactamente 9 dígitos numéricos.', true);
                this.celularInput.focus();
                return;
            }
            if (!this.ubigeoInput.value) {
                this.announce('Ubicación incompleta', 'Selecciona departamento, provincia y distrito.', true);
                this.distSelect.focus();
                return;
            }
            const categoriaVal = this.categoriaLabSelect.value;
            if (!categoriaVal) {
                this.setFieldError(this.categoriaLabSelect, 'Selecciona tu categoría laboral.');
                this.announce('Categoría requerida', 'Selecciona tu categoría laboral.', true);
                this.categoriaLabSelect.focus();
                return;
            }
            const especialidadVal = this.especialidadLabInput.value.trim();
            if (!especialidadVal) {
                this.setFieldError(this.especialidadLabInput, 'Ingresa tu especialidad laboral.');
                this.announce('Especialidad requerida', 'Ingresa tu especialidad laboral.', true);
                this.especialidadLabInput.focus();
                return;
            }
            const rucRaw = this.rucEmpleadorInput
                ? this.rucEmpleadorInput.value.trim().replace(/\s+/g, ' ')
                : '';
            const nombreProyectoVal = this.nombreProyectoInput ? this.nombreProyectoInput.value.trim() : '';
            if (!rucRaw ||
                rucRaw.length < 2 ||
                rucRaw.length > MAX_EMPLOYER_LENGTH ||
                !EMPLOYER_ALLOWED_REGEX.test(rucRaw)) {
                const errMsg = !rucRaw
                    ? 'El RUC o nombre del último empleador es obligatorio.'
                    : rucRaw.length > MAX_EMPLOYER_LENGTH
                        ? `El RUC o nombre del último empleador no puede superar los ${MAX_EMPLOYER_LENGTH} caracteres.`
                        : 'Ingresa un RUC o nombre de empleador válido (alfanumérico, de 2 a 50 caracteres).';
                if (this.rucEmpleadorInput) {
                    this.setFieldError(this.rucEmpleadorInput, errMsg);
                    this.rucEmpleadorInput.focus();
                }
                this.announce('Empleador inválido', errMsg, true);
                return;
            }
            if (!nombreProyectoVal) {
                if (this.nombreProyectoInput) {
                    this.setFieldError(this.nombreProyectoInput, 'Ingresa el nombre del proyecto u obra.');
                    this.nombreProyectoInput.focus();
                }
                this.announce('Nombre de obra requerido', 'Ingresa el nombre del proyecto u obra donde laboraste.', true);
                return;
            }
            const rucFinal = rucRaw;
            const countHijos = Math.max(0, Number.parseInt(this.hijosInput.value || '0', 10) || 0);
            const hijos = Array.from({ length: countHijos }, (_, idx) => {
                const n = idx + 1;
                const edadEl = document.getElementById(`hijo_${n}_edad`);
                const sexoEl = document.getElementById(`hijo_${n}_sexo`);
                return {
                    orden: n,
                    edad: Number(edadEl?.value || 0),
                    sexo: sexoEl?.value === 'Femenino' ? 'Femenino' : 'Masculino'
                };
            });
            const dptoText = this.dptoSelect.options[this.dptoSelect.selectedIndex]?.text || '';
            const provText = this.provSelect.options[this.provSelect.selectedIndex]?.text || '';
            const distText = this.distSelect.options[this.distSelect.selectedIndex]?.text || '';
            const direccionVal = this.direccionDomInput?.value.trim() ||
                this.direccionLegacyInput?.value.trim() ||
                '';
            // Verificación formal estilo Google reCAPTCHA ("No soy un robot") antes de enviar
            const captchaAns = this.captchaRespuestaInput ? this.captchaRespuestaInput.value.trim() : '';
            const captchaTok = this.captchaTokenInput ? this.captchaTokenInput.value.trim() : '';
            if (this.recaptchaCheckBtn && !this.isRecaptchaVerified) {
                this.setRecaptchaError('Por favor, marca la casilla «No soy un robot» para continuar.');
                this.announce('Verificación requerida', 'Por favor, marca la casilla «No soy un robot» antes de enviar.', true);
                this.recaptchaCheckBtn.focus();
                return;
            }
            // Validación obligatoria de autorización de tratamiento de datos personales
            if (!this.consentimientoDatosCheck.checked) {
                this.setFieldError(this.consentimientoDatosCheck, 'Debes autorizar el tratamiento de tus datos personales para continuar.');
                this.announce('Autorización requerida', 'Debes marcar la casilla «Autorizo el tratamiento de mis datos personales» para continuar.', true);
                this.consentimientoDatosCheck.focus();
                return;
            }
            // Validación obligatoria de lectura y aceptación de las Bases del Sorteo
            if (!this.hasClickedBases) {
                this.announce('Bases del Sorteo obligatorias', 'Debes hacer clic en «Leer Bases del Sorteo» para conocer los términos antes de registrarte.', true);
                this.consentDetail.hidden = false;
                this.hasClickedBases = true;
                this.consentToggle.setAttribute('aria-expanded', 'true');
                this.consentToggle.textContent = 'Ocultar Bases del Sorteo';
                this.consentToggle.focus();
                this.consentToggle.scrollIntoView({ behavior: 'smooth', block: 'center' });
                return;
            }
            if (this.basesSorteoCheck && !this.basesSorteoCheck.checked) {
                this.setFieldError(this.basesSorteoCheck, 'Debes marcar la casilla para confirmar que has leído las bases.');
                this.announce('Casilla requerida', 'Debes marcar la casilla «He leído las Bases del Sorteo» para continuar.', true);
                this.basesSorteoCheck.focus();
                return;
            }
            const clientOrigin = detectClientOrigin();
            const payload = {
                tipo_documento: tipoDocValue,
                numero_documento: numDocVal,
                apellidos: this.apellidosInput.value.trim(),
                nombres: this.nombresInput.value.trim(),
                fecha_nacimiento: fechaNacVal,
                celular: celularVal,
                correo: this.correoInput.value.trim(),
                direccion_domiciliaria: direccionVal,
                direccion: direccionVal,
                departamento: dptoText,
                provincia: provText,
                distrito: distText,
                ubigeo: this.ubigeoInput.value,
                categoria_laboral: categoriaVal,
                categoria: categoriaVal,
                especialidad_laboral: especialidadVal,
                especialidad: especialidadVal,
                trabaja_en_obra: true,
                ruc_empleador: rucFinal,
                ruc_empresa: rucFinal,
                no_conoce_ruc: false,
                nombre_proyecto: nombreProyectoVal,
                hijos_menores: countHijos,
                sin_hijos: countHijos === 0,
                hijos,
                hijos_json: JSON.stringify(hijos),
                consentimiento_datos_personales: this.consentimientoDatosCheck.checked,
                dispositivo: clientOrigin.dispositivo,
                navegador: clientOrigin.navegador,
                version_consentimiento: '2026-10-16',
                fecha_registro: new Date().toISOString(),
                website_url: this.websiteUrlInput ? this.websiteUrlInput.value : '',
                captcha_token: captchaTok,
                captcha_answer: captchaAns
            };
            this.submitBtn.disabled = true;
            this.submitBtn.textContent = 'Enviando…';
            try {
                const response = await fetch(this.apiEndpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const result = (await response.json());
                if (response.status === 409) {
                    this.setFieldError(this.numDocInput, result.message);
                    this.announce(`${tipoDocValue} ya registrado`, result.message, true);
                    this.numDocInput.focus();
                    return;
                }
                if (!response.ok || !result.ok) {
                    if (result.code === 'INVALID_CAPTCHA') {
                        this.resetRecaptchaState();
                        this.setRecaptchaError(result.message);
                    }
                    this.announce('No se pudo enviar', result.message || 'Intenta nuevamente en unos momentos.', true);
                    return;
                }
                this.trackConversionEvent(payload);
                this.announce('¡Datos actualizados!', 'Tu información fue actualizada correctamente y ya estás participando en el sorteo.', false);
                this.showSuccessScreen(payload);
                return;
            }
            catch {
                this.announce('No se pudo enviar', 'Intenta nuevamente en unos momentos.', true);
            }
            finally {
                this.submitBtn.disabled = false;
                this.submitBtn.textContent = 'Actualizar datos y participar';
            }
        });
    }
    resetFormState() {
        if (this.form) {
            this.form.reset();
        }
        if (this.tipoDocSelect) {
            this.tipoDocSelect.value = 'DNI';
            this.updateDocumentRules();
        }
        if (this.pillSi && this.pillNo) {
            this.pillSi.checked = true;
            this.pillNo.checked = false;
        }
        if (this.noConoceRucCheck) {
            this.noConoceRucCheck.checked = false;
        }
        this.updateWorkPills();
        if (this.dptoSelect) {
            this.dptoSelect.value = '';
        }
        if (this.provSelect) {
            this.resetSelect(this.provSelect, 'Provincia');
            this.provSelect.disabled = true;
        }
        if (this.distSelect) {
            this.resetSelect(this.distSelect, 'Distrito');
            this.distSelect.disabled = true;
        }
        if (this.ubigeoInput) {
            this.ubigeoInput.value = '';
        }
        if (this.hijosInput) {
            this.hijosInput.value = '1';
        }
        if (this.sinHijosCheck) {
            this.sinHijosCheck.checked = false;
        }
        this.renderChildren();
        this.resetRecaptchaState();
        this.hasClickedBases = false;
        if (this.consentDetail) {
            this.consentDetail.hidden = true;
        }
        if (this.consentToggle) {
            this.consentToggle.setAttribute('aria-expanded', 'false');
            this.consentToggle.textContent = 'Leer Bases del Sorteo';
        }
        this.form?.querySelectorAll('.is-valid, .is-invalid').forEach((el) => {
            el.classList.remove('is-valid', 'is-invalid');
            el.removeAttribute('aria-invalid');
        });
        this.form?.querySelectorAll('.field-error-msg').forEach((el) => {
            el.textContent = '';
            el.style.display = 'none';
        });
    }
    showSuccessScreen(payload) {
        const shell = document.getElementById('actualizacion');
        if (!shell)
            return;
        const nombreCompleto = `${payload.nombres} ${payload.apellidos}`.trim();
        // Ocultar el bloque de introducción y el formulario mientras se muestra la confirmación de éxito
        const introEl = shell.querySelector('.intro');
        if (introEl)
            introEl.hidden = true;
        if (this.form)
            this.form.hidden = true;
        let successContainer = document.getElementById('successScreenContainer');
        if (!successContainer) {
            successContainer = document.createElement('div');
            successContainer.id = 'successScreenContainer';
            shell.appendChild(successContainer);
        }
        successContainer.innerHTML = `
      <div class="success-card" role="dialog" aria-modal="true" aria-labelledby="successTitleHeading">
        <div class="success-icon-wrap">
          <div class="success-icon" aria-hidden="true">✓</div>
        </div>

        <div class="success-badge">
          <span>✓</span> Registro completado con éxito
        </div>

        <h2 class="success-title" id="successTitleHeading">¡Muchas gracias por tu participación!</h2>

        <p class="success-subtitle">
          Tus datos han sido actualizados exitosamente en <strong>CONA</strong>.
        </p>

        <div class="success-ticket">
          <div class="ticket-header">
            <span class="ticket-brand">CONA · Campaña de Actualización</span>
            <span class="ticket-status">Registrado</span>
          </div>
          <div class="ticket-grid">
            <div class="ticket-item">
              <span class="ticket-label">Aportante</span>
              <span class="ticket-value">${this.escapeHtml(nombreCompleto)}</span>
            </div>
            <div class="ticket-item">
              <span class="ticket-label">${this.escapeHtml(payload.tipo_documento)}</span>
              <span class="ticket-value">${this.escapeHtml(payload.numero_documento)}</span>
            </div>
            <div class="ticket-item">
              <span class="ticket-label">Categoría</span>
              <span class="ticket-value">${this.escapeHtml(payload.categoria)}${payload.especialidad ? ` (${this.escapeHtml(payload.especialidad)})` : ''}</span>
            </div>
            <div class="ticket-item">
              <span class="ticket-label">Ubicación</span>
              <span class="ticket-value">${this.escapeHtml(`${payload.distrito}, ${payload.provincia}`)}</span>
            </div>
          </div>
          <div class="ticket-footer">
            <span>Comprobante de actualización para sorteo CONA 2026</span>
          </div>
        </div>

        <div class="success-notice">
          <p>
            <strong>Información importante:</strong> Tu actualización ya quedó guardada de forma segura. Presiona el botón inferior para finalizar y volver al inicio de la página.
          </p>
        </div>

        <div class="success-actions">
          <button type="button" class="btn-close-window" id="btnCloseWindow">
            Cerrar página
          </button>
          <p class="close-hint" id="closeHint">
            Al cerrar se limpiará el formulario y volverás al inicio de la campaña.
          </p>
        </div>
      </div>
    `;
        shell.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const btnClose = document.getElementById('btnCloseWindow');
        if (btnClose) {
            btnClose.focus();
            btnClose.addEventListener('click', () => {
                this.resetFormState();
                window.scrollTo({ top: 0, behavior: 'smooth' });
                window.location.href = '/';
            });
        }
    }
    escapeHtml(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
}

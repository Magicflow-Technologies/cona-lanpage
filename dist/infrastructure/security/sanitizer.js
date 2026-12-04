"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RFC_EMAIL_REGEX = void 0;
exports.escapeHtml = escapeHtml;
exports.sanitizeString = sanitizeString;
exports.sanitizeEmail = sanitizeEmail;
exports.parseBooleanField = parseBooleanField;
exports.parseUserAgentOrigin = parseUserAgentOrigin;
exports.validateAndSanitizeParticipanteDTO = validateAndSanitizeParticipanteDTO;
const AppError_1 = require("../../core/errors/AppError");
const HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
    '`': '&#x60;'
};
/**
 * Escapa caracteres especiales HTML para prevenir ataques Cross-Site Scripting (XSS).
 */
function escapeHtml(raw) {
    return raw.replace(/[&<>"'/`]/g, (char) => HTML_ESCAPE_MAP[char] || char);
}
/**
 * Limpia espacios extremos, elimina caracteres de control invisibles,
 * normaliza espacios múltiples y escapa caracteres peligrosos contra XSS.
 */
function sanitizeString(value, maxLength = 250) {
    if (typeof value !== 'string') {
        return '';
    }
    const cleaned = value
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, maxLength);
    return escapeHtml(cleaned);
}
/**
 * Sanitiza correo electrónico preservando caracteres válidos RFC 5322 pero eliminando espacios.
 */
function sanitizeEmail(value) {
    if (typeof value !== 'string')
        return '';
    return value.trim().toLowerCase().slice(0, 150);
}
/**
 * Expresión regular estándar RFC 5322 para validación de correo electrónico.
 */
exports.RFC_EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
function parseBooleanField(val) {
    if (typeof val === 'boolean')
        return val;
    if (typeof val === 'number')
        return val === 1;
    if (typeof val === 'string') {
        const normalized = val.trim().toLowerCase();
        return ['true', '1', 'sí', 'si', 'on', 'yes'].includes(normalized);
    }
    return false;
}
/**
 * Extrae el Sistema Operativo / Dispositivo y Navegador Web desde un User-Agent HTTP
 * como respaldo del servidor cuando el cliente no adjunta esos metadatos.
 */
function parseUserAgentOrigin(userAgent) {
    const ua = (userAgent || '').trim();
    if (!ua) {
        return { dispositivo: 'Desconocido', navegador: 'Desconocido' };
    }
    let dispositivo = 'Desconocido';
    if (/Windows Phone/i.test(ua)) {
        dispositivo = 'Windows Phone';
    }
    else if (/Android/i.test(ua)) {
        dispositivo = 'Android';
    }
    else if (/iPhone/i.test(ua)) {
        dispositivo = 'iPhone / iOS';
    }
    else if (/iPad/i.test(ua)) {
        dispositivo = 'iPad / iOS';
    }
    else if (/iPod/i.test(ua)) {
        dispositivo = 'iPod / iOS';
    }
    else if (/CrOS/i.test(ua)) {
        dispositivo = 'ChromeOS';
    }
    else if (/Windows/i.test(ua)) {
        dispositivo = 'Windows';
    }
    else if (/Macintosh|Mac OS X/i.test(ua)) {
        dispositivo = 'Mac';
    }
    else if (/Linux/i.test(ua)) {
        dispositivo = 'Linux';
    }
    let navegador = 'Otro';
    if (/WhatsApp/i.test(ua)) {
        navegador = 'WhatsApp Browser';
    }
    else if (/FBAN|FBAV/i.test(ua)) {
        navegador = 'Facebook Browser';
    }
    else if (/Instagram/i.test(ua)) {
        navegador = 'Instagram Browser';
    }
    else if (/EdgA|EdgiOS|Edg\//i.test(ua)) {
        navegador = 'Edge';
    }
    else if (/OPR\/|Opera/i.test(ua)) {
        navegador = 'Opera';
    }
    else if (/SamsungBrowser/i.test(ua)) {
        navegador = 'Samsung Internet';
    }
    else if (/UCBrowser/i.test(ua)) {
        navegador = 'UC Browser';
    }
    else if (/Firefox|FxiOS/i.test(ua)) {
        navegador = 'Firefox';
    }
    else if (/CriOS|Chrome/i.test(ua)) {
        navegador = 'Chrome';
    }
    else if (/Safari/i.test(ua)) {
        navegador = 'Safari';
    }
    else if (/MSIE|Trident/i.test(ua)) {
        navegador = 'Internet Explorer';
    }
    return { dispositivo, navegador };
}
const VALID_CATEGORIES = new Set(['Peón', 'Peon', 'Oficial', 'Operario']);
/**
 * Valida y sanitiza la carga útil según la matriz oficial de datos de la campaña CONA:
 * 1. Documento de Identidad:
 *    - tipo_documento: 'DNI' | 'Carnet de Extranjería' *
 *    - numero_documento: 8 dígitos (DNI) o 9 dígitos (Carnet de Extranjería) *
 * 2. Identificación Personal:
 *    - apellidos *
 *    - nombres *
 * 3. Contacto y Residencia:
 *    - celular (9 dígitos) *
 *    - correo (opcional, RFC válido)
 *    - direccion (obligatorio) *
 *    - departamento, provincia, distrito *
 * 4. Datos Laborales:
 *    - ruc_empresa (opcional, 11 dígitos numéricos si se llena)
 *    - nombre_proyecto (opcional)
 *    - categoria ('Peón' | 'Oficial' | 'Operario') *
 *    - especialidad (opcional)
 * 5. Hijos menores + Consentimiento *
 */
function validateAndSanitizeParticipanteDTO(raw) {
    // 1. Documento de Identidad
    const rawTipoDoc = String(raw.tipo_documento ?? 'DNI').trim();
    let tipo_documento;
    if (rawTipoDoc === 'Carné de extranjería' ||
        rawTipoDoc === 'Carnet de Extranjería' ||
        rawTipoDoc === 'Carnet de Extranjeria' ||
        rawTipoDoc === 'CE') {
        tipo_documento = 'Carné de extranjería';
    }
    else if (rawTipoDoc === 'Pasaporte') {
        tipo_documento = 'Pasaporte';
    }
    else if (rawTipoDoc === 'Permiso temporal de permanencia' ||
        rawTipoDoc === 'PTP') {
        tipo_documento = 'Permiso temporal de permanencia';
    }
    else if (rawTipoDoc === 'Otro documento') {
        tipo_documento = 'Otro documento';
    }
    else if (rawTipoDoc === 'DNI') {
        tipo_documento = 'DNI';
    }
    else {
        throw new AppError_1.AppError('Selecciona un tipo de documento válido (DNI, Carné de extranjería, Pasaporte, Permiso temporal de permanencia u Otro documento).', 400, 'INVALID_DOCUMENT_TYPE');
    }
    let numero_documento = String(raw.numero_documento ?? raw.dni ?? '').trim();
    if (tipo_documento === 'DNI') {
        numero_documento = numero_documento.replace(/\D/g, '');
        if (!/^[0-9]{8}$/.test(numero_documento)) {
            throw new AppError_1.AppError('Ingresa exactamente 8 dígitos numéricos para el DNI.', 400, 'INVALID_DNI_FORMAT');
        }
    }
    else if (tipo_documento === 'Carné de extranjería' || tipo_documento === 'Carnet de Extranjería') {
        numero_documento = numero_documento.replace(/\D/g, '');
        if (!/^[0-9]{9}$/.test(numero_documento)) {
            throw new AppError_1.AppError('Ingresa exactamente 9 dígitos numéricos para el Carné de extranjería.', 400, 'INVALID_CE_FORMAT');
        }
    }
    else {
        numero_documento = sanitizeString(numero_documento, 30);
        if (numero_documento.length < 4 || numero_documento.length > 25) {
            throw new AppError_1.AppError('Ingresa un número de documento válido para el tipo seleccionado (entre 4 y 25 caracteres).', 400, 'INVALID_DOCUMENT_NUMBER');
        }
    }
    // 2. Identificación Personal (Apellidos y Nombres independientes)
    const nombres = sanitizeString(raw.nombres ?? raw.nombre, 100);
    if (nombres.length < 2) {
        throw new AppError_1.AppError('Ingresa tus nombres (mínimo 2 caracteres).', 400, 'INVALID_FIRSTNAME');
    }
    const apellidos = sanitizeString(raw.apellidos, 100);
    if (apellidos.length < 2) {
        throw new AppError_1.AppError('Ingresa tus apellidos (mínimo 2 caracteres).', 400, 'INVALID_LASTNAME');
    }
    // Fecha de nacimiento (AAAA-MM-DD, obligatoria, año entre 1926 y 2008 y fecha real de calendario)
    const fecha_nacimiento = String(raw.fecha_nacimiento ?? '').trim();
    if (!fecha_nacimiento || !/^\d{4}-\d{2}-\d{2}$/.test(fecha_nacimiento)) {
        throw new AppError_1.AppError('Ingresa una fecha de nacimiento válida (día, mes y año entre 1926 y 2008).', 400, 'INVALID_BIRTHDATE');
    }
    const [birthYearStr, birthMonthStr, birthDayStr] = fecha_nacimiento.split('-');
    const birthYear = Number.parseInt(birthYearStr, 10);
    const birthMonth = Number.parseInt(birthMonthStr, 10);
    const birthDay = Number.parseInt(birthDayStr, 10);
    if (Number.isNaN(birthYear) || birthYear < 1926 || birthYear > 2008) {
        throw new AppError_1.AppError('Solo se permiten fechas entre 1926 y 2008.', 400, 'INVALID_BIRTHDATE_YEAR');
    }
    if (Number.isNaN(birthMonth) || birthMonth < 1 || birthMonth > 12) {
        throw new AppError_1.AppError('Selecciona un mes de nacimiento válido.', 400, 'INVALID_BIRTHDATE');
    }
    const maxDayOfMonth = new Date(Date.UTC(birthYear, birthMonth, 0)).getUTCDate();
    if (Number.isNaN(birthDay) || birthDay < 1 || birthDay > maxDayOfMonth) {
        throw new AppError_1.AppError(`El día ingresado no es válido para el mes seleccionado (máximo ${maxDayOfMonth} días).`, 400, 'INVALID_BIRTHDATE');
    }
    // 3. Contacto y Residencia
    const celular = String(raw.celular ?? '')
        .replace(/\D/g, '')
        .trim();
    if (!/^[0-9]{9}$/.test(celular)) {
        throw new AppError_1.AppError('Ingresa exactamente 9 dígitos numéricos para el teléfono celular.', 400, 'INVALID_PHONE');
    }
    const correo = sanitizeEmail(raw.correo);
    if (correo && !exports.RFC_EMAIL_REGEX.test(correo)) {
        throw new AppError_1.AppError('Si ingresas un correo electrónico, debe tener un formato válido.', 400, 'INVALID_EMAIL');
    }
    const direccion = sanitizeString(raw.direccion_domiciliaria ?? raw.direccion, 200);
    if (direccion.length < 3) {
        throw new AppError_1.AppError('Ingresa tu dirección domiciliaria completa.', 400, 'REQUIRED_ADDRESS');
    }
    const departamento = sanitizeString(raw.departamento, 60);
    const provincia = sanitizeString(raw.provincia, 60);
    const distrito = sanitizeString(raw.distrito, 60);
    if (!departamento || !provincia || !distrito) {
        throw new AppError_1.AppError('Selecciona departamento, provincia y distrito.', 400, 'INCOMPLETE_LOCATION');
    }
    const ubigeo = String(raw.ubigeo || '')
        .replace(/\D/g, '')
        .slice(0, 6);
    // 4. Información Laboral
    const rawCategoria = String(raw.categoria_laboral ?? raw.categoria ?? '').trim();
    if (!rawCategoria || !VALID_CATEGORIES.has(rawCategoria)) {
        throw new AppError_1.AppError('Selecciona una categoría laboral válida (Peón, Oficial u Operario).', 400, 'REQUIRED_CATEGORY');
    }
    const categoria = rawCategoria === 'Peon' ? 'Peón' : sanitizeString(rawCategoria, 40);
    const categoria_laboral = categoria;
    const especialidad = sanitizeString(raw.especialidad_laboral ?? raw.especialidad, 120);
    const especialidad_laboral = especialidad;
    // Pregunta: ¿Actualmente trabajas en una obra de construcción civil?
    const trabaja_en_obra = raw.trabaja_en_obra !== undefined
        ? parseBooleanField(raw.trabaja_en_obra)
        : true;
    const rawEmployer = String(raw.ruc_empleador ?? raw.ruc_empresa ?? '')
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .trim()
        .replace(/\s+/g, ' ');
    if (!rawEmployer) {
        throw new AppError_1.AppError('El RUC o nombre del último empleador es obligatorio.', 400, 'INVALID_RUC');
    }
    if (rawEmployer.length < 2 || rawEmployer.length > 50) {
        throw new AppError_1.AppError('El RUC o nombre del último empleador debe tener entre 2 y 50 caracteres.', 400, 'INVALID_RUC');
    }
    if (!/^[A-Za-z0-9ÁÉÍÓÚáéíóúÑñÜü\s.\-&,/]+$/.test(rawEmployer)) {
        throw new AppError_1.AppError('El RUC o nombre del último empleador solo puede contener caracteres alfanuméricos y espacios.', 400, 'INVALID_RUC');
    }
    const ruc_empleador = escapeHtml(rawEmployer);
    const no_conoce_ruc = false;
    const nombre_proyecto = sanitizeString(raw.nombre_proyecto, 150);
    if (!nombre_proyecto) {
        throw new AppError_1.AppError('El nombre del proyecto u obra es obligatorio.', 400, 'REQUIRED_PROJECT_NAME');
    }
    const ruc_empresa = ruc_empleador;
    // 5. Hijos menores de edad
    let rawHijosArray = [];
    if (Array.isArray(raw.hijos)) {
        rawHijosArray = raw.hijos;
    }
    else if (typeof raw.hijos_json === 'string' && raw.hijos_json.trim()) {
        try {
            const parsed = JSON.parse(raw.hijos_json);
            if (Array.isArray(parsed)) {
                rawHijosArray = parsed;
            }
        }
        catch {
            rawHijosArray = [];
        }
    }
    const hijos_detalle = [];
    for (let i = 0; i < Math.min(rawHijosArray.length, 20); i++) {
        const item = rawHijosArray[i];
        const edadNum = Number.parseInt(String(item?.edad ?? ''), 10);
        if (Number.isNaN(edadNum) || edadNum < 0 || edadNum > 17) {
            throw new AppError_1.AppError(`Indica una edad válida (0 a 17 años) para el hijo(a) ${i + 1}.`, 400, 'INVALID_CHILD_AGE');
        }
        const sexoRaw = String(item?.sexo ?? '').trim();
        if (sexoRaw !== 'Masculino' && sexoRaw !== 'Femenino') {
            throw new AppError_1.AppError(`Selecciona el sexo para el hijo(a) ${i + 1}.`, 400, 'INVALID_CHILD_SEX');
        }
        hijos_detalle.push({ orden: i + 1, edad: edadNum, sexo: sexoRaw });
    }
    const hijos_menores = Math.max(0, Math.min(20, raw.hijos_menores !== undefined
        ? Number.parseInt(String(raw.hijos_menores), 10) || 0
        : hijos_detalle.length));
    const consentimiento_datos_personales = parseBooleanField(raw.consentimiento_datos_personales ?? raw.acepta_terminos);
    if (!consentimiento_datos_personales) {
        throw new AppError_1.AppError('Debes autorizar el tratamiento de tus datos personales para participar.', 400, 'CONSENT_REQUIRED');
    }
    // 6. Origen técnico de la visita (Dispositivo / Navegador)
    const rawDispositivo = sanitizeString(raw.dispositivo, 60);
    const rawNavegador = sanitizeString(raw.navegador, 60);
    const dispositivo = rawDispositivo || 'No detectado';
    const navegador = rawNavegador || 'No detectado';
    return {
        tipo_documento,
        numero_documento,
        nombres,
        apellidos,
        fecha_nacimiento,
        celular,
        correo: correo ? escapeHtml(correo) : '',
        direccion_domiciliaria: direccion,
        direccion,
        departamento,
        provincia,
        distrito,
        ubigeo,
        categoria_laboral,
        categoria,
        especialidad_laboral: especialidad,
        especialidad,
        trabaja_en_obra,
        ruc_empleador,
        ruc_empresa,
        no_conoce_ruc,
        nombre_proyecto,
        hijos_menores,
        hijos_json: JSON.stringify(hijos_detalle),
        hijos_detalle,
        consentimiento_datos_personales,
        dispositivo,
        navegador
    };
}
//# sourceMappingURL=sanitizer.js.map
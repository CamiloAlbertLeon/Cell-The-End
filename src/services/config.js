// ============================================================
// Configuración general de Cel The End
// ============================================================
// Valores de negocio en un solo lugar (los usa la tienda y los paneles).

export const API_URL = import.meta.env.VITE_API_URL || '/api';

// ---------- Base de datos en línea (Supabase) ----------
// Con estos dos valores, todos los visitantes comparten los mismos datos.
// Son públicos: están hechos para ir dentro de la página. La seguridad la
// ponen los permisos de supabase/esquema.sql (RLS).
// Para volver a usar db.json (sin Supabase), pon VITE_SUPABASE_URL= vacío en .env.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://vmzyeteoqxnhpenrfuqe.supabase.co';
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_z7lajXnWzjDiwhgS6NPl7w_edQm1KRa';
export const USA_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_KEY);
export const BUCKET_IMAGENES = 'imagenes';

// Base de datos en el navegador (modo local, p. ej. GitHub Pages).
// Si cambias db.semilla.json y quieres que se recargue, sube la versión.
export const CLAVE_DB_LOCAL = 'celtheend_db';
export const VERSION_DB_LOCAL = 5; // súbelo cuando cambie db.semilla.json (p. ej. imágenes nuevas)

// Dirección pública de la tienda (GitHub Pages). Los correos cargan desde aquí el logo y las fotos,
// porque Gmail y Outlook no pueden ver imágenes de localhost.
export const URL_PUBLICA = import.meta.env.VITE_URL_PUBLICA || 'https://camiloalbertleon.github.io/Cell-The-End/';
export const NOMBRE_TIENDA = 'Cel The End';
export const TELEFONO_TIENDA = '849-388-8127';
export const WHATSAPP_TIENDA = '829-017-9696';
export const CORREO_SOPORTE = '2024-0379@unad.edu.do';
export const HORARIO = 'Lun a Sáb · 8:30 a. m. – 7:00 p. m.';

export const COSTO_ENVIO = 350;
export const ENVIO_GRATIS_DESDE = 20000;
export const PORCENTAJE_ITBIS = 0.18;
export const TASA_USD = 60.5; // RD$ por US$ (solo para mostrar precios en dólares)
export const COMISION_VENDEDOR = 0.03;
export const META_EQUIPOS_MES = 25;

export const CATEGORIAS = [
  { id: 'celulares', nombre: 'Celulares' },
  { id: 'tablets', nombre: 'Tablets' },
  { id: 'accesorios', nombre: 'Accesorios' },
];

export const ROLES = {
  cliente: 'Cliente',
  vendedor: 'Vendedor',
  analista: 'Analista',
  cobrador: 'Cobrador',
  admin: 'Administrador',
};

export const ESTADOS_PEDIDO = {
  pendiente: { nombre: 'Pendiente de pago', tono: 'aviso' },
  pagado: { nombre: 'Pagado', tono: 'exito' },
  preparando: { nombre: 'Preparando', tono: 'info' },
  enviado: { nombre: 'Enviado', tono: 'info' },
  listo_retiro: { nombre: 'Listo para retirar', tono: 'info' },
  entregado: { nombre: 'Entregado', tono: 'exito' },
  cancelado: { nombre: 'Cancelado', tono: 'error' },
};

export const ESTADOS_FINANCIAMIENTO = {
  en_revision: { nombre: 'En revisión', tono: 'aviso' },
  aprobado: { nombre: 'Aprobado', tono: 'info' },
  rechazado: { nombre: 'Rechazado', tono: 'error' },
};

export const METODOS_PAGO = {
  tarjeta: 'Tarjeta',
  efectivo: 'Efectivo',
  financiamiento: 'Financiamiento',
};

// Colores de acento (Preferencias). Cada uno define los 4 tonos que usa la interfaz.
export const ACENTOS = {
  azul: { nombre: 'Azul', 600: '#2B59E8', 700: '#1F45C2', 100: '#DCE6FF', 50: '#EEF3FF' },
  morado: { nombre: 'Morado', 600: '#7B3FE4', 700: '#6430C4', 100: '#E8DDFD', 50: '#F4EFFF' },
  verde: { nombre: 'Verde', 600: '#13865A', 700: '#0E6B47', 100: '#CDEFDF', 50: '#E4F6EE' },
  naranja: { nombre: 'Naranja', 600: '#D9531E', 700: '#B4431A', 100: '#FCE0D3', 50: '#FEF1EA' },
  rosa: { nombre: 'Rosa', 600: '#C2367A', 700: '#9E2C63', 100: '#F8D9E8', 50: '#FCEEF5' },
  turquesa: { nombre: 'Turquesa', 600: '#0E7C8A', 700: '#0B6470', 100: '#CDEDF1', 50: '#E6F6F8' },
};

export const PREFERENCIAS_POR_DEFECTO = {
  tema: 'claro', // claro | oscuro | auto
  acento: 'azul',
  tamanoTexto: 'normal', // pequeno | normal | grande
  altoContraste: false,
  subrayarEnlaces: false,
  reducirAnimaciones: false,
  modoCompacto: false,
  sonidos: false,
  vibracion: true,
  vistaCatalogo: 'cuadricula', // cuadricula | lista
  mostrarCuotas: true,
  guardarBusquedas: true,
  idioma: 'es-DO',
  moneda: 'DOP', // DOP | USD
};

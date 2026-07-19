# FacturaKey ⚡

**Facturador electrónico ARCA (ex AFIP) open-source, listo para usar.** Clonalo, poné tu API key y emití facturas legales con CAE, PDF y código QR en minutos — sin pelearte con SOAP, certificados ni web services.

Construido en React + Vite + Tailwind sobre la API de [KeyCAE.ar](https://keycae.ar). De hecho, esta app fue generada casi por completo por un agente de IA leyendo la [documentación de KeyCAE](https://keycae.ar/llms.txt) — y funcionó a la primera. Ese es el punto: integrarse con ARCA ya no tiene por qué doler.

## Qué hace

- 📝 **Emisión** de Facturas A, B y C (con múltiples ítems, alícuotas de IVA y consumidor final)
- ✅ **CAE, PDF legal y QR** oficiales devueltos al instante
- 🔍 **Consulta de padrón**: verificá cualquier CUIT contra el registro de ARCA
- 📋 **Historial** de comprobantes con filtros, descarga de PDF y anulación (nota de crédito)
- 📱 **Alertas por Telegram**: recibí cada factura emitida en tu teléfono
- 🧪 **Sandbox y producción** detectados automáticamente por el prefijo de tu API key

## Probalo en 2 minutos (sin cuenta)

```bash
git clone https://github.com/AMKRS3/facturakey.git
cd facturakey
npm install
npm run dev
```

Abrí `http://localhost:5173`, andá a **⚙️ Configuración** y cargá las credenciales públicas del sandbox:

- **API Key:** `sk_test_public_sandbox_cuit_20999999999`
- **CUIT Emisor:** `20999999999`

Listo — emití tu primera factura de prueba. El sandbox es gratuito, ilimitado y no requiere registro (los comprobantes de prueba no tienen validez fiscal).

## Facturar de verdad

Para emitir comprobantes reales ante ARCA necesitás dos cosas (una sola vez):

1. **Tu cuenta en [keycae.ar](https://keycae.ar)** — al registrarte se genera tu API key `sk_live_...`. El plan gratuito incluye **50 facturas por mes**.
2. **Delegar la facturación electrónica en ARCA**: desde tu Clave Fiscal, autorizás al CUIT representante de KeyCAE (`20254459306`). Guía paso a paso: [keycae.ar/docs/delegations.md](https://keycae.ar/docs/delegations.md)

Después pegás tu key `sk_live_` en ⚙️ Configuración y la app pasa sola a modo producción.

> ⚠️ **Seguridad:** tu API key se guarda en el `localStorage` de tu navegador. Esta app está pensada para uso personal/local o interno. Si la hosteás pública, no uses keys `sk_live_` en ella — para eso montá un backend con el [SDK keycae-ts](https://www.npmjs.com/package/keycae-ts).

## Personalizala (acá está la gracia)

Este repo es un punto de partida pensado para que lo modifiques con tu asistente de IA (Claude, Cursor, Windsurf...). La API soporta bastante más de lo que esta UI muestra, por ejemplo:

- `iva_incluido: false` para trabajar con **precios netos** (el sistema calcula el IVA)
- `emisor_razon_social`, `emisor_ingresos_brutos`, `emisor_direccion` para **personalizar el PDF** por comprobante
- `?format=ticket` en la URL del PDF para obtener **tickets de 80mm** (impresoras térmicas)
- Notas de crédito/débito, moneda extranjera, tributos, FCE MiPyMEs

Toda la referencia está en [keycae.ar/docs/api-reference.md](https://keycae.ar/docs/api-reference.md) — y si programás con un agente, pasale [keycae.ar/llms.txt](https://keycae.ar/llms.txt) como contexto y va a saber qué hacer.

## Stack

React 19 · Vite · Tailwind CSS · TypeScript. Sin backend propio: el navegador habla directo con la API de KeyCAE. ~1.700 líneas, pensadas para leerse.

## Licencia

MIT — hacé lo que quieras, incluso venderlo. Ver [LICENSE](LICENSE).

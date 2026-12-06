# AURA Skincare ✿

Tienda educativa de productos para el cuidado de la piel, con diseño rosa y morado. **No procesa pagos reales.**

## Funciones
- Catálogo con búsqueda, filtros y 10 productos de muestra.
- Registro e inicio de sesión con contraseñas cifradas mediante hash.
- Carrito y reserva temporal de **5 minutos**; evita apartar más stock del disponible.
- Cancelación y vencimiento con devolución de existencias.
- Confirmación de compra simulada, historial y QR de verificación pública.
- Administración: crear, consultar, editar y desactivar productos.
- API GET `/api/productos` y diagnóstico GET `/api/estado`.
- Tema claro/oscuro y diseño adaptable a celulares.

## 1. Instalación (Windows / PowerShell)
Abre VS Code **en esta carpeta** (la que contiene `app.py`).

```powershell
py -m venv .venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -c "import secrets; print(secrets.token_hex(32))"
```

Edita `.env` y sustituye `MONGO_URI` por la cadena real de MongoDB Atlas, `SECRET_KEY` por la clave generada y `MONGO_DB` por `aura_skincare`. **Nunca subas `.env` a GitHub**. En Atlas, crea usuario de base de datos y configura Network Access.

```powershell
python seed_demo.py
python crear_admin.py
python app.py
```

Visita http://127.0.0.1:5000 y comprueba http://127.0.0.1:5000/api/estado.

## 2. GitHub
Crea un repositorio **vacío** llamado `AURA-Skincare` en tu cuenta. Verifica primero que `.env` no aparece en `git status`.

```powershell
git init
git branch -M main
git add .
git status
git commit -m "Proyecto inicial AURA Skincare"
git remote add origin https://github.com/TU_USUARIO/AURA-Skincare.git
git push -u origin main
```

Si ya existe `origin`, usa `git remote set-url origin URL`. Para cambios posteriores:

```powershell
git add .
git commit -m "Actualizaciones del proyecto"
git push origin main
```

## 3. Render
- New → Web Service → conecta tu repositorio.
- Build Command: `pip install -r requirements.txt`
- Start Command: `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --timeout 90`
- Variables: `MONGO_URI`, `MONGO_DB=aura_skincare`, `SECRET_KEY`, `PUBLIC_BASE_URL=https://TU-SERVICIO.onrender.com`, `SESSION_COOKIE_SECURE=1`, `FLASK_DEBUG=0`.
- Autoriza la conexión a MongoDB Atlas desde Render y verifica `/api/estado`.
- Ejecuta `seed_demo.py` y `crear_admin.py` **desde tu computadora conectada al mismo Atlas**, antes o después de publicar. No los pongas en el comando de inicio de Render.

## 4. Pruebas sugeridas
1. Catálogo y filtros. 2. Registro/login. 3. CRUD de administrador. 4. Agregar al carrito. 5. Reservar cinco minutos. 6. Intentar reservar el último producto desde otra cuenta. 7. Cancelar y comprobar stock. 8. Vencer y comprobar stock. 9. Confirmar y revisar pedido en Atlas. 10. Escanear QR desde celular y comprobar `/api/productos`.

## Notas de implementación
- La expiración se procesa al entrar en catálogo, carrito o iniciar una nueva reserva; no hay tarea periódica en segundo plano. El stock se libera cuando se procesa una solicitud posterior.
- La aplicación es una **base funcional educativa**; para tráfico concurrente elevado conviene usar transacciones MongoDB para coordinar de forma estricta reserva, stock y pedidos, además de controles avanzados (rate limiting, monitoreo y recuperación ante fallos).
- Cambiar `SECRET_KEY` cierra las sesiones existentes. No compartas claves ni contraseñas.
- Los emojis son ilustraciones temporales de producto; pueden reemplazarse por fotografías propias con licencia.


## Fotografías de productos (Velvet Skin)

El administrador puede cargar imágenes JPG, PNG o WEBP (hasta 4 MB) desde **Agregar** o **Editar**. Las fotografías se redimensionan y se guardan en **MongoDB Atlas GridFS**, dentro de la misma base configurada por `MONGO_DB`. Esto permite que las imágenes permanezcan disponibles al desplegar en Render, sin depender del disco temporal del servidor.

1. Instalar dependencias: `python -m pip install -r requirements.txt`.
2. Iniciar la aplicación: `python app.py`.
3. Iniciar sesión como administrador y abrir **Agregar** o **Inventario → Editar**.
4. Elegir la fotografía y guardar. Los productos anteriores siguen existiendo y pueden recibir imágenes mediante **Editar**.

No subir el archivo `.env` a GitHub; configurar `MONGO_URI`, `MONGO_DB` y `SECRET_KEY` como variables de entorno en Render. No es necesario renombrar la base `aura_skincare` para mostrar la marca Velvet Skin.


## SmartPass 360 (tercer parcial): pase digital, validación QR, tablero y PWA

**Propósito:** conservar la compra/reserva original de Velvet Skin (reserva de 5 minutos → confirmar → QR) y agregar una capa final de pase digital, validación y estadísticas. **Integrantes:** _(agregar nombres del equipo)_.

### Estados del pase
`ACTIVO` → `UTILIZADO` / `VENCIDO` / `CANCELADO`. Un pase tiene un solo estado a la vez; solo un pase `ACTIVO` y vigente puede pasar a `UTILIZADO`, mediante una única operación atómica en MongoDB (si dos personas escanean casi al mismo tiempo, solo la primera lo logra).

### Campos nuevos en `pedidos` (se amplía el documento existente, no hay colección nueva de compras)
`folio_publico` (VS-XXXXXX), `estado_pase`, `creado_en`, `vence_en`, `utilizado_en`, `validado_por`. Las validaciones quedan en la colección `validaciones` (folio, resultado, operador, hora). Los pedidos hechos antes de este cambio reciben sus campos la primera vez que se consultan.

### Rutas nuevas
| Ruta | Quién | Para qué |
|---|---|---|
| `GET /verificar-pedido/<token>` | público | Pase digital (folio, datos, estado en vivo, QR, compartir). Es el enlace que trae el QR. |
| `GET /consultar-pase?folio=VS-XXXXXX` | público | Consulta del estado por folio (no muestra datos ni QR). |
| `GET /validar` | admin | Escáner con cámara + respaldo manual por folio. |
| `POST /api/validar` | admin | Valida: `ACEPTADO` / `PASE NO ENCONTRADO` / `UTILIZADO` / `VENCIDO` / `CANCELADO`. |
| `GET /tablero`, `GET /api/estadisticas` | admin | Tablero con datos reales de MongoDB (se actualiza solo cada 5 s). |
| `POST /api/pases/<folio>/cancelar` | admin | Cancela un pase `ACTIVO` (botón en el tablero). |
| `/manifest.webmanifest`, `/sw.js`, `/offline` | público | PWA instalable y página sin conexión. |

El QR solo transporta el enlace con el token; **quien decide** si el pase es válido es la API, consultando MongoDB.

### Vigencia del pase
Por defecto 7 días desde la compra (`PASE_VIGENCIA_HORAS=168`, opcional en `.env`/Render). Para demostrar un pase `VENCIDO`, pon temporalmente `PASE_VIGENCIA_HORAS=0.01` (≈36 s) o edita `vence_en` en Atlas.

### Innovación
- **Actualización visual:** el tablero refleja nuevas validaciones sin recargar la página (consulta `/api/estadisticas` cada 5 s). *Problema:* el operador ve el resultado de cada escaneo al instante. *Usuario:* administrador/operador. *Prueba:* validar un pase en `/validar` y ver cómo cambian las tarjetas en `/tablero`; caso de error: sin internet muestra «Conéctate para continuar».
- **Compartir pase:** botón que usa el menú nativo del celular (o copia el enlace).

### Cómo probar (T01–T12)
1. Iniciar sesión, reservar (5 min), confirmar → se crea el pase con folio (aparece en «Mis compras»). 2. Iniciar sesión como administrador → **Validar** → escanear el QR (aceptado, verde) y volver a escanear (rechazado, rojo, conserva la hora original). 3. Folio inexistente → `PASE NO ENCONTRADO`. 4. Cancelar un pase desde **Tablero** y validarlo → `CANCELADO`. 5. Pase vencido (ver vigencia). 6. Negar el permiso de cámara → escribir el folio. 7. Apagar internet → pantalla «Sin conexión». 8. En el celular (HTTPS de Render): menú del navegador → «Instalar aplicación» / «Agregar a pantalla de inicio».

La cámara y la instalación PWA requieren HTTPS (Render lo incluye). El escáner carga la librería jsQR desde cdnjs.

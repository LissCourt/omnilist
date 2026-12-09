# OmniList v0.0.5

Catálogo universal sincronizado en tiempo real con Firebase Authentication y Cloud Firestore.

## Estructura del Proyecto

- `index.html` — Estructura principal de la aplicación y contenedor de modales.
- `css/styles.css` — Estilos base, scrollbar y animaciones.
- `js/config.js` — Configuración de Firebase, versión `0.0.5`, espacio persistente protegido y metadatos de categorías.
- `js/state.js` — Estado global de sesión, filtros y alertas flotantes.
- `js/auth.js` — Autenticación multiusuario (Google, correo/contraseña y alias/llave de administradora).
- `js/db.js` — Operaciones CRUD en Firestore y respaldo local JSON de historias.
- `js/adminBackup.js` — Respaldo y restauración integral de la base de datos (exclusivo para panel de administración).
- `js/sessions.js` — Registro de sesiones activas por IP pública, detección de dispositivo y cierre remoto.
- `js/render.js` — Renderizado de estadísticas, filtros y tarjetas.
- `js/modals/` — Módulos independientes para cada ventana modal (`itemModal.js`, `detailModal.js`, `identityModal.js`, `dbBackupModal.js`, `sessionsModal.js`).
- `js/main.js` — Punto de entrada ES6 que monta los modales y conecta los eventos.

## Reglas recomendadas en Firestore

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /artifacts/{appId}/users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

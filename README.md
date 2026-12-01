📚 OmniList — Universal Entertainment Tracker

OmniList es una aplicación web progresiva y minimalista diseñada para centralizar, organizar y realizar el seguimiento de todo tu entretenimiento en un solo lugar, sin importar su formato.

🔗 Demo en vivo: https://lisscourt.github.io/omnilist/

✨ Características Principales

Catálogo Multiformato: Organiza obras de lectura (Manga, Manhwa, Manhua, Novelas Ligeras, Libros) y contenido audiovisual (Anime, Series, Películas).

Seguimiento Inteligente:

Estados adaptados automáticamente según el formato (Leyendo / Viendo, Pendiente, Completado, En Pausa, Abandonado).

Control de progreso rápido con incremento +1 en capítulos, páginas, episodios o minutos.

Puntuación personal (1–10), sinopsis y notas de marcador.

Agrupación por Sagas y Colecciones: Relaciona volúmenes o libros pertenecientes a una misma Bilogía, Trilogía, Tetralogía, Pentalogía o Saga con conteo de volúmenes y navegación directa entre entregas.

Clasificación y Búsqueda Avanzada: Filtrado dinámico por categorías, estados y géneros, además de búsqueda instantánea por título, autor/estudio, saga o notas.

Portadas Personalizadas: Soporte tanto para URLs externas como para carga de imágenes locales (con compresión y optimización automática).

Sincronización en la Nube y Multiusuario:

Autenticación mediante Google o Correo/Contraseña (con soporte de alias y llave de acceso rápido).

Base de datos aislada y privada por usuario mediante Firebase Firestore.

Portabilidad de Datos (JSON): Exportación e importación local de las historias guardadas en formato .json para respaldos personales.

🛠️ Tecnologías Utilizadas

Frontend: HTML5, Vanilla JavaScript (ES Modules), Tailwind CSS (CDN), Lucide Icons.

Backend as a Service (BaaS): Firebase Authentication & Cloud Firestore.

Alojamiento: GitHub Pages.

🚀 Estructura del Proyecto

El proyecto está construido bajo una arquitectura Single-File (index.html) para facilitar su despliegue inmediato sin necesidad de herramientas de compilación (bundlers):

omnilist/
├── index.html      # Estructura, estilos, lógica de interfaz y conexión con Firebase
└── README.md       # Documentación del repositorio


⚙️ Configuración y Despliegue

Si deseas clonar o adaptar este proyecto con tu propia instancia de Firebase:

Crea un proyecto en Firebase Console.

Habilita Authentication: Activa los proveedores de Google y Correo electrónico/contraseña, y agrega tu dominio (ej. tu-usuario.github.io) en Dominios autorizados.

Configura Cloud Firestore: Crea la base de datos en modo producción y establece las reglas de seguridad para aislar los datos por usuario:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /artifacts/{appId}/users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}


Actualiza las credenciales: Reemplaza el objeto defaultFirebaseConfig dentro de index.html con las credenciales de tu aplicación web de Firebase.

Publica: Sube los archivos a un repositorio de GitHub y activa Settings > Pages apuntando a la rama main.

📄 Licencia

Proyecto desarrollado y administrado por LissCourt. Uso personal y educativo.

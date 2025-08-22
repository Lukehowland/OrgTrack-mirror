// Variable global para controlar si el modal está abierto
let modalAbierto = false;

// ================== SIDEBAR INTERACTIVO ==================
const toggleDropdown = (dropdown, menu, isOpen) => {
  dropdown.classList.toggle("open", isOpen);
  menu.style.height = isOpen ? `${menu.scrollHeight}px` : 0;
};

const closeAllDropdowns = () => {
  document.querySelectorAll(".dropdown-container.open").forEach((openDropdown) => {
    toggleDropdown(openDropdown, openDropdown.querySelector(".dropdown-menu"), false);
  });
};

document.querySelectorAll(".dropdown-toggle").forEach((dropdownToggle) => {
  dropdownToggle.addEventListener("click", (e) => {
    e.preventDefault();
    const dropdown = dropdownToggle.closest(".dropdown-container");
    const menu = dropdown.querySelector(".dropdown-menu");
    const isOpen = dropdown.classList.contains("open");
    closeAllDropdowns();
    toggleDropdown(dropdown, menu, !isOpen);
  });
});

document.querySelectorAll(".sidebar-toggler, .sidebar-menu-button").forEach((button) => {
  button.addEventListener("click", () => {
    closeAllDropdowns();
    document.querySelector(".sidebar").classList.toggle("collapsed");
    updateLayout();
  });
});

if (window.innerWidth <= 1024) {
  document.querySelector(".sidebar").classList.add("collapsed");
}

// ================== CARGA DINÁMICA DE VISTAS ==================
const mainContent = document.getElementById("view-wrapper");
let currentScriptTag = null;
const sidebar = document.getElementById("sidebar");

// Aplicar márgenes automáticamente según el estado del sidebar
const updateLayout = () => {
  const collapsed = sidebar.classList.contains('collapsed');

  // 1. Main general
  if (mainContent) {
    mainContent.classList.remove('ml-[270px]', 'ml-[85px]');
    mainContent.classList.add(collapsed ? 'ml-[85px]' : 'ml-[270px]');
    mainContent.classList.add('transition-all', 'duration-300');
  }

  // 2. Encabezado ajustable si existe
  const ajustable = document.getElementById("ajustable-wrapper");
  if (ajustable) {
    ajustable.classList.remove(
        'left-[270px]', 'left-[85px]',
        'w-[calc(100%-270px)]', 'w-[calc(100%-85px)]'
    );
    if (collapsed) {
      ajustable.classList.add('left-[85px]', 'w-[calc(100%-85px)]');
    } else {
      ajustable.classList.add('left-[270px]', 'w-[calc(100%-270px)]');
    }
    ajustable.classList.add('transition-all', 'duration-300');
  }
};

if (sidebar) {
  const observer = new MutationObserver(updateLayout);
  observer.observe(sidebar, { attributes: true, attributeFilter: ['class'] });
}

let vistaActual = null;

// ================== CARGAR VISTA CON ANIMACIÓN CORRECTA ==================
function cargarVista(vistaConParametros) {
  // 🚨 FIX: Verificar modal ANTES de hacer cualquier cosa
  if (modalAbierto) {
    console.log('🚫 Modal abierto, no cargar vista');
    return;
  }

  const [nombreVista, queryParams] = vistaConParametros.split("?");

  if (vistaActual === nombreVista) return;

  const rutaHtml = `templates/admin/${nombreVista}.html`;
  const rutaJs = `js/admin/${nombreVista}.js`;

  fetch(rutaHtml)
      .then(res => {
        // 🚨 FIX: Verificar nuevamente antes de procesar
        if (modalAbierto) {
          console.log('🚫 Modal detectado durante fetch, cancelando');
          return Promise.reject(new Error("Modal abierto"));
        }

        if (!res.ok) throw new Error("No se pudo cargar la vista.");
        return res.text();
      })
      .then(html => {
        // 🚨 FIX: Verificar una vez más antes de modificar DOM
        if (modalAbierto) {
          console.log('🚫 Modal detectado antes de modificar DOM, cancelando');
          return;
        }

        // AHORA SÍ limpiar y cargar
        if (currentScriptTag) {
          currentScriptTag.remove();
          currentScriptTag = null;
        }

        mainContent.innerHTML = html;
        requestAnimationFrame(updateLayout);

        // SOLO para crear_envio_cliente: inline style de padding-top
        const main = document.getElementById('main-content');
        if (nombreVista === 'crear_envio_cliente') {
          main.style.setProperty('padding-top', '40px', 'important');
        } else {
          main.style.removeProperty('padding-top');
        }

        // Función para cargar api-config.js antes del script de la vista
        const loadApiConfig = () => {
          return new Promise((resolve) => {
            if (window.buildUrl && window.API_CONFIG) {
              resolve(); // Ya está cargado
              return;
            }

            const apiScript = document.createElement("script");
            apiScript.src = "js/config/api-config.js";
            apiScript.onload = () => {
              console.log('✅ api-config.js cargado');
              resolve();
            };
            apiScript.onerror = () => {
              console.warn('⚠️ Error cargando api-config.js');
              resolve(); // Continuar incluso si falla
            };
            document.head.appendChild(apiScript);
          });
        };

        // Cargar api-config.js primero, luego el script de la vista
        loadApiConfig().then(() => {
          // Asegurarse de que el DOM esté completamente cargado antes de ejecutar el script
          setTimeout(() => {
            // 🚨 FIX: Verificar modal una vez más antes de cargar script
            if (modalAbierto) {
              console.log('🚫 Modal detectado antes de cargar script, cancelando');
              return;
            }

            const script = document.createElement("script");
            script.src = `${rutaJs}?v=${Date.now()}`;
            script.onload = () => {
              const urlBase = window.location.origin + window.location.pathname;
              const full = queryParams ? `?${queryParams}` : "";
              history.replaceState({}, "", urlBase + full);
              console.log(`✅ ${rutaJs} cargado`);
            };
            script.onerror = () => {
              console.warn(`⚠️ No se pudo cargar el JS: ${rutaJs}`);
            };

            document.body.appendChild(script);
            currentScriptTag = script;
          }, 100);
        });

        vistaActual = nombreVista;
      })
      .catch(err => {
        // 🚨 FIX: NO mostrar error si es por modal abierto
        if (!modalAbierto) {
          console.error("❌ Error al cargar vista:", err);
          mainContent.innerHTML = `<p class="text-red-500 text-center mt-4">${err.message}</p>`;
        } else {
          console.log('🚫 Error de carga ignorado porque modal está abierto');
        }
      });
}

// ================== CARGA INICIAL Y SIDEBAR ==================
document.addEventListener("DOMContentLoaded", () => {
  cargarVista("envios");

  document.querySelectorAll(".nav-link .nav-label").forEach(label => {
    label.closest(".nav-link").addEventListener("click", (e) => {
      e.preventDefault();
      const texto = label.textContent.trim().toLowerCase();
      const vista = texto
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/\s+/g, "_");
      cargarVista(vista);
    });
  });
});

// ================== CERRAR SESIÓN ==================
document.addEventListener("DOMContentLoaded", () => {
  const cerrarSesionBtn = document.getElementById("cerrarSesion");

  if (cerrarSesionBtn) {
    cerrarSesionBtn.addEventListener("click", (e) => {
      e.preventDefault();

      // 🚨 FIX: Activar bandera INMEDIATAMENTE
      modalAbierto = true;
      console.log('🔒 Modal activado - modalAbierto = true');

      // Crear modal de confirmación
      const modalOverlay = document.createElement('div');
      modalOverlay.className = 'fixed inset-0 bg-black bg-opacity-70 z-[9999] flex items-center justify-center transition-opacity duration-300';
      modalOverlay.style.opacity = '0';

      const modalContent = document.createElement('div');
      modalContent.className = 'bg-white rounded-lg p-6 shadow-xl max-w-md w-full transform transition-transform duration-300 scale-95';
      modalContent.innerHTML = `
        <h3 class="text-xl font-bold text-gray-800 mb-4">Cerrar sesión</h3>
        <p class="text-gray-600 mb-6">¿Estás seguro que quieres cerrar sesión?</p>
        <div class="flex justify-end space-x-3">
          <button id="cancelarLogout" class="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 transition-colors">
            Cancelar
          </button>
          <button id="confirmarLogout" class="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors">
            Cerrar sesión
          </button>
        </div>
      `;

      modalOverlay.appendChild(modalContent);
      document.body.appendChild(modalOverlay);

      // Animar entrada
      setTimeout(() => {
        modalOverlay.style.opacity = '1';
        modalContent.classList.remove('scale-95');
        modalContent.classList.add('scale-100');
      }, 10);

      // Manejar botón cancelar
      document.getElementById('cancelarLogout').addEventListener('click', () => {
        console.log('🔓 Cancelando logout - cerrando modal');

        // Animar salida
        modalOverlay.style.opacity = '0';
        modalContent.classList.remove('scale-100');
        modalContent.classList.add('scale-95');

        setTimeout(() => {
          document.body.removeChild(modalOverlay);
          // 🚨 FIX: Desactivar bandera al cerrar el modal
          modalAbierto = false;
          console.log('🔓 Modal cerrado - modalAbierto = false');
        }, 300);
      });

      // Manejar botón confirmar
      document.getElementById('confirmarLogout').addEventListener('click', () => {
        console.log('✅ Confirmando logout - limpiando sesión');

        // Limpiar todos los datos de sesión
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        localStorage.removeItem("rol");

        // Redirigir al login
        window.location.href = "login.html";
      });

      // Cerrar modal al hacer clic fuera (opcional)
      modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) {
          document.getElementById('cancelarLogout').click();
        }
      });
    });
  }
});
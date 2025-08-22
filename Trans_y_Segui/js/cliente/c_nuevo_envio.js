(function () {
  'use strict';

  // =====================================
  // 🔧 CONFIGURACIÓN Y VARIABLES GLOBALES
  // =====================================

  // Variables globales para cache de datos
  let productosData = [];
  let categoriasData = [];
  let empaquesData = {};

  // Variables para direcciones guardadas
  let idUbicacion = null;
  let listaDirecciones = [];

  // =====================================
  // 🗺️ VARIABLES GLOBALES DEL MAPA (SOLUCIÓN AL PROBLEMA DE SCOPE)
  // =====================================

  // Variables del mapa movidas a scope global para acceso desde cualquier función
  let mapInstance = null;
  let origenMarker = null;
  let destinoMarker = null;
  let rutaLayer = null;
  let seleccionando = "origen";
  let ultimoClick = 0;
  const apiKey = "5b3ce3597851110001cf6248dbff311ed4d34185911c2eb9e6c50080";

  // =====================================
  // 🔧 UTILIDADES Y HELPERS
  // =====================================

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  // =====================================
  // 📋 ESTADO GLOBAL DEL WIZARD CLIENTE (SIMPLIFICADO)
  // =====================================

  const wizardState = {
    currentStep: 1,
    totalSteps: 3,
    data: {
      currentStep: 1,
      idUbicacion: null,
      origen: null,
      destino: null,
      particiones: []
    },

    init() {
      console.log('🚀 Iniciando wizard simplificado...');

      // Verificar si viene de nueva dirección
      this.checkForNewDirection();
    },

    checkForNewDirection() {
      const nueva = localStorage.getItem('nuevaUbicacion');
      if (nueva) {
        try {
          const obj = JSON.parse(nueva);

          console.log('📍 Procesando nueva ubicación:', obj);

          // Validar que tenemos los datos necesarios
          if (!obj.id || !obj.nombreOrigen || !obj.nombreDestino) {
            console.error('❌ Datos incompletos en nuevaUbicacion:', obj);
            localStorage.removeItem('nuevaUbicacion');
            return;
          }

          // Si no tenemos coordenadas, intentar obtenerlas o usar valores por defecto
          let coordenadasOrigen = obj.coordenadasOrigen;
          let coordenadasDestino = obj.coordenadasDestino;

          // Si faltan coordenadas, usar coordenadas por defecto de Santa Cruz
          if (!coordenadasOrigen || !Array.isArray(coordenadasOrigen) || coordenadasOrigen.length !== 2) {
            console.warn('⚠️ Coordenadas de origen faltantes, usando coordenadas por defecto');
            coordenadasOrigen = [-17.7833, -63.1821]; // Santa Cruz centro
          }

          if (!coordenadasDestino || !Array.isArray(coordenadasDestino) || coordenadasDestino.length !== 2) {
            console.warn('⚠️ Coordenadas de destino faltantes, usando coordenadas por defecto');
            coordenadasDestino = [-17.7500, -63.1500]; // Otra zona de Santa Cruz
          }

          // Actualizar estado global
          this.data.idUbicacion = obj.id;
          this.data.origen = {
            name: obj.nombreOrigen,
            coords: coordenadasOrigen
          };
          this.data.destino = {
            name: obj.nombreDestino,
            coords: coordenadasDestino
          };

          // Actualizar variable global
          idUbicacion = obj.id;

          console.log('✅ Estado actualizado:', {
            idUbicacion,
            origen: this.data.origen,
            destino: this.data.destino
          });

          // Actualizar UI del selector único de rutas
          setTimeout(() => {
            const rutaSelector = $('#ruta-seleccionada');
            const rutaDescripcion = $('#ruta-descripcion');

            if (rutaSelector && rutaDescripcion) {
              rutaSelector.textContent = 'Nueva ruta creada';
              rutaDescripcion.textContent = `${obj.nombreOrigen} → ${obj.nombreDestino}`;
              rutaDescripcion.classList.remove('hidden');
              console.log('✅ UI del selector actualizado');
            }
          }, 100);

          // Actualizar mapa cuando esté disponible
          setTimeout(() => {
            if (mapInstance) {
              console.log('🗺️ Actualizando mapa con nueva ubicación...');
              updateMapWithDirectionsAndRoute(
                  coordenadasOrigen,
                  coordenadasDestino,
                  obj.nombreOrigen,
                  obj.nombreDestino,
                  true // isFromSavedRoute = true
              );
            } else {
              console.log('⏳ Mapa no disponible aún, se actualizará cuando se inicialice');
            }
          }, 500);

          console.log('✅ Nueva dirección procesada exitosamente');

        } catch(e) {
          console.error('❌ Error procesando nuevaUbicacion:', e);
        }

        // Limpiar para evitar conflictos futuros
        localStorage.removeItem('nuevaUbicacion');
      }
    }
  };

  // =====================================
  // 🔔 SISTEMA DE NOTIFICACIONES MEJORADO
  // =====================================

  const notificaciones = {
    contenedor: null,
    activas: new Map(),
    contador: 0,
    zIndexBase: 10000, // Z-index base más alto

    inicializar() {
      if (this.contenedor) return this.contenedor;

      this.contenedor = document.createElement('div');
      this.contenedor.id = 'sistema-notificaciones';
      this.contenedor.className = 'fixed top-4 right-4 z-[10000] flex flex-col gap-2 pointer-events-none max-w-sm';
      this.contenedor.style.zIndex = this.zIndexBase;
      document.body.appendChild(this.contenedor);

      return this.contenedor;
    },

    mostrar(mensaje, tipo = 'info', duracion = 4000) {
      this.inicializar();
      const id = `notif-${++this.contador}`;
      const zIndex = this.zIndexBase + this.contador; // Z-index incremental

      const notif = document.createElement('div');
      notif.id = id;
      notif.className = `notification-enter flex items-center gap-3 ${this.getColorClass(tipo)} text-white p-4 rounded-lg shadow-lg pointer-events-auto min-w-[300px]`;
      notif.style.zIndex = zIndex; // Z-index específico para cada notificación
      notif.style.position = 'relative'; // Asegurar posicionamiento

      notif.innerHTML = `
        <span class="material-symbols-rounded flex-shrink-0">${this.getIcono(tipo)}</span>
        <span class="flex-1 text-sm font-medium">${mensaje}</span>
        <button class="hover:opacity-80 transition-opacity flex-shrink-0" onclick="notificaciones.remover('${id}')">
          <span class="material-symbols-rounded text-sm">close</span>
        </button>
      `;

      // **CLAVE: Insertar al principio para que aparezca encima**
      if (this.contenedor.firstChild) {
        this.contenedor.insertBefore(notif, this.contenedor.firstChild);
      } else {
        this.contenedor.appendChild(notif);
      }

      this.activas.set(id, notif);

      // Animar entrada
      setTimeout(() => {
        notif.style.transform = 'translateX(0)';
        notif.style.opacity = '1';
      }, 10);

      if (duracion > 0) {
        setTimeout(() => this.remover(id), duracion);
      }

      console.log(`📢 Notificación creada: ${id} (z-index: ${zIndex})`);
      return id;
    },

    remover(id) {
      const notif = this.activas.get(id);
      if (!notif) return;

      notif.style.opacity = '0';
      notif.style.transform = 'translateX(100%)';

      setTimeout(() => {
        if (notif.parentNode) {
          notif.remove();
        }
        this.activas.delete(id);
        console.log(`🗑️ Notificación removida: ${id}`);
      }, 300);
    },

    // Método para limpiar todas las notificaciones (útil para debugging)
    limpiarTodas() {
      this.activas.forEach((notif, id) => {
        this.remover(id);
      });
    },

    getColorClass(tipo) {
      const colores = {
        'info': 'bg-blue-500',
        'exito': 'bg-green-500',
        'aviso': 'bg-yellow-500',
        'error': 'bg-red-500',
        'primario': 'bg-blue-600'
      };
      return colores[tipo] || colores.info;
    },

    getIcono(tipo) {
      const iconos = {
        'info': 'info',
        'exito': 'check_circle',
        'aviso': 'warning',
        'error': 'error',
        'primario': 'notifications'
      };
      return iconos[tipo] || iconos.info;
    }
  };

  window.notificaciones = notificaciones;

  // =====================================
  // 📋 SISTEMA DE GESTIÓN DE PASOS (SIMPLIFICADO)
  // =====================================

  const gestionPasos = {
    pasoActual: 1,
    totalPasos: 3,

    async inicializar() {
      // Inicializar estado global
      wizardState.init();

      // Inicializar managers de pasos
      if (this.pasoActual >= 2) await paso2Manager.init();
      if (this.pasoActual >= 3) await paso3Manager.init();

      // Ocultar todos los pasos excepto el actual
      $$('.section-content').forEach((seccion, index) => {
        seccion.classList.remove('active', 'fade-in', 'fade-out');
        if (index === this.pasoActual - 1) {
          seccion.classList.add('active');
        }
      });

      this.actualizarBarraProgreso(this.pasoActual);
      this.asignarEventosNavegacion();

      console.log(`🚀 Cliente Wizard inicializado en paso ${this.pasoActual}`);
    },

    avanzar() {
      if (this.pasoActual < this.totalPasos) {
        if (this.validarPasoActual()) {
          this.cambiarPaso(this.pasoActual + 1);
        }
      }
    },

    retroceder() {
      if (this.pasoActual > 1) {
        this.cambiarPaso(this.pasoActual - 1);
      }
    },

    cambiarPaso(numeroPaso) {
      if (numeroPaso < 1 || numeroPaso > this.totalPasos) return;

      // Ocultar paso actual
      const pasoActualEl = $(`#paso-${this.pasoActual}`);
      if (pasoActualEl) {
        pasoActualEl.classList.add('fade-out');
        setTimeout(() => {
          pasoActualEl.classList.remove('active', 'fade-out');
        }, 300);
      }

      // Mostrar nuevo paso
      setTimeout(() => {
        const nuevoPasoEl = $(`#paso-${numeroPaso}`);
        if (nuevoPasoEl) {
          nuevoPasoEl.classList.add('active', 'fade-in');
          setTimeout(() => {
            nuevoPasoEl.classList.remove('fade-in');
          }, 300);
        }

        // Inicializar mapa en paso 1
        if (numeroPaso === 1) ensureMapVisible();

        // Inicializar managers según necesidad
        if (numeroPaso === 2 && !paso2Manager._iniciado) paso2Manager.init();
        if (numeroPaso === 3 && !paso3Manager._iniciado) paso3Manager.init();

      }, 320);

      this.pasoActual = numeroPaso;
      wizardState.data.currentStep = numeroPaso;
      this.actualizarBarraProgreso(numeroPaso);

      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    actualizarBarraProgreso(pasoActivo) {
      for (let i = 1; i <= this.totalPasos; i++) {
        const indicador = $(`#paso-${i}-indicador`);
        const texto = indicador?.nextElementSibling;
        const subtexto = texto?.nextElementSibling;

        if (i < pasoActivo) {
          // Paso completado
          indicador.className = 'step-indicator completed w-14 h-14 rounded-full bg-green-500 text-white flex items-center justify-center shadow-lg mb-2 transition-all duration-300';
          indicador.innerHTML = '<span class="material-symbols-rounded">check</span>';
          if (texto) texto.className = 'text-sm font-medium text-green-600';
          if (subtexto) subtexto.className = 'text-xs text-gray-500 mt-1';
        } else if (i === pasoActivo) {
          // Paso actual
          indicador.className = 'step-indicator active w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg mb-2 transition-all duration-300';
          const iconos = ['location_on', 'inventory_2', 'check_circle'];
          indicador.innerHTML = `<span class="material-symbols-rounded">${iconos[i-1]}</span>`;
          if (texto) texto.className = 'text-sm font-medium text-blue-600';
          if (subtexto) subtexto.className = 'text-xs text-gray-500 mt-1';
        } else {
          // Paso pendiente
          indicador.className = 'step-indicator w-14 h-14 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center mb-2 transition-all duration-300';
          const iconos = ['location_on', 'inventory_2', 'check_circle'];
          indicador.innerHTML = `<span class="material-symbols-rounded">${iconos[i-1]}</span>`;
          if (texto) texto.className = 'text-sm font-medium text-gray-500';
          if (subtexto) subtexto.className = 'text-xs text-gray-400 mt-1';
        }
      }

      // Actualizar líneas de progreso
      for (let i = 1; i < this.totalPasos; i++) {
        const linea = $(`#linea-${i}-${i+1}`);
        if (linea) {
          if (i < pasoActivo) {
            linea.className = 'progress-line flex-1 mx-4 h-1 completed';
          } else if (i === pasoActivo) {
            linea.className = 'progress-line flex-1 mx-4 h-1 active';
          } else {
            linea.className = 'progress-line flex-1 mx-4 h-1';
          }
        }
      }
    },

    validarPasoActual() {
      switch (this.pasoActual) {
        case 1:
          // Verificar que tengamos origen y destino
          if (!wizardState.data.origen || !wizardState.data.destino) {
            this.showValidationError("Debes seleccionar una ruta guardada o marcar origen y destino en el mapa");
            return false;
          }

          this.showSuccessMessage("¡Excelente! Continuemos con los datos del envío");
          return true;

        case 2:
          return paso2Manager.validarPaso2();

        default:
          return true;
      }
    },

    showValidationError(message) {
      notificaciones.mostrar(message, "error");
    },

    showSuccessMessage(message) {
      notificaciones.mostrar(message, "exito");
    },

    asignarEventosNavegacion() {
      $('#btn-siguiente-paso-1')?.addEventListener('click', () => this.avanzar());
      $('#btn-siguiente-paso-2')?.addEventListener('click', () => this.avanzar());

      $('#btn-volver-paso-1-inferior')?.addEventListener('click', () => this.retroceder());
      $('#btn-volver-paso-2-inferior')?.addEventListener('click', () => this.retroceder());

      $('#btn-confirmar-envio')?.addEventListener('click', () => paso3Manager.crearEnvio());
    }
  };

  // =====================================
  // 🗺️ SISTEMA DE MAPAS Y DIRECCIONES
  // =====================================

  function ensureMapVisible() {
    if (!mapInstance) {
      console.log('⏳ Mapa no disponible para ensureMapVisible');
      return;
    }

    console.log('🔧 Asegurando visibilidad del mapa...');

    // Ejecutar con múltiples timeouts para asegurar que funcione
    const timeouts = [100, 400, 1000];

    timeouts.forEach((ms, index) => {
      setTimeout(() => {
        try {
          if (mapInstance) {
            mapInstance.invalidateSize();
            console.log(`✅ invalidateSize ejecutado (${ms}ms)`);

            // Solo restaurar progreso en el último timeout
            if (index === timeouts.length - 1) {
              setTimeout(() => {
                restoreMapProgressWithValidation();
              }, 200);
            }
          }
        } catch (error) {
          console.error(`❌ Error en ensureMapVisible (${ms}ms):`, error);
        }
      }, ms);
    });
  }

  // Función separada para restaurar progreso del mapa con validación
  function restoreMapProgressWithValidation() {
    if (!mapInstance) {
      console.log('❌ Mapa no disponible para restauración');
      return;
    }

    // Verificar si tenemos datos para restaurar
    const origen = wizardState.data?.origen;
    const destino = wizardState.data?.destino;

    console.log('🔍 Verificando datos para restauración:', {
      origen,
      destino,
      idUbicacion: idUbicacion || wizardState.data?.idUbicacion
    });

    // Validar que tenemos coordenadas válidas
    const isValidCoords = (coords) => {
      return coords &&
          Array.isArray(coords) &&
          coords.length === 2 &&
          typeof coords[0] === 'number' &&
          typeof coords[1] === 'number' &&
          !isNaN(coords[0]) &&
          !isNaN(coords[1]) &&
          coords[0] >= -90 && coords[0] <= 90 && // latitud válida
          coords[1] >= -180 && coords[1] <= 180; // longitud válida
    };

    if (origen && destino &&
        isValidCoords(origen.coords) &&
        isValidCoords(destino.coords)) {

      console.log('🔄 Restaurando progreso del mapa...');

      try {
        // Actualizar variable global idUbicacion si no está set
        if (!idUbicacion && wizardState.data?.idUbicacion) {
          idUbicacion = wizardState.data.idUbicacion;
          console.log('📍 ID de ubicación restaurado:', idUbicacion);
        }

        // Actualizar UI del selector si hay ubicación guardada
        if (idUbicacion) {
          const rutaSelector = $('#ruta-seleccionada');
          const rutaDescripcion = $('#ruta-descripcion');

          if (rutaSelector && rutaDescripcion) {
            rutaSelector.textContent = 'Ruta seleccionada';
            rutaDescripcion.textContent = `${origen.name} → ${destino.name}`;
            rutaDescripcion.classList.remove('hidden');
            console.log('✅ UI del selector restaurado');
          }
        }

        // Restaurar mapa con marcadores y ruta
        updateMapWithDirectionsAndRoute(
            origen.coords,
            destino.coords,
            origen.name,
            destino.name,
            Boolean(idUbicacion) // true si es ruta guardada
        );

        console.log('✅ Progreso del mapa restaurado exitosamente');

      } catch (error) {
        console.error('❌ Error restaurando progreso del mapa:', error);

        // Fallback: solo centrar el mapa en Santa Cruz
        try {
          mapInstance.setView([-17.7833, -63.1821], 12);
          console.log('🔄 Fallback: mapa centrado en Santa Cruz');
        } catch (fallbackError) {
          console.error('❌ Error en fallback del mapa:', fallbackError);
        }
      }
    } else {
      console.log('ℹ️ No hay datos válidos para restaurar, mapa en estado inicial');

      // Asegurar que el mapa esté en vista por defecto
      try {
        mapInstance.setView([-17.7833, -63.1821], 12);
        // Resetear estado del mapa a inicial
        resetMapState();
      } catch (error) {
        console.error('❌ Error estableciendo vista por defecto:', error);
      }
    }
  }

  // =====================================
  // 🔧 FUNCIONES DE GESTIÓN DEL ESTADO DEL MAPA
  // =====================================

  function resetMapState() {
    // Limpiar marcadores y rutas existentes
    if (mapInstance) {
      if (origenMarker) {
        mapInstance.removeLayer(origenMarker);
        origenMarker = null;
      }
      if (destinoMarker) {
        mapInstance.removeLayer(destinoMarker);
        destinoMarker = null;
      }
      if (rutaLayer) {
        mapInstance.removeLayer(rutaLayer);
        rutaLayer = null;
      }
    }

    // Resetear estado de selección
    seleccionando = "origen";
    ultimoClick = 0;

    console.log('🔄 Estado del mapa reseteado');
  }

  // Función silenciosa para resetear el mapa (sin notificación) - SCOPE GLOBAL
  function resetMapaSilencioso() {
    // Limpiar layers del mapa
    [origenMarker, destinoMarker, rutaLayer].forEach(layer => {
      if (layer && mapInstance && mapInstance.hasLayer(layer)) mapInstance.removeLayer(layer);
    });

    // Resetear variables globales
    origenMarker = destinoMarker = rutaLayer = null;
    seleccionando = "origen";

    // Limpiar campos
    ['nombreOrigen', 'nombreDestino', 'coordenadasOrigen', 'coordenadasDestino'].forEach(id => {
      const el = $(id);
      if (el) el.value = "";
    });

    // Limpiar datos guardados
    wizardState.data.origen = null;
    wizardState.data.destino = null;
    wizardState.data.ruta = null;
    wizardState.data.idUbicacion = null;
    idUbicacion = null;

    // Resetear selector de rutas
    const rutaSelector = $('#ruta-seleccionada');
    const rutaDescripcion = $('#ruta-descripcion');
    if (rutaSelector) rutaSelector.textContent = 'Seleccionar ruta guardada';
    if (rutaDescripcion) rutaDescripcion.classList.add('hidden');

    console.log('🔄 Mapa reseteado silenciosamente');
  }

  function setMapStateFromSavedRoute(origenCoords, destinoCoords, origenNombre, destinoNombre) {
    console.log('📍 Estableciendo estado del mapa desde ruta guardada');

    // Limpiar estado anterior
    resetMapState();

    // Crear nuevos marcadores
    origenMarker = createStaticMarker(origenCoords, true).addTo(mapInstance);
    destinoMarker = createStaticMarker(destinoCoords, false).addTo(mapInstance);

    // Actualizar campos de texto
    updateMapFields(origenNombre, destinoNombre, origenCoords, destinoCoords);

    // Establecer estado como completo
    seleccionando = "completo";

    console.log('✅ Estado del mapa establecido como completo desde ruta guardada');
  }

  function updateMapFields(origenNombre, destinoNombre, origenCoords, destinoCoords) {
    const nombreOrigenEl = $('#nombreOrigen');
    const nombreDestinoEl = $('#nombreDestino');
    const coordenadasOrigenEl = $('#coordenadasOrigen');
    const coordenadasDestinoEl = $('#coordenadasDestino');

    if (nombreOrigenEl) nombreOrigenEl.value = origenNombre;
    if (nombreDestinoEl) nombreDestinoEl.value = destinoNombre;
    if (coordenadasOrigenEl) coordenadasOrigenEl.value = `${origenCoords[0]}, ${origenCoords[1]}`;
    if (coordenadasDestinoEl) coordenadasDestinoEl.value = `${destinoCoords[0]}, ${destinoCoords[1]}`;
  }

  function createStaticMarker(latlng, isOrigin = true) {
    const color = isOrigin ? '#10b981' : '#ef4444';
    const label = isOrigin ? '🌟 Origen' : '🚩 Destino';

    return L.marker(latlng, {
      icon: L.divIcon({
        html: `
          <div style="position: relative;">
            <div class="pulse-marker${isOrigin ? '' : '-red'}" style="
              width: 20px;
              height: 20px;
              background: ${color};
              border-radius: 50%;
              border: 3px solid white;
              box-shadow: 0 2px 10px rgba(0,0,0,0.3);
            "></div>
          </div>
        `,
        className: 'static-marker',
        iconSize: [26, 26],
        iconAnchor: [13, 13],
        popupAnchor: [0, -20]
      })
    }).bindPopup(`
      <div style="text-align: center; padding: 8px;">
        <b style="color: ${color};">${label}</b><br>
        <small style="color: #6b7280;">${isOrigin ? 'Punto de partida' : 'Punto de llegada'}</small>
      </div>
    `);
  }

  function updateMapWithDirectionsAndRoute(origenCoords, destinoCoords, origenNombre, destinoNombre, isFromSavedRoute = false) {
    if (!mapInstance) {
      console.log('❌ Mapa no disponible para updateMapWithDirectionsAndRoute');
      return;
    }

    // Validar coordenadas
    const isValidCoords = (coords) => {
      return coords &&
          Array.isArray(coords) &&
          coords.length === 2 &&
          typeof coords[0] === 'number' &&
          typeof coords[1] === 'number' &&
          !isNaN(coords[0]) &&
          !isNaN(coords[1]) &&
          coords[0] >= -90 && coords[0] <= 90 &&
          coords[1] >= -180 && coords[1] <= 180;
    };

    if (!isValidCoords(origenCoords) || !isValidCoords(destinoCoords)) {
      console.error('❌ Coordenadas inválidas:', {
        origen: origenCoords,
        destino: destinoCoords
      });
      notificaciones.mostrar('Error: coordenadas inválidas', 'error');
      return;
    }

    console.log('🗺️ Actualizando mapa con coordenadas válidas:', {
      origen: origenCoords,
      destino: destinoCoords,
      esRutaGuardada: isFromSavedRoute
    });

    try {
      // **CLAVE: Establecer correctamente el estado del mapa desde ruta guardada**
      if (isFromSavedRoute) {
        setMapStateFromSavedRoute(origenCoords, destinoCoords, origenNombre, destinoNombre);
      } else {
        // Limpiar marcadores y rutas anteriores solo si no es desde ruta guardada
        if (origenMarker) mapInstance.removeLayer(origenMarker);
        if (destinoMarker) mapInstance.removeLayer(destinoMarker);
        if (rutaLayer) mapInstance.removeLayer(rutaLayer);

        // Crear nuevos marcadores
        origenMarker = createStaticMarker(origenCoords, true).addTo(mapInstance);
        destinoMarker = createStaticMarker(destinoCoords, false).addTo(mapInstance);

        // Actualizar campos de texto
        updateMapFields(origenNombre, destinoNombre, origenCoords, destinoCoords);
      }

      // Ajustar vista del mapa con animación suave y más rápida
      const bounds = L.latLngBounds([origenCoords, destinoCoords]);
      mapInstance.flyToBounds(bounds, {
        padding: [50, 50],
        duration: 0.8, // Más rápido
        easeLinearity: 0.25
      });

      // Trazar ruta con animación
      trazarRutaAnimada(origenCoords, destinoCoords, isFromSavedRoute);

      console.log('✅ Mapa actualizado exitosamente');

    } catch (error) {
      console.error('❌ Error actualizando mapa:', error);
      notificaciones.mostrar('Error al actualizar el mapa', 'error');
    }
  }

  // Función para trazar ruta con animación (separada para reutilizar)
  async function trazarRutaAnimada(origenCoords, destinoCoords, isFromSavedRoute = false) {
    if (!mapInstance || !origenCoords || !destinoCoords) return;

    // Actualizar estado mientras calcula
    const statusEl = $('#map-status');
    if (statusEl && !isFromSavedRoute) {
      statusEl.innerHTML = `
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
            <span class="material-symbols-rounded text-yellow-600" style="font-size: 20px;">route</span>
          </div>
          <div>
            <p class="text-sm font-medium text-gray-900">Calculando ruta...</p>
            <p class="text-xs text-gray-500">Por favor espera un momento</p>
          </div>
        </div>
      `;
    }

    try {
      const response = await fetch("https://api.openrouteservice.org/v2/directions/driving-car/geojson", {
        method: "POST",
        mode: "cors",
        headers: {
          "Content-Type": "application/json",
          "Authorization": apiKey
        },
        body: JSON.stringify({
          coordinates: [
            [origenCoords[1], origenCoords[0]], // lng, lat
            [destinoCoords[1], destinoCoords[0]]
          ]
        })
      });

      const data = await response.json();

      if (data?.features?.[0]?.geometry?.coordinates) {
        const coordinates = data.features[0].geometry.coordinates;
        const latLngs = coordinates.map(coord => [coord[1], coord[0]]);

        // Limpiar ruta anterior si existe
        if (rutaLayer) {
          mapInstance.removeLayer(rutaLayer);
        }

        // Crear ruta con animación
        rutaLayer = L.polyline(latLngs, {
          color: '#60a5fa',
          weight: 4,
          opacity: 0.9,
          className: 'animated-route',
          smoothFactor: 1.2,
          lineCap: 'round',
          lineJoin: 'round'
        }).addTo(mapInstance);

        // Guardar ruta en estado
        wizardState.data.ruta = data.features[0].geometry;

        // Actualizar estado final
        setTimeout(() => {
          if (statusEl) {
            const estadoTexto = isFromSavedRoute ? "Ruta guardada cargada" :
                idUbicacion ? "Ruta guardada lista" : "Ruta creada en el mapa";
            const estadoSubtexto = isFromSavedRoute ? "Lista para crear el envío" :
                idUbicacion ? "Puedes continuar al siguiente paso" :
                    "Puedes continuar al siguiente paso";

            statusEl.innerHTML = `
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                  <span class="material-symbols-rounded text-green-600" style="font-size: 20px;">check_circle</span>
                </div>
                <div>
                  <p class="text-sm font-medium text-gray-900">${estadoTexto}</p>
                  <p class="text-xs text-gray-500">${estadoSubtexto}</p>
                </div>
              </div>
            `;
          }

          if (isFromSavedRoute) {
            notificaciones.mostrar("¡Ruta guardada cargada con éxito!", "exito");
          } else {
            notificaciones.mostrar("¡Ruta trazada correctamente!", "exito");
          }
        }, 2000);

      } else {
        throw new Error("Datos de ruta inválidos");
      }

    } catch (error) {
      console.error("Error al trazar ruta:", error);
      notificaciones.mostrar("No se pudo trazar la ruta", "error");

      if (statusEl) {
        statusEl.innerHTML = `
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
              <span class="material-symbols-rounded text-red-600" style="font-size: 20px;">error</span>
            </div>
            <div>
              <p class="text-sm font-medium text-gray-900">Error al trazar ruta</p>
              <p class="text-xs text-gray-500">Inténtalo de nuevo</p>
            </div>
          </div>
        `;
      }
    }
  }

  // =====================================
  // 🔧 NUEVAS FUNCIONES PARA VERIFICACIÓN DE DUPLICADOS
  // =====================================

  /**
   * Verifica si las coordenadas son similares a alguna ubicación existente
   * @param {Array} coords1 - Coordenadas [lat, lng]
   * @param {Array} coords2 - Coordenadas [lat, lng]
   * @param {number} tolerance - Tolerancia en metros (por defecto 100m)
   * @returns {boolean}
   */
  function sonCoordenadasSimilares(coords1, coords2, tolerance = 100) {
    if (!coords1 || !coords2 || !Array.isArray(coords1) || !Array.isArray(coords2)) {
      return false;
    }

    const [lat1, lng1] = coords1;
    const [lat2, lng2] = coords2;

    // Calcular distancia usando fórmula de Haversine simplificada
    const R = 6371000; // Radio de la Tierra en metros
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distancia = R * c;

    return distancia <= tolerance;
  }

  /**
   * Busca ubicaciones duplicadas en la lista de direcciones guardadas
   * @param {Array} origenCoords
   * @param {Array} destinoCoords
   * @returns {Object|null} Ubicación duplicada encontrada o null
   */
  function buscarUbicacionDuplicada(origenCoords, destinoCoords) {
    if (!listaDirecciones || listaDirecciones.length === 0) {
      return null;
    }

    return listaDirecciones.find(ubicacion => {
      const origenSimilar = sonCoordenadasSimilares(origenCoords, ubicacion.coordenadasOrigen);
      const destinoSimilar = sonCoordenadasSimilares(destinoCoords, ubicacion.coordenadasDestino);

      return origenSimilar && destinoSimilar;
    });
  }

  /**
   * Muestra modal de confirmación para reemplazar ubicación duplicada
   * @param {Object} ubicacionExistente
   * @param {Function} onConfirm
   */
  function mostrarModalReemplazoUbicacion(ubicacionExistente, onConfirm) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 z-[10001] flex items-center justify-center p-4';
    modal.style.backdropFilter = 'blur(4px)';

    modal.innerHTML = `
      <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 transform transition-all duration-300">
        <div class="text-center mb-6">
          <div class="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span class="material-symbols-rounded text-amber-600 text-2xl">swap_horiz</span>
          </div>
          <h3 class="text-xl font-bold text-gray-900 mb-2">Dirección Similar Encontrada</h3>
          <p class="text-gray-600 text-sm mb-4">
            Ya tienes una dirección muy similar guardada. Se utilizará la existente.
          </p>
          
          <div class="bg-amber-50 rounded-lg p-4 mb-4">
            <div class="text-sm space-y-2">
              <div class="flex items-start gap-2">
                <span class="material-symbols-rounded text-green-600 text-sm mt-0.5">location_on</span>
                <div class="text-left">
                  <span class="font-medium">Origen:</span>
                  <br>
                  <span class="text-gray-700">${ubicacionExistente.nombreOrigen}</span>
                </div>
              </div>
              <div class="flex items-start gap-2">
                <span class="material-symbols-rounded text-red-600 text-sm mt-0.5">flag</span>
                <div class="text-left">
                  <span class="font-medium">Destino:</span>
                  <br>
                  <span class="text-gray-700">${ubicacionExistente.nombreDestino}</span>
                </div>
              </div>
            </div>
          </div>
          
          <p class="text-xs text-gray-500">
            Esto evita direcciones duplicadas y utilizará la ruta ya guardada.
          </p>
        </div>

        <div class="flex justify-center">
          <button id="btn-aceptar-reemplazo" class="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition">
            Aceptar y Continuar
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Event listener
    $('#btn-aceptar-reemplazo', modal).addEventListener('click', () => {
      modal.remove();
      if (onConfirm) onConfirm(ubicacionExistente);
    });

    // Cerrar con ESC
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        modal.remove();
        document.removeEventListener('keydown', handleEsc);
        if (onConfirm) onConfirm(ubicacionExistente);
      }
    };
    document.addEventListener('keydown', handleEsc);
  }

  async function iniciarMapa() {
    try {
      console.log('🗺️ Iniciando mapa...');

      const mapElement = $('#map');
      if (!mapElement) {
        console.error('❌ Elemento del mapa no encontrado');
        return;
      }

      // Verificar si ya existe un mapa y limpiarlo
      if (mapInstance) {
        try {
          mapInstance.remove();
          console.log('🧹 Mapa anterior eliminado');
        } catch (e) {
          console.log('⚠️ Error limpiando mapa anterior:', e);
        }
        mapInstance = null;
      }

      // Crear nuevo mapa
      mapInstance = L.map('map').setView([-17.7833, -63.1821], 12);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(mapInstance);

      console.log('✅ Mapa base creado');

      // Configurar eventos when ready
      mapInstance.whenReady(() => {
        console.log('✅ Mapa listo');
        setTimeout(() => mapInstance.invalidateSize(), 300);
        window.addEventListener('resize', () => mapInstance.invalidateSize());
      });

      // Resetear estado inicial
      resetMapState();

      // Crear controles del mapa
      createMapControls();

      // Verificar si hay datos guardados para restaurar
      const origenData = wizardState.data?.origen;
      const destinoData = wizardState.data?.destino;

      console.log('🔍 Verificando datos para restaurar:', {
        origen: origenData,
        destino: destinoData
      });

      // Validar coordenadas antes de restaurar
      const isValidCoords = (coords) => {
        return coords &&
            Array.isArray(coords) &&
            coords.length === 2 &&
            typeof coords[0] === 'number' &&
            typeof coords[1] === 'number' &&
            !isNaN(coords[0]) &&
            !isNaN(coords[1]);
      };

      if (origenData && destinoData &&
          isValidCoords(origenData.coords) &&
          isValidCoords(destinoData.coords)) {

        console.log('🔄 Restaurando estado del mapa...');

        try {
          const origenCoords = origenData.coords;
          const destinoCoords = destinoData.coords;

          origenMarker = createStaticMarker(origenCoords, true).addTo(mapInstance);
          destinoMarker = createStaticMarker(destinoCoords, false).addTo(mapInstance);

          // Actualizar campos de texto
          updateMapFields(origenData.name, destinoData.name, origenCoords, destinoCoords);

          seleccionando = "completo";

          // Trazar ruta si tenemos ambos puntos
          setTimeout(() => {
            trazarRutaAnimada(origenCoords, destinoCoords, Boolean(idUbicacion));
          }, 500);

          console.log('✅ Estado del mapa restaurado');

        } catch (error) {
          console.error('❌ Error restaurando estado del mapa:', error);
        }
      }

      // Actualizar estado inicial
      actualizarEstadoMapa();

      // Crear controles del mapa
      function createMapControls() {
        const container = mapElement.parentElement;

        // Verificar si ya existen controles y removerlos
        const existingControls = container.querySelector('.controles-mapa');
        if (existingControls) {
          existingControls.remove();
        }

        const controls = document.createElement("div");
        controls.className = "controles-mapa flex items-center gap-3 mt-4 mb-2";

        const status = document.createElement("div");
        status.id = "map-status";
        status.className = "map-status estado-mapa flex-1 py-3 px-4 bg-white border border-gray-200 rounded-lg shadow-sm";
        status.innerHTML = `
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <span class="material-symbols-rounded text-blue-600" style="font-size: 20px;">location_on</span>
            </div>
            <div>
              <p class="text-sm font-medium text-gray-900">Haz clic en el mapa para marcar el origen</p>
              <p class="text-xs text-gray-500">O selecciona una ruta guardada arriba</p>
            </div>
          </div>
        `;

        const resetBtn = document.createElement("button");
        resetBtn.className = "btn-reset-mapa flex items-center gap-2 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition duration-200";
        resetBtn.innerHTML = `
          <span class="material-symbols-rounded" style="font-size: 18px;">refresh</span>
          <span class="text-sm font-medium">Reiniciar</span>
        `;
        resetBtn.onclick = resetMapa;

        controls.append(status, resetBtn);
        container.insertBefore(controls, mapElement);
      }

      // Función para actualizar estado del mapa
      function actualizarEstadoMapa(estado = null) {
        const statusEl = $('#map-status');
        const estadoActual = estado || seleccionando;

        const states = {
          origen: {
            icon: "location_on",
            title: "Haz clic en el mapa para marcar el origen",
            subtitle: "O selecciona una ruta guardada arriba",
            color: "blue"
          },
          destino: {
            icon: "flag",
            title: "Ahora marca el punto de destino",
            subtitle: "Haz clic en el mapa para la entrega",
            color: "blue"
          },
          calculando: {
            icon: "route",
            title: "Calculando ruta...",
            subtitle: "Por favor espera un momento",
            color: "yellow"
          },
          completo: {
            icon: "check_circle",
            title: "Ruta trazada en el mapa",
            subtitle: "Puedes continuar al siguiente paso",
            color: "green"
          }
        };

        const currentState = states[estadoActual];
        if (currentState && statusEl) {
          statusEl.innerHTML = `
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full bg-${currentState.color}-100 flex items-center justify-center">
                <span class="material-symbols-rounded text-${currentState.color}-600" style="font-size: 20px;">${currentState.icon}</span>
              </div>
              <div>
                <p class="text-sm font-medium text-gray-900">${currentState.title}</p>
                <p class="text-xs text-gray-500">${currentState.subtitle}</p>
              </div>
            </div>
          `;
        }
      }

      // Función para trazar ruta con animación
      async function trazarRuta(origenCoords, destinoCoords) {
        if (!origenCoords || !destinoCoords) return;

        actualizarEstadoMapa("calculando");

        try {
          const response = await fetch("https://api.openrouteservice.org/v2/directions/driving-car/geojson", {
            method: "POST",
            mode: "cors",
            headers: {
              "Content-Type": "application/json",
              "Authorization": apiKey
            },
            body: JSON.stringify({
              coordinates: [
                [origenCoords[1], origenCoords[0]], // lng, lat
                [destinoCoords[1], destinoCoords[0]]
              ]
            })
          });

          const data = await response.json();
          animateRoute(data);
        } catch (error) {
          console.error("Error al trazar ruta:", error);
          notificaciones.mostrar("No se pudo trazar la ruta", "error");
          seleccionando = "destino";
          actualizarEstadoMapa();
        }
      }

      // Función para animar la ruta
      function animateRoute(geoJsonData) {
        try {
          if (rutaLayer) mapInstance.removeLayer(rutaLayer);

          if (!geoJsonData?.features?.[0]?.geometry?.coordinates) {
            console.error("Datos GeoJSON inválidos:", geoJsonData);
            notificaciones.mostrar("Error al procesar la ruta", "error");
            return;
          }

          const coordinates = geoJsonData.features[0].geometry.coordinates;
          const latLngs = coordinates.map(coord => [coord[1], coord[0]]);

          if (latLngs.length < 2) {
            notificaciones.mostrar("La ruta es demasiado corta", "error");
            return;
          }

          // Ajustar vista
          const bounds = L.latLngBounds(latLngs);
          mapInstance.fitBounds(bounds, { padding: [50, 50] });

          // Crear ruta con animación
          rutaLayer = L.polyline(latLngs, {
            color: '#60a5fa',
            weight: 4,
            opacity: 0.9,
            className: 'animated-route',
            smoothFactor: 1.2,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(mapInstance);

          // Guardar ruta en estado
          wizardState.data.ruta = geoJsonData.features[0].geometry;

          setTimeout(() => {
            const estadoFinal = "completo";
            actualizarEstadoMapa(estadoFinal);

            if (idUbicacion) {
              notificaciones.mostrar("¡Ruta guardada lista para usar!", "exito");
            } else {
              notificaciones.mostrar("¡Ruta trazada correctamente!", "exito");
            }
          }, 2000);

        } catch (e) {
          console.error("Error al animar ruta:", e);
          notificaciones.mostrar("Error al trazar la ruta", "error");
        }
      }

      // Función para resetear el mapa
      function resetMapa() {
        // Limpiar layers del mapa
        [origenMarker, destinoMarker, rutaLayer].forEach(layer => {
          if (layer && mapInstance.hasLayer(layer)) mapInstance.removeLayer(layer);
        });

        // Resetear variables globales
        origenMarker = destinoMarker = rutaLayer = null;
        seleccionando = "origen";

        // Limpiar campos
        ['nombreOrigen', 'nombreDestino', 'coordenadasOrigen', 'coordenadasDestino'].forEach(id => {
          const el = $(id);
          if (el) el.value = "";
        });

        // Limpiar datos guardados
        wizardState.data.origen = null;
        wizardState.data.destino = null;
        wizardState.data.ruta = null;
        wizardState.data.idUbicacion = null;
        idUbicacion = null;

        // Resetear selector de rutas
        const rutaSelector = $('#ruta-seleccionada');
        const rutaDescripcion = $('#ruta-descripcion');
        if (rutaSelector) rutaSelector.textContent = 'Seleccionar ruta guardada';
        if (rutaDescripcion) rutaDescripcion.classList.add('hidden');

        actualizarEstadoMapa();
        notificaciones.mostrar("Mapa reiniciado", "exito");
      }

      // **🔧 SOLUCION PRINCIPAL: Event handler mejorado del mapa con verificación de duplicados**
      mapInstance.on("click", async function (e) {
        const ahora = Date.now();
        if (ahora - ultimoClick < 500) return;
        ultimoClick = ahora;

        // **VALIDACIÓN CLAVE: Si ya hay una ruta completa, mostrar alerta**
        if (seleccionando === "completo") {
          notificaciones.mostrar("Para modificar la ruta, primero reinicia el mapa", "aviso");
          return;
        }

        // **VALIDACIÓN ADICIONAL: Si hay una ruta guardada seleccionada, mostrar alerta específica**
        if (idUbicacion && (origenMarker || destinoMarker)) {
          notificaciones.mostrar("Ya has seleccionado una ruta guardada. Para crear una nueva ruta, primero reinicia el mapa", "aviso");
          return;
        }

        const lat = e.latlng.lat.toFixed(6);
        const lng = e.latlng.lng.toFixed(6);

        // Geocoding
        let nombreLugar = "Lugar seleccionado";
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
          const data = await res.json();

          if (data.display_name) {
            const blacklist = ["Santa Cruz", "SCZ", "Bolivia", "Provincia Andrés Ibáñez"];
            nombreLugar = data.display_name
                .split(",")
                .map(str => str.trim())
                .filter(part => !blacklist.includes(part))
                .slice(0, 3)
                .join(", ");
          }
        } catch (error) {
          console.error("Error al obtener nombre del lugar:", error);
        }

        if (seleccionando === "origen") {
          if (origenMarker) mapInstance.removeLayer(origenMarker);

          origenMarker = createStaticMarker([lat, lng], true).addTo(mapInstance);
          origenMarker.openPopup();

          setTimeout(() => {
            if (origenMarker?._popup?.isOpen()) {
              origenMarker.closePopup();
            }
          }, 3000);

          // Guardar datos
          wizardState.data.origen = {
            coords: [parseFloat(lat), parseFloat(lng)],
            name: nombreLugar
          };

          $('#nombreOrigen').value = nombreLugar;
          $('#coordenadasOrigen').value = `${lat}, ${lng}`;
          seleccionando = "destino";

          actualizarEstadoMapa();

        } else if (seleccionando === "destino") {
          if (destinoMarker) mapInstance.removeLayer(destinoMarker);

          destinoMarker = createStaticMarker([lat, lng], false).addTo(mapInstance);
          destinoMarker.openPopup();

          // **ANIMACIÓN SUAVE: Solo después de seleccionar AMBOS puntos**
          if (origenMarker) {
            const bounds = L.latLngBounds([origenMarker.getLatLng(), [lat, lng]]);
            mapInstance.flyToBounds(bounds, {
              padding: [50, 50],
              duration: 0.8, // Más rápido
              easeLinearity: 0.25
            });
          }

          setTimeout(() => {
            if (destinoMarker?._popup?.isOpen()) {
              destinoMarker.closePopup();
            }
          }, 3000);

          // Guardar datos temporalmente
          const destinoCoords = [parseFloat(lat), parseFloat(lng)];
          const origenCoords = wizardState.data.origen.coords;

          wizardState.data.destino = {
            coords: destinoCoords,
            name: nombreLugar
          };

          $('#nombreDestino').value = nombreLugar;
          $('#coordenadasDestino').value = `${lat}, ${lng}`;

          // **🔧 NUEVA FUNCIONALIDAD: Verificar duplicados antes de completar**
          console.log('🔍 Verificando ubicaciones duplicadas...');
          const ubicacionDuplicada = buscarUbicacionDuplicada(origenCoords, destinoCoords);

          if (ubicacionDuplicada) {
            console.log('⚠️ Ubicación duplicada encontrada:', ubicacionDuplicada);

            // Mostrar modal de reemplazo
            mostrarModalReemplazoUbicacion(ubicacionDuplicada, (ubicacionExistente) => {
              console.log('✅ Usando ubicación existente:', ubicacionExistente);

              // Actualizar estado global con la ubicación existente
              idUbicacion = ubicacionExistente._id;
              wizardState.data.idUbicacion = ubicacionExistente._id;
              wizardState.data.origen = {
                name: ubicacionExistente.nombreOrigen,
                coords: ubicacionExistente.coordenadasOrigen
              };
              wizardState.data.destino = {
                name: ubicacionExistente.nombreDestino,
                coords: ubicacionExistente.coordenadasDestino
              };

              // Actualizar UI del selector de rutas
              const rutaSelector = $('#ruta-seleccionada');
              const rutaDescripcion = $('#ruta-descripcion');
              if (rutaSelector && rutaDescripcion) {
                rutaSelector.textContent = 'Ruta existente seleccionada';
                rutaDescripcion.textContent = `${ubicacionExistente.nombreOrigen} → ${ubicacionExistente.nombreDestino}`;
                rutaDescripcion.classList.remove('hidden');
              }

              // Actualizar campos del mapa
              updateMapFields(
                  ubicacionExistente.nombreOrigen,
                  ubicacionExistente.nombreDestino,
                  ubicacionExistente.coordenadasOrigen,
                  ubicacionExistente.coordenadasDestino
              );

              // Completar el proceso
              seleccionando = "completo";
              trazarRutaAnimada(ubicacionExistente.coordenadasOrigen, ubicacionExistente.coordenadasDestino, true);

              notificaciones.mostrar("Ubicación existente seleccionada correctamente", "exito");
            });

            return; // Salir para esperar la decisión del usuario
          }

          // **Si no hay duplicados, continuar normalmente**
          seleccionando = "completo";

          // Trazar ruta automáticamente
          if (origenMarker && destinoMarker) {
            const origenCoords = origenMarker.getLatLng();
            const destinoCoords = destinoMarker.getLatLng();

            await trazarRutaAnimada([origenCoords.lat, origenCoords.lng], [destinoCoords.lat, destinoCoords.lng], false);
          }
        }
      });

    } catch (error) {
      console.error('Error al inicializar el mapa:', error);
      notificaciones.mostrar('Error al cargar el mapa', 'error');
    }
  }

  // =====================================
  // 📍 SISTEMA DE DIRECCIONES GUARDADAS
  // =====================================

  async function cargarDireccionesGuardadas() {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(buildUrl('/ubicaciones'), {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        listaDirecciones = await response.json();
        console.log('✅ Direcciones cargadas:', listaDirecciones.length);
      }
    } catch (error) {
      console.error('❌ Error cargando direcciones:', error);
      listaDirecciones = [];
    }
  }

  function configurarDirecciones() {
    const selectorRuta = $('#selector-ruta');
    const menuRutas = $('#menu-rutas');
    const rutaSeleccionada = $('#ruta-seleccionada');
    const rutaDescripcion = $('#ruta-descripcion');

    // Evento de click en selector
    selectorRuta.addEventListener('click', (e) => {
      e.stopPropagation();
      menuRutas.classList.toggle('hidden');

      if (!menuRutas.classList.contains('hidden')) {
        renderOpcionesRutas();
      }
    });

    // Cerrar menú al hacer click fuera
    document.addEventListener('click', (e) => {
      if (!selectorRuta.contains(e.target) && !menuRutas.contains(e.target)) {
        menuRutas.classList.add('hidden');
      }
    });

    function renderOpcionesRutas() {
      menuRutas.innerHTML = '';

      if (listaDirecciones.length === 0) {
        const div = document.createElement('div');
        div.className = 'p-3 text-gray-500 italic text-center';
        div.textContent = 'No hay rutas guardadas';
        menuRutas.appendChild(div);
        return;
      }

      listaDirecciones.forEach(ruta => {
        const div = document.createElement('div');
        div.className = 'p-3 cursor-pointer hover:bg-gray-100 border-b border-gray-100 last:border-b-0';

        div.innerHTML = `
          <div class="flex items-start gap-3">
            <span class="material-symbols-rounded text-gray-500 mt-1">route</span>
            <div class="flex-1 min-w-0">
              <div class="font-medium text-gray-900 truncate">Ruta guardada</div>
              <div class="text-sm text-gray-600 truncate">
                <span class="text-green-600">📍 ${ruta.nombreOrigen}</span>
                <span class="mx-2">→</span>
                <span class="text-red-600">🚩 ${ruta.nombreDestino}</span>
              </div>
            </div>
          </div>
        `;

        // **SOLUCIÓN PRINCIPAL: Event handler mejorado para selección de ruta guardada**
        div.addEventListener('click', async () => {
          menuRutas.classList.add('hidden');

          // **MEJORA UX: Si ya hay marcadores, reiniciar automáticamente con animación**
          if (origenMarker || destinoMarker || seleccionando === "completo") {
            // Mostrar notificación de proceso
            const notifId = notificaciones.mostrar("Reiniciando mapa y colocando dirección guardada...", "info", 0);

            // Ejecutar reset con pequeña pausa para mostrar la notificación
            setTimeout(() => {
              resetMapaSilencioso();

              // Actualizar estado del mapa después del reset
              if (mapInstance) {
                const statusEl = $('#map-status');
                if (statusEl) {
                  statusEl.innerHTML = `
                    <div class="flex items-center gap-3">
                      <div class="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                        <span class="material-symbols-rounded text-blue-600" style="font-size: 20px;">location_on</span>
                      </div>
                      <div>
                        <p class="text-sm font-medium text-gray-900">Haz clic en el mapa para marcar el origen</p>
                        <p class="text-xs text-gray-500">O selecciona una ruta guardada arriba</p>
                      </div>
                    </div>
                  `;
                }
              }

              // Después de 1 segundo, colocar la ruta guardada
              setTimeout(() => {
                colocarRutaGuardada(ruta);
                notificaciones.remover(notifId);
                notificaciones.mostrar('Ruta guardada cargada exitosamente', 'exito');
              }, 1000);
            }, 100);

            return;
          }

          // Si no hay conflictos, colocar directamente
          colocarRutaGuardada(ruta);
          notificaciones.mostrar('Ruta seleccionada exitosamente', 'exito');
        });

        // Función auxiliar para colocar ruta guardada
        function colocarRutaGuardada(ruta) {
          // Actualizar UI
          rutaSeleccionada.textContent = 'Ruta seleccionada';
          rutaDescripcion.textContent = `${ruta.nombreOrigen} → ${ruta.nombreDestino}`;
          rutaDescripcion.classList.remove('hidden');

          // Actualizar estado global
          idUbicacion = ruta._id;
          wizardState.data.idUbicacion = ruta._id;
          wizardState.data.origen = {
            name: ruta.nombreOrigen,
            coords: ruta.coordenadasOrigen
          };
          wizardState.data.destino = {
            name: ruta.nombreDestino,
            coords: ruta.coordenadasDestino
          };

          // **CLAVE: Actualizar mapa Y establecer estado correcto**
          if (ruta.coordenadasOrigen && ruta.coordenadasDestino) {
            updateMapWithDirectionsAndRoute(
                ruta.coordenadasOrigen,
                ruta.coordenadasDestino,
                ruta.nombreOrigen,
                ruta.nombreDestino,
                true // isFromSavedRoute = true
            );
          }
        }

        menuRutas.appendChild(div);
      });
    }

    // Botón agregar nueva ruta
    $('#agregar-ubicacion').addEventListener('click', () => {
      localStorage.setItem('volverA', 'crear_envio');
      if (typeof cargarVista !== 'undefined') {
        cargarVista('nueva_direccion');
      } else {
        window.location.href = '/nueva_direccion';
      }
    });

    // Toggle coordenadas
    $('.toggle-coordenadas').addEventListener('click', function () {
      const originSection = $('#coordenadas-origen-section');
      const destSection = $('#coordenadas-destino-section');
      const icon = this.querySelector('.material-symbols-rounded');
      const label = this.querySelector('span:first-child');

      const hidden = originSection.classList.contains('hidden');
      if (hidden) {
        originSection.classList.remove('hidden');
        destSection.classList.remove('hidden');
        icon.textContent = 'visibility_off';
        label.textContent = 'Ocultar coordenadas';
      } else {
        originSection.classList.add('hidden');
        destSection.classList.add('hidden');
        icon.textContent = 'visibility';
        label.textContent = 'Mostrar coordenadas';
      }
    });
  }

  // =====================================
  // 📦 PASO 2: GESTIÓN DE PARTICIONES Y CARGAS
  // =====================================

  const paso2Manager = {
    _iniciado: false,
    categoriasCache: null,
    productosCache: {},
    empaquesCache: {},
    tiposTransporteCache: null,
    contadorParticiones: 0,
    contadorCargas: 0,

    async init() {
      if (this._iniciado) return;
      console.log('🚀 Inicializando Paso 2 Cliente...');
      this._iniciado = true;

      await this.cargarDatosIniciales();
      this.configurarEventosPrincipales();

      if (!wizardState.data.particiones || wizardState.data.particiones.length === 0) {
        await this.crearParticionInicial();
      } else {
        await this.restaurarParticiones();
      }
    },

    async cargarDatosIniciales() {
      try {
        // Cargar categorías
        const categoriasP = this.obtenerCategorias();

        // Cargar tipos de transporte
        const token = localStorage.getItem('token');
        const tiposP = fetch(buildUrl('/tipos-transporte'), {
          headers: { Authorization: `Bearer ${token}` }
        })
            .then(r => r.json())
            .then(tipos => this.tiposTransporteCache = tipos)
            .catch(err => {
              console.error('❌ Tipos transporte', err);
              this.tiposTransporteCache = [
                { id: 1, nombre: 'Refrigerado', descripcion: 'Para productos que necesitan refrigeración' },
                { id: 2, nombre: 'Ventilado', descripcion: 'Para productos que necesitan ventilación' },
                { id: 3, nombre: 'Aislado', descripcion: 'Para productos sensibles a la temperatura' }
              ];
            });

        await Promise.all([categoriasP, tiposP]);
      } catch (e) {
        console.error('❌ Error general cargando datos', e);
      }
    },

    async obtenerCategorias() {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);

        const response = await fetch(buildUrl('/categorias', true), {
          signal: controller.signal,
          mode: 'cors'
        });

        clearTimeout(timeoutId);

        if (!response.ok) throw new Error('Error al obtener categorías');

        const lista = await response.json();
        this.categoriasCache = lista
            .filter(c => c.nombre !== 'Proximamente!')
            .map(c => c.nombre);

        console.log('✅ Categorías cargadas:', this.categoriasCache);
      } catch (error) {
        console.error('❌ Error categorías:', error);
        this.categoriasCache = ['Frutas', 'Verduras', 'Granos', 'Lácteos'];
      }
    },

    async cargarProductosPorCategoria(nombreCategoria) {
      if (this.productosCache[nombreCategoria]) {
        return this.productosCache[nombreCategoria];
      }

      try {
        const response = await fetch(buildUrl(`/productos?categoria=${encodeURIComponent(nombreCategoria)}`, true), { mode: 'cors' });
        const lista = await response.json();
        const nombres = lista.map(p => p.nombre || p);

        this.productosCache[nombreCategoria] = nombres;
        return nombres;
      } catch (err) {
        console.error('❌ Error productos:', err);
        const fallback = {
          'Frutas': ['Manzanas', 'Naranjas', 'Plátanos', 'Uvas', 'Fresas'],
          'Verduras': ['Tomates', 'Lechugas', 'Zanahorias', 'Papas', 'Cebollas'],
          'Granos': ['Arroz', 'Quinua', 'Trigo', 'Maíz', 'Avena'],
          'Lácteos': ['Leche', 'Queso', 'Yogurt', 'Mantequilla', 'Crema']
        };
        return fallback[nombreCategoria] || [];
      }
    },

    async cargarEmpaquesPorCategoria(nombreCategoria) {
      if (this.empaquesCache[nombreCategoria]) {
        return this.empaquesCache[nombreCategoria];
      }

      try {
        const response = await fetch(buildUrl(`/empaques?categoria=${encodeURIComponent(nombreCategoria)}`, true), { mode: 'cors' });
        const lista = await response.json();

        this.empaquesCache[nombreCategoria] = lista;
        return lista;
      } catch (err) {
        console.error('❌ Error empaques:', err);
        const fallback = [
          { id: 1, nombre: 'Caja de cartón' },
          { id: 2, nombre: 'Bolsa plástica' },
          { id: 3, nombre: 'Contenedor' }
        ];
        this.empaquesCache[nombreCategoria] = fallback;
        return fallback;
      }
    },

    configurarEventosPrincipales() {
      const btnAgregarParticion = $('#btn-agregar-particion');
      if (btnAgregarParticion) {
        btnAgregarParticion.replaceWith(btnAgregarParticion.cloneNode(true));
        const btnNuevo = $('#btn-agregar-particion');
        btnNuevo.addEventListener('click', () => this.agregarParticion());
      }

      const btnSiguiente = $('#btn-siguiente-paso-2');
      if (btnSiguiente) {
        btnSiguiente.replaceWith(btnSiguiente.cloneNode(true));
        const btnNuevo = $('#btn-siguiente-paso-2');
        btnNuevo.addEventListener('click', () => {
          this.guardarDatos();
          gestionPasos.avanzar();
        });
      }
    },

    async crearParticionInicial() {
      this.contadorParticiones++;

      const particionData = {
        id: `particion-${this.contadorParticiones}`,
        esInicial: true,
        cargas: []
      };

      if (!wizardState.data.particiones) {
        wizardState.data.particiones = [];
      }

      wizardState.data.particiones.push(particionData);

      const contenedor = $('#contenedor-particiones');
      if (!contenedor) return;

      const elemento = await this.crearElementoParticion(particionData);
      contenedor.appendChild(elemento);

      setTimeout(() => {
        this.agregarCarga(particionData.id);
      }, 100);
    },

    async crearElementoParticion(particionData) {
      const template = $('#template-particion');
      if (!template) return document.createElement('div');

      const particion = template.content.cloneNode(true);
      const elemento = particion.querySelector('.particion-bloque');

      elemento.dataset.particionId = particionData.id;

      // Configurar título
      const titulo = elemento.querySelector('.particion-titulo');
      const numero = this.obtenerNumeroParticion(particionData.id);
      titulo.textContent = `Partición ${numero}`;

      // Configurar botón eliminar
      const btnEliminar = elemento.querySelector('.btn-eliminar-particion');
      if (!particionData.esInicial) {
        btnEliminar.classList.remove('opacity-0', 'invisible');
        btnEliminar.addEventListener('click', () => this.eliminarParticion(particionData.id));
      }

      // Configurar fechas y horas
      this.configurarCamposFecha(elemento, particionData);

      // Configurar toggle de instrucciones
      this.configurarToggleInstrucciones(elemento);

      // Configurar tipos de transporte
      this.configurarTiposTransporte(elemento, particionData);

      // Configurar botón agregar carga
      const btnAgregarCarga = elemento.querySelector('.btn-agregar-carga');
      if (btnAgregarCarga) {
        btnAgregarCarga.addEventListener('click', () => {
          this.agregarCarga(particionData.id);
        });
      }

      return elemento;
    },

    obtenerNumeroParticion(particionId) {
      const index = wizardState.data.particiones.findIndex(p => p.id === particionId);
      return index >= 0 ? index + 1 : 1;
    },

    configurarCamposFecha(elemento, particionData) {
      const inputFecha = elemento.querySelector('.input-fecha');
      const hoy = new Date().toISOString().split('T')[0];
      inputFecha.min = hoy;

      if (particionData.fecha) {
        inputFecha.value = particionData.fecha;
      }

      // Generar opciones de hora
      const horas = [];
      for (let h = 5; h <= 23; h++) {
        const hora = h.toString().padStart(2, '0');
        horas.push(`${hora}:00`);
        horas.push(`${hora}:30`);
      }

      const selectRecogida = elemento.querySelector('.select-hora-recogida');
      const selectEntrega = elemento.querySelector('.select-hora-entrega');

      horas.forEach(hora => {
        const option1 = new Option(hora, hora);
        const option2 = new Option(hora, hora);
        selectRecogida.add(option1);
        selectEntrega.add(option2);
      });

      if (particionData.horaRecogida) selectRecogida.value = particionData.horaRecogida;
      if (particionData.horaEntrega) selectEntrega.value = particionData.horaEntrega;

      // Event listeners para auto-guardar (simplificado)
      const particionId = elemento.dataset.particionId;

      inputFecha.addEventListener('change', () => {
        const particion = wizardState.data.particiones.find(p => p.id === particionId);
        if (particion) {
          particion.fecha = inputFecha.value;
        }
      });

      selectRecogida.addEventListener('change', () => {
        const particion = wizardState.data.particiones.find(p => p.id === particionId);
        if (particion) {
          particion.horaRecogida = selectRecogida.value;
        }
      });

      selectEntrega.addEventListener('change', () => {
        const particion = wizardState.data.particiones.find(p => p.id === particionId);
        if (particion) {
          particion.horaEntrega = selectEntrega.value;
        }
      });
    },

    configurarToggleInstrucciones(elemento) {
      const toggle = elemento.querySelector('.toggle-instrucciones');
      const contenido = elemento.querySelector('.contenido-instrucciones');
      const icono = toggle.querySelector('.material-symbols-rounded:last-child');
      const particionId = elemento.dataset.particionId;
      const particion = wizardState.data.particiones.find(p => p.id === particionId);

      // Restaurar valores y estado visual
      if (particion) {
        const inRec = elemento.querySelector('.input-instrucciones-recogida');
        const inEnt = elemento.querySelector('.input-instrucciones-entrega');

        if (particion.instruccionesRecogida) inRec.value = particion.instruccionesRecogida;
        if (particion.instruccionesEntrega) inEnt.value = particion.instruccionesEntrega;

        if (particion.instruccionesRecogida || particion.instruccionesEntrega) {
          contenido.classList.remove('hidden');
          icono.style.transform = 'rotate(180deg)';
        }
      }

      toggle.addEventListener('click', () => {
        const abierto = !contenido.classList.contains('hidden');
        contenido.classList.toggle('hidden', abierto);
        icono.style.transform = abierto ? 'rotate(0deg)' : 'rotate(180deg)';
      });

      // Autosave simplificado
      const inRec = elemento.querySelector('.input-instrucciones-recogida');
      const inEnt = elemento.querySelector('.input-instrucciones-entrega');

      if (inRec) {
        inRec.addEventListener('blur', () => {
          if (particion) {
            particion.instruccionesRecogida = inRec.value.trim();
          }
        });
      }

      if (inEnt) {
        inEnt.addEventListener('blur', () => {
          if (particion) {
            particion.instruccionesEntrega = inEnt.value.trim();
          }
        });
      }
    },

    configurarTiposTransporte(elemento, particionData) {
      const grid = elemento.querySelector('.tipos-transporte-grid');
      const descripcion = elemento.querySelector('.tipo-transporte-descripcion');

      if (!this.tiposTransporteCache || !grid) return;

      grid.innerHTML = '';

      this.tiposTransporteCache.forEach(tipo => {
        const card = document.createElement('div');
        card.className = 'tipo-transporte-card cursor-pointer p-4 border-2 border-gray-200 rounded-lg hover:border-blue-400 transition-all';
        card.dataset.tipoId = tipo.id;

        const imagenes = {
          'refrigerado': 'imagenes/camion_refrigerado.png',
          'ventilado': 'imagenes/camion_ventilado.png',
          'aislado': 'imagenes/camion_aislado.png',
          'estandar': 'imagenes/camion_medio.png',
          'especializado': 'imagenes/camion_pesado.png'
        };

        const nombreLower = tipo.nombre.toLowerCase();
        const imagen = imagenes[nombreLower] || 'imagenes/camion_medio.png';

        card.innerHTML = `
          <div class="text-center">
            <div class="w-20 h-20 flex items-center justify-center mx-auto mb-2">
              <img src="${imagen}" alt="${tipo.nombre}" class="max-w-full max-h-full object-contain">
            </div>
            <p class="font-medium text-sm">${tipo.nombre}</p>
          </div>
        `;

        if (particionData.tipoTransporte === tipo.id) {
          card.classList.add('border-blue-500', 'bg-blue-50');
          descripcion.textContent = tipo.descripcion || `Transporte tipo ${tipo.nombre}`;
          descripcion.classList.remove('hidden');
        }

        card.addEventListener('click', () => {
          grid.querySelectorAll('.tipo-transporte-card').forEach(c => {
            c.classList.remove('border-blue-500', 'bg-blue-50');
          });

          card.classList.add('border-blue-500', 'bg-blue-50');

          descripcion.textContent = tipo.descripcion || `Transporte tipo ${tipo.nombre}`;
          descripcion.classList.remove('hidden');

          const particionId = elemento.dataset.particionId;
          const particion = wizardState.data.particiones.find(p => p.id === particionId);
          if (particion) {
            particion.tipoTransporte = tipo.id;
          }
        });

        grid.appendChild(card);
      });
    },

    async agregarCarga(particionId, cargaData = null) {
      const particionElemento = document.querySelector(`[data-particion-id="${particionId}"]`);
      if (!particionElemento) return;

      const contenedorCargas = particionElemento.querySelector('.contenedor-cargas');
      if (!contenedorCargas) return;

      const template = $('#template-carga');
      if (!template) return;

      const carga = template.content.cloneNode(true);
      const elemento = carga.querySelector('.carga-item');

      this.contadorCargas++;
      const cargaId = `carga-${this.contadorCargas}`;
      elemento.dataset.cargaId = cargaId;

      // Configurar categorías
      const selectTipo = elemento.querySelector('.select-tipo-carga');
      if (this.categoriasCache && selectTipo) {
        this.categoriasCache.forEach(nombreCat => {
          selectTipo.add(new Option(nombreCat, nombreCat));
        });
      }

      if (cargaData) {
        if (selectTipo && cargaData.tipo) {
          selectTipo.value = cargaData.tipo;

          await this.actualizarProductos(elemento, cargaData.tipo);
          await this.actualizarEmpaques(elemento, cargaData.tipo);

          const selectVariedad = elemento.querySelector('.select-variedad');
          if (selectVariedad && cargaData.variedad) {
            selectVariedad.value = cargaData.variedad;
          }

          const selectEmpaquetado = elemento.querySelector('.select-empaquetado');
          if (selectEmpaquetado && cargaData.empaquetado) {
            setTimeout(() => {
              selectEmpaquetado.value = cargaData.empaquetado;
            }, 100);
          }
        }

        const inputCantidad = elemento.querySelector('.input-cantidad');
        if (inputCantidad) inputCantidad.value = cargaData.cantidad || 1;

        const inputPeso = elemento.querySelector('.input-peso');
        if (inputPeso) inputPeso.value = cargaData.peso || 0;
      }

      // Configurar eventos
      if (selectTipo) {
        selectTipo.addEventListener('change', async (e) => {
          const categoria = e.target.value;
          await this.actualizarProductos(elemento, categoria);
          await this.actualizarEmpaques(elemento, categoria);
          this.actualizarDatosCarga(particionId);
        });
      }

      const selectVariedad = elemento.querySelector('.select-variedad');
      if (selectVariedad) {
        selectVariedad.addEventListener('change', () => {
          this.actualizarDatosCarga(particionId);
        });
      }

      // Variable para controlar el tiempo entre notificaciones
      let lastCantidadNotification = 0;
      const notificationCooldown = 2000; // 2 segundos entre notificaciones

      const inputCantidad = elemento.querySelector('.input-cantidad');
      if (inputCantidad) {
        inputCantidad.addEventListener('input', () => {
          // Sanitizar entrada: solo permitir dígitos
          inputCantidad.value = inputCantidad.value.replace(/[^\d]/g, '');

          // Remover ceros a la izquierda (excepto si es solo un 0)
          if (inputCantidad.value.length > 1 && inputCantidad.value.startsWith('0')) {
            inputCantidad.value = inputCantidad.value.replace(/^0+/, '');
          }

          // Limitar a un valor máximo razonable (10,000 unidades)
          const numValue = parseInt(inputCantidad.value);
          if (!isNaN(numValue) && numValue > 10000) {
            inputCantidad.value = '10000';
            // Mostrar notificación al usuario (con límite de frecuencia)
            const now = Date.now();
            if (window.notificaciones && (now - lastCantidadNotification > notificationCooldown)) {
              lastCantidadNotification = now;
              notificaciones.mostrar('La cantidad máxima permitida es de 10,000 unidades', 'aviso');
            }
          }

          // Si queda vacío después de sanitizar, establecer a 0
          if (inputCantidad.value === '') {
            inputCantidad.value = 0;
          }

          this.actualizarDatosCarga(particionId);
        });
      }

      // Variable para controlar el tiempo entre notificaciones de peso
      let lastPesoNotification = 0;
      const pesoNotificationCooldown = 2000; // 2 segundos entre notificaciones

      const inputPeso = elemento.querySelector('.input-peso');
      if (inputPeso) {
        inputPeso.addEventListener('input', () => {
          // Sanitizar entrada: solo permitir dígitos y un punto decimal
          let sanitized = inputPeso.value.replace(/[^\d.]/g, '');

          // Asegurar que solo haya un punto decimal
          const decimalPoints = sanitized.match(/\./g);
          if (decimalPoints && decimalPoints.length > 1) {
            // Mantener solo el primer punto decimal
            const parts = sanitized.split('.');
            sanitized = parts[0] + '.' + parts.slice(1).join('');
          }

          // Remover ceros a la izquierda (excepto si es solo un 0)
          if (sanitized.length > 1 && sanitized.startsWith('0') && !sanitized.startsWith('0.')) {
            sanitized = sanitized.replace(/^0+/, '');
          }

          // Limitar a un valor máximo razonable (30,000 kg - capacidad de camión pesado)
          const numValue = parseFloat(sanitized);
          if (!isNaN(numValue) && numValue > 30000) {
            sanitized = '30000';
            // Mostrar notificación al usuario (con límite de frecuencia)
            const now = Date.now();
            if (window.notificaciones && (now - lastPesoNotification > pesoNotificationCooldown)) {
              lastPesoNotification = now;
              notificaciones.mostrar('El peso máximo permitido es de 30,000 kg (30 toneladas)', 'aviso');
            }
          }

          inputPeso.value = sanitized;

          // Si queda vacío después de sanitizar, establecer a 0
          if (inputPeso.value === '' || inputPeso.value === '.') {
            inputPeso.value = 0;
          }

          this.actualizarDatosCarga(particionId);
        });
      }

      const selectEmpaquetado = elemento.querySelector('.select-empaquetado');
      if (selectEmpaquetado) {
        selectEmpaquetado.addEventListener('change', () => {
          this.actualizarDatosCarga(particionId);
        });
      }

      // Configurar botones de cantidad
      this.configurarBotonesCantidad(elemento, particionId);

      // Configurar botón eliminar
      const cargas = contenedorCargas.querySelectorAll('.carga-item');
      if (cargas.length >= 0) {
        const btnEliminar = elemento.querySelector('.btn-eliminar-carga');
        if (btnEliminar) {
          btnEliminar.classList.remove('opacity-0', 'invisible');
          btnEliminar.addEventListener('click', () => {
            elemento.style.opacity = '0';
            elemento.style.transform = 'translateX(20px)';
            setTimeout(() => {
              elemento.remove();
              this.actualizarDatosCarga(particionId);
            }, 300);
          });
        }
      }

      contenedorCargas.appendChild(elemento);

      if (!cargaData) {
        setTimeout(() => {
          this.actualizarDatosCarga(particionId);
        }, 100);
      }
    },

    async actualizarProductos(elemento, categoria) {
      const selectVariedad = elemento.querySelector('.select-variedad');
      if (!selectVariedad) return;

      if (categoria) {
        selectVariedad.disabled = true;
        selectVariedad.innerHTML = '<option value="">Cargando...</option>';

        const productos = await this.cargarProductosPorCategoria(categoria);

        selectVariedad.innerHTML = '<option value="">Selecciona un producto</option>';
        productos.forEach(nombreProd => {
          selectVariedad.add(new Option(nombreProd, nombreProd));
        });

        selectVariedad.disabled = false;
      } else {
        selectVariedad.disabled = true;
        selectVariedad.innerHTML = '<option value="">Primero selecciona categoría</option>';
      }
    },

    async actualizarEmpaques(elemento, categoria) {
      const selectEmpaque = elemento.querySelector('.select-empaquetado');
      if (!selectEmpaque) return;

      if (categoria) {
        selectEmpaque.disabled = true;
        selectEmpaque.innerHTML = '<option value="">Cargando...</option>';

        const empaques = await this.cargarEmpaquesPorCategoria(categoria);

        selectEmpaque.innerHTML = '<option value="">Selecciona tipo de empaque</option>';
        empaques.forEach(empaque => {
          selectEmpaque.add(new Option(empaque.nombre, empaque.nombre));
        });

        selectEmpaque.disabled = false;
      } else {
        selectEmpaque.disabled = true;
        selectEmpaque.innerHTML = '<option value="">Primero selecciona categoría</option>';
      }
    },

    configurarBotonesCantidad(elemento, particionId) {
      const inputCantidad = elemento.querySelector('.input-cantidad');
      const btnMenos = elemento.querySelector('.btn-cantidad-menos');
      const btnMas = elemento.querySelector('.btn-cantidad-mas');

      if (btnMenos && inputCantidad) {
        btnMenos.addEventListener('click', () => {
          const valor = parseInt(inputCantidad.value) || 1;
          if (valor > 1) {
            inputCantidad.value = valor - 1;
            this.actualizarDatosCarga(particionId);
          }
        });
      }

      if (btnMas && inputCantidad) {
        btnMas.addEventListener('click', () => {
          const valor = parseInt(inputCantidad.value) || 1;
          inputCantidad.value = valor + 1;
          this.actualizarDatosCarga(particionId);
        });
      }

      const inputPeso = elemento.querySelector('.input-peso');
      const btnPesoMenos = elemento.querySelector('.btn-peso-menos');
      const btnPesoMas = elemento.querySelector('.btn-peso-mas');

      if (btnPesoMenos && inputPeso) {
        btnPesoMenos.addEventListener('click', () => {
          const valor = parseFloat(inputPeso.value) || 0;
          if (valor >= 0.5) {
            inputPeso.value = (valor - 0.5).toFixed(1);
            this.actualizarDatosCarga(particionId);
          }
        });
      }

      if (btnPesoMas && inputPeso) {
        btnPesoMas.addEventListener('click', () => {
          const valor = parseFloat(inputPeso.value) || 0;
          inputPeso.value = (valor + 0.5).toFixed(1);
          this.actualizarDatosCarga(particionId);
        });
      }
    },

    actualizarDatosCarga(particionId) {
      const particion = wizardState.data.particiones.find(p => p.id === particionId);
      if (!particion) return;

      const particionElemento = document.querySelector(`[data-particion-id="${particionId}"]`);
      if (!particionElemento) return;

      const cargas = particionElemento.querySelectorAll('.carga-item');
      if (!cargas || cargas.length === 0) {
        particion.cargas = [];
        return;
      }

      particion.cargas = Array.from(cargas).map(carga => {
        const tipo = carga.querySelector('.select-tipo-carga');
        const variedad = carga.querySelector('.select-variedad');
        const cantidad = carga.querySelector('.input-cantidad');
        const peso = carga.querySelector('.input-peso');
        const empaquetado = carga.querySelector('.select-empaquetado');

        return {
          tipo: tipo ? tipo.value : '',
          variedad: variedad ? variedad.value : '',
          cantidad: cantidad ? (parseInt(cantidad.value) || 0) : 0,
          peso: peso ? (parseFloat(peso.value) || 0) : 0,
          empaquetado: empaquetado ? empaquetado.value : ''
        };
      });
    },

    async agregarParticion() {
      this.contadorParticiones++;

      const particionData = {
        id: `particion-${this.contadorParticiones}`,
        esInicial: false,
        cargas: []
      };

      wizardState.data.particiones.push(particionData);

      const elemento = await this.crearElementoParticion(particionData);
      if (!elemento) return;

      elemento.style.opacity = '0';
      elemento.style.transform = 'translateY(20px)';

      const contenedor = $('#contenedor-particiones');
      if (contenedor) {
        contenedor.appendChild(elemento);
      }

      setTimeout(() => {
        elemento.style.opacity = '1';
        elemento.style.transform = 'translateY(0)';
      }, 10);

      setTimeout(() => {
        this.agregarCarga(particionData.id);
      }, 200);

      setTimeout(() => {
        elemento.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 350);

      notificaciones.mostrar('Nueva partición agregada', 'exito');
    },

    eliminarParticion(particionId) {
      const elemento = document.querySelector(`[data-particion-id="${particionId}"]`);
      if (!elemento) return;

      elemento.style.opacity = '0';
      elemento.style.transform = 'translateY(-20px)';

      setTimeout(() => {
        elemento.remove();
        wizardState.data.particiones = wizardState.data.particiones.filter(p => p.id !== particionId);
        this.actualizarNumerosParticiones();
        notificaciones.mostrar('Partición eliminada', 'info');
      }, 300);
    },

    actualizarNumerosParticiones() {
      const particiones = $$('.particion-bloque');
      particiones.forEach((particion, index) => {
        const titulo = particion.querySelector('.particion-titulo');
        titulo.textContent = `Partición ${index + 1}`;

        const btnEliminar = particion.querySelector('.btn-eliminar-particion');
        if (index === 0 || particiones.length === 1) {
          btnEliminar.classList.add('opacity-0', 'invisible');
        } else {
          btnEliminar.classList.remove('opacity-0', 'invisible');
        }
      });
    },

    async restaurarParticiones() {
      const contenedor = $('#contenedor-particiones');
      if (!contenedor) return;

      contenedor.innerHTML = '';
      this.contadorParticiones = 0;
      this.contadorCargas = 0;

      for (const particionData of wizardState.data.particiones) {
        const numero = parseInt(particionData.id.split('-')[1]);
        if (numero > this.contadorParticiones) {
          this.contadorParticiones = numero;
        }

        particionData.esInicial = wizardState.data.particiones.indexOf(particionData) === 0;

        const elemento = await this.crearElementoParticion(particionData);
        if (!elemento) continue;

        contenedor.appendChild(elemento);

        if (particionData.cargas && particionData.cargas.length > 0) {
          for (const cargaData of particionData.cargas) {
            await this.agregarCarga(particionData.id, cargaData);
          }
        } else {
          await this.agregarCarga(particionData.id);
        }
      }

      console.log('✅ Particiones restauradas correctamente');
    },

    validarPaso2() {
      const particiones = $$('.particion-bloque');
      let esValido = true;
      let primerError = null;

      if (particiones.length === 0) {
        notificaciones.mostrar('Debes agregar al menos una partición', 'error');
        return false;
      }

      for (const particion of particiones) {
        const fecha = particion.querySelector('.input-fecha');
        if (!fecha.value) {
          this.marcarCampoError(fecha);
          if (!primerError) primerError = fecha;
          esValido = false;
        }

        const horaRecogida = particion.querySelector('.select-hora-recogida');
        const horaEntrega = particion.querySelector('.select-hora-entrega');

        if (!horaRecogida.value) {
          this.marcarCampoError(horaRecogida);
          if (!primerError) primerError = horaRecogida;
          esValido = false;
        }

        if (!horaEntrega.value) {
          this.marcarCampoError(horaEntrega);
          if (!primerError) primerError = horaEntrega;
          esValido = false;
        }

        if (horaRecogida.value && horaEntrega.value) {
          if (horaRecogida.value >= horaEntrega.value) {
            this.marcarCampoError(horaEntrega);
            if (!primerError) primerError = horaEntrega;
            notificaciones.mostrar('La hora de entrega debe ser posterior a la de recogida', 'error');
            esValido = false;
          }
        }

        const cargas = particion.querySelectorAll('.carga-item');
        if (cargas.length === 0) {
          notificaciones.mostrar('Cada partición debe tener al menos un producto', 'error');
          esValido = false;
          continue;
        }

        for (const carga of cargas) {
          const campos = [
            { selector: '.select-tipo-carga', mensaje: 'Selecciona una categoría' },
            { selector: '.select-variedad', mensaje: 'Selecciona un producto' },
            { selector: '.select-empaquetado', mensaje: 'Selecciona el tipo de empaque' }
          ];

          for (const campo of campos) {
            const elemento = carga.querySelector(campo.selector);
            if (!elemento || !elemento.value) {
              this.marcarCampoError(elemento);
              if (!primerError) primerError = elemento;
              esValido = false;
            }
          }

          const inputPeso = carga.querySelector('.input-peso');
          const peso = inputPeso ? parseFloat(inputPeso.value) || 0 : 0;
          if (peso <= 0) {
            if (inputPeso) this.marcarCampoError(inputPeso);
            if (!primerError) primerError = inputPeso;
            notificaciones.mostrar('El peso debe ser mayor a 0', 'error');
            esValido = false;
          }
        }

        const tipoSeleccionado = particion.querySelector('.tipo-transporte-card.border-blue-500');
        if (!tipoSeleccionado) {
          notificaciones.mostrar('Selecciona un tipo de transporte para cada partición', 'error');
          if (!primerError) primerError = particion.querySelector('.tipos-transporte-grid');
          esValido = false;
        }
      }

      if (!esValido && primerError) {
        primerError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => {
          if (primerError.focus) primerError.focus();
        }, 500);
      }

      return esValido;
    },

    marcarCampoError(campo) {
      if (!campo) return;
      campo.classList.add('border-red-500', 'ring-2', 'ring-red-200');

      campo.classList.add('campo-error');
      setTimeout(() => campo.classList.remove('campo-error'), 500);

      const removeError = () => {
        campo.classList.remove('border-red-500', 'ring-2', 'ring-red-200');
        campo.removeEventListener('change', removeError);
        campo.removeEventListener('input', removeError);
      };

      campo.addEventListener('change', removeError);
      campo.addEventListener('input', removeError);
    },

    guardarDatos() {
      $$('.particion-bloque').forEach(particionEl => {
        const particionId = particionEl.dataset.particionId;
        const particion = wizardState.data.particiones.find(p => p.id === particionId);

        if (particion) {
          particion.fecha = particionEl.querySelector('.input-fecha').value;
          particion.horaRecogida = particionEl.querySelector('.select-hora-recogida').value;
          particion.horaEntrega = particionEl.querySelector('.select-hora-entrega').value;

          particion.instruccionesRecogida = particionEl.querySelector('.input-instrucciones-recogida')?.value || '';
          particion.instruccionesEntrega = particionEl.querySelector('.input-instrucciones-entrega')?.value || '';

          const tipoCard = particionEl.querySelector('.tipo-transporte-card.border-blue-500');
          if (tipoCard) {
            particion.tipoTransporte = parseInt(tipoCard.dataset.tipoId);
          }

          this.actualizarDatosCarga(particionId);
        }
      });

      console.log('✅ Datos guardados:', wizardState.data);
    }
  };

// =====================================
// ✅ PASO 3: CONFIRMACIÓN Y CREACIÓN DE ENVÍO (CORREGIDO)
// =====================================

  const paso3Manager = {
    _iniciado: false,

    init() {
      console.log('🚀 Inicializando Paso 3...');
      this._iniciado = true;
      this.generarResumen();
      console.log('✅ Paso 3 inicializado');
    },

    generarResumen() {
      // Ubicaciones
      $('#resumen-origen').textContent = wizardState.data.origen?.name || 'No especificado';
      $('#resumen-destino').textContent = wizardState.data.destino?.name || 'No especificado';

      const contenedor = $('#resumen-particiones-final');
      contenedor.innerHTML = '';

      let totalParticiones = 0;
      let totalPeso = 0;
      let totalProductos = 0;

      wizardState.data.particiones.forEach((particion, index) => {
        totalParticiones++;

        const card = document.createElement('div');
        card.className = 'bg-white rounded-xl shadow-sm p-6';

        let pesoParticion = 0;
        let productosParticion = 0;

        particion.cargas?.forEach(carga => {
          if (carga.tipo && carga.variedad && carga.peso > 0) {
            const pesoUnidad = parseFloat(carga.peso) || 0;
            const cantidad = parseInt(carga.cantidad) || 0;
            const pesoTotalCarga = pesoUnidad * cantidad;

            pesoParticion += pesoTotalCarga;
            productosParticion += cantidad;
          }
        });

        totalPeso += pesoParticion;
        totalProductos += productosParticion;

        const tipoTransporte = paso2Manager.tiposTransporteCache?.find(t => t.id === particion.tipoTransporte);

        card.innerHTML = `
          <div class="flex items-start justify-between mb-4">
            <h4 class="text-lg font-semibold flex items-center gap-2">
              <span class="material-symbols-rounded text-purple-600">package_2</span>
              Partición ${index + 1}
            </h4>
            <span class="text-sm text-gray-500">${particion.fecha || 'Sin fecha'}</span>
          </div>

          <div class="grid md:grid-cols-2 gap-4 mb-4">
            <div class="space-y-2">
              <p class="text-sm text-gray-600">
                <span class="font-medium">Horario:</span> ${particion.horaRecogida || '-'} → ${particion.horaEntrega || '-'}
              </p>
              <p class="text-sm text-gray-600">
                <span class="font-medium">Tipo transporte:</span> ${tipoTransporte?.nombre || '-'}
              </p>
            </div>
            <div class="space-y-2">
              <p class="text-sm text-gray-600">
                <span class="font-medium">Estado:</span> <span class="text-yellow-600">Pendiente de asignación</span>
              </p>
              <p class="text-sm text-gray-600">
                <span class="font-medium">Productos:</span> ${productosParticion} unidades
              </p>
            </div>
          </div>

          <div class="border-t pt-4">
            <p class="text-sm font-medium text-gray-700 mb-2">Productos:</p>
            <ul class="text-sm text-gray-600 space-y-1">
              ${particion.cargas?.map(carga => {
          if (carga.tipo && carga.variedad) {
            const pesoUnidad = parseFloat(carga.peso) || 0;
            const cantidad = parseInt(carga.cantidad) || 0;
            const pesoTotal = pesoUnidad * cantidad;
            return `<li>• ${cantidad} unidades de ${carga.variedad} (${pesoUnidad}kg c/u = ${pesoTotal.toFixed(1)}kg total)</li>`;
          }
          return '';
        }).join('') || '<li>Sin productos</li>'}
            </ul>
            <p class="mt-3 font-semibold text-gray-800">
              Peso total: ${pesoParticion.toFixed(1)} kg
            </p>
          </div>

          ${particion.instruccionesRecogida || particion.instruccionesEntrega ? `
            <div class="mt-4 p-3 bg-yellow-50 rounded-lg">
              <p class="text-xs font-medium text-yellow-800 mb-1">Instrucciones especiales:</p>
              ${particion.instruccionesRecogida ? `<p class="text-xs text-yellow-700">Recogida: ${particion.instruccionesRecogida}</p>` : ''}
              ${particion.instruccionesEntrega ? `<p class="text-xs text-yellow-700">Entrega: ${particion.instruccionesEntrega}</p>` : ''}
            </div>
          ` : ''}
        `;

        contenedor.appendChild(card);
      });

      $('#total-particiones').textContent = totalParticiones;
      $('#total-peso').textContent = `${totalPeso.toFixed(1)} kg`;
      $('#total-productos').textContent = totalProductos;
    },

    // 🔧 FUNCIÓN PRINCIPAL CORREGIDA
    async crearEnvio() {
      const btnConfirmar = $('#btn-confirmar-envio');

      btnConfirmar.disabled = true;
      btnConfirmar.innerHTML = `
        <span class="material-symbols-rounded animate-spin">sync</span>
        <span>Enviando solicitud...</span>
      `;

      try {
        let datosEnvio;

        // 🔧 SOLUCIÓN PRINCIPAL: Si tenemos ID de ubicación guardada, usar directamente
        if (idUbicacion) {
          console.log('📍 Usando ubicación guardada existente:', idUbicacion);

          datosEnvio = {
            id_ubicacion_mongo: idUbicacion,
            particiones: wizardState.data.particiones.map(particion => ({
              id_tipo_transporte: particion.tipoTransporte,
              cargas: particion.cargas.filter(c => c.tipo && c.variedad && c.peso > 0).map(carga => ({
                tipo: carga.tipo,
                variedad: carga.variedad,
                cantidad: parseInt(carga.cantidad) || 0,
                peso: parseFloat(carga.peso) || 0,
                empaquetado: carga.empaquetado || ''
              })),
              recogidaEntrega: {
                fecha_recogida: particion.fecha,
                hora_recogida: particion.horaRecogida,
                hora_entrega: particion.horaEntrega,
                instrucciones_recogida: particion.instruccionesRecogida || '',
                instrucciones_entrega: particion.instruccionesEntrega || ''
              }
            }))
          };

        } else if (wizardState.data.origen && wizardState.data.destino) {
          // 🔧 FIX CRÍTICO: Crear ubicación temporal INCLUYENDO la ruta GeoJSON
          console.log('📍 Creando ubicación temporal con ruta desde el mapa...');

          try {
            const token = localStorage.getItem('token');

            // ✅ SOLUCIÓN: Incluir rutaGeoJSON en la ubicación temporal
            const ubicacionData = {
              nombreOrigen: wizardState.data.origen.name,
              coordenadasOrigen: wizardState.data.origen.coords,
              nombreDestino: wizardState.data.destino.name,
              coordenadasDestino: wizardState.data.destino.coords,
              // 🔧 FIX PRINCIPAL: ¡Incluir la ruta!
              rutaGeoJSON: wizardState.data.ruta || null
            };

            console.log('📤 Creando ubicación con datos completos:', ubicacionData);

            const ubicacionResponse = await fetch(buildUrl('/ubicaciones'), {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(ubicacionData)
            });

            if (ubicacionResponse.ok) {
              const ubicacionCreada = await ubicacionResponse.json();
              console.log('✅ Ubicación temporal creada exitosamente:', ubicacionCreada);

              // Usar la ubicación recién creada
              datosEnvio = {
                id_ubicacion_mongo: ubicacionCreada._id || ubicacionCreada.id,
                particiones: wizardState.data.particiones.map(particion => ({
                  id_tipo_transporte: particion.tipoTransporte,
                  cargas: particion.cargas.filter(c => c.tipo && c.variedad && c.peso > 0).map(carga => ({
                    tipo: carga.tipo,
                    variedad: carga.variedad,
                    cantidad: parseInt(carga.cantidad) || 0,
                    peso: parseFloat(carga.peso) || 0,
                    empaquetado: carga.empaquetado || ''
                  })),
                  recogidaEntrega: {
                    fecha_recogida: particion.fecha,
                    hora_recogida: particion.horaRecogida,
                    hora_entrega: particion.horaEntrega,
                    instrucciones_recogida: particion.instruccionesRecogida || '',
                    instrucciones_entrega: particion.instruccionesEntrega || ''
                  }
                }))
              };

            } else {
              throw new Error('No se pudo crear la ubicación temporal');
            }
          } catch (ubicacionError) {
            console.error('❌ Error creando ubicación temporal:', ubicacionError);
            throw new Error('No se pudo guardar la ubicación. Intenta crear una ruta primero.');
          }
        } else {
          throw new Error('Debes seleccionar una ruta o marcar ubicaciones en el mapa');
        }

        console.log('📤 Enviando datos de envío:', datosEnvio);

        // Crear el envío usando el endpoint del cliente
        const token = localStorage.getItem('token');
        const response = await fetch(buildUrl('/envios/'), {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(datosEnvio)
        });

        const resultado = await response.json();

        if (response.ok) {
          console.log('✅ Envío creado exitosamente:', resultado);

          // 🔧 NUEVO FLUJO: Mostrar confirmación directamente con nota de guardado automático
          this.mostrarModalConfirmacion(datosEnvio, !idUbicacion);

        } else {
          throw new Error(resultado.error || 'Error al crear el envío');
        }

      } catch (error) {
        console.error('❌ Error:', error);
        notificaciones.mostrar(error.message || 'Error al crear el envío', 'error');

        btnConfirmar.disabled = false;
        btnConfirmar.innerHTML = `
          <span class="material-symbols-rounded">send</span>
          <span>Enviar Solicitud</span>
        `;
      }
    },

    // 🔧 FUNCIÓN DE CONFIRMACIÓN MEJORADA
    mostrarModalConfirmacion(datosEnvio, mostrarNotaGuardado = false) {
      const modal = $('#modal-confirmacion-envio');
      const modalContent = $('#modal-content-confirmacion');

      const primeraParticion = datosEnvio.particiones[0];
      const origen = wizardState.data.origen?.name || 'Origen seleccionado';
      const destino = wizardState.data.destino?.name || 'Destino seleccionado';

      $('#texto-origen-modal').textContent = `Recogida en ${origen}`;
      $('#texto-destino-modal').textContent = `Entrega en ${destino}`;
      $('#texto-hora-recogida-modal').textContent =
          `Fecha: ${primeraParticion.recogidaEntrega.fecha_recogida} — ${primeraParticion.recogidaEntrega.hora_recogida}`;
      $('#texto-hora-entrega-modal').textContent =
          `Fecha: ${primeraParticion.recogidaEntrega.fecha_recogida} — ${primeraParticion.recogidaEntrega.hora_entrega}`;

      // 🔧 AGREGAR NOTA DE GUARDADO AUTOMÁTICO SI ES NECESARIO
      const contenidoModal = modalContent.querySelector('.flex.flex-col.items-center');

      // Remover nota anterior si existe
      const notaAnterior = contenidoModal.querySelector('.nota-guardado-automatico');
      if (notaAnterior) {
        notaAnterior.remove();
      }

      // Agregar nueva nota si corresponde
      if (mostrarNotaGuardado) {
        const notaGuardado = document.createElement('div');
        notaGuardado.className = 'nota-guardado-automatico w-full bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4';
        notaGuardado.innerHTML = `
          <div class="flex items-center gap-2">
            <span class="material-symbols-rounded text-blue-600 text-sm">bookmark_added</span>
            <p class="text-xs text-blue-800">
              <strong>Nota:</strong> La dirección ha sido guardada automáticamente para futuros envíos.
            </p>
          </div>
        `;

        // Insertar antes de los botones
        const botonesContainer = contenidoModal.querySelector('.flex.space-x-4');
        contenidoModal.insertBefore(notaGuardado, botonesContainer);
      }

      modal.classList.remove('hidden');
      modal.classList.add('flex');

      setTimeout(() => {
        modalContent.classList.remove('scale-95', 'opacity-0');
        modalContent.classList.add('scale-100', 'opacity-100');

        const checkIcon = modal.querySelector('.material-symbols-rounded');
        if (checkIcon) {
          checkIcon.classList.add('checkmark-animated');
        }
      }, 50);

      $('#btn-volver-envios-modal').onclick = () => {
        if (typeof cargarVista !== 'undefined') {
          cargarVista('envios');
        } else {
          window.location.href = '/envios';
        }
      };

      $('#btn-nuevo-envio-modal').onclick = () => {
        window.location.reload();
      };
    }
  };

// =====================================
// 🎨 ESTILOS CSS DINÁMICOS
// =====================================

  function agregarEstilosTransicion() {
    if ($('#wizard-styles')) return;

    const estilos = `
      <style id="wizard-styles">
        .section-content {
          display: none;
          opacity: 0;
          transform: translateY(20px);
        }

        .section-content.active {
          display: block;
          opacity: 1;
          transform: translateY(0);
          animation: fadeInUp 0.5s ease-out;
        }

        .section-content.fade-out {
          animation: fadeOutDown 0.3s ease-out;
        }

        .section-content.fade-in {
          animation: fadeInUp 0.3s ease-out;
        }

        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes fadeOutDown {
          from { opacity: 1; transform: translateY(0); }
          to { opacity: 0; transform: translateY(20px); }
        }

        .step-indicator {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .step-indicator.active {
          transform: scale(1.1);
          box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1);
        }

        .step-indicator.completed {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        }

        .progress-line {
          position: relative;
          background: #e5e7eb;
          overflow: hidden;
          transition: all 0.5s ease;
        }

        .progress-line.active {
          background: linear-gradient(90deg, 
            transparent 0%, 
            rgba(59, 130, 246, 0.3) 20%, 
            #3b82f6 50%, 
            rgba(59, 130, 246, 0.3) 80%, 
            transparent 100%);
          background-size: 200% 100%;
          animation: progressFlow 3s linear infinite;
        }

        .progress-line.completed {
          background: #10b981;
        }

        @keyframes progressFlow {
          0% { background-position: 200% center; }
          100% { background-position: -200% center; }
        }

        .save-indicator {
          opacity: 0;
          transform: translateY(20px);
          transition: all 0.3s ease;
          pointer-events: none;
        }

        .save-indicator.show {
          opacity: 1;
          transform: translateY(0);
        }

        .campo-error {
          animation: shake 0.5s ease-in-out;
        }

        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }

        .carga-item {
          transition: all 0.3s ease;
        }

        .carga-item:hover .btn-eliminar-carga {
          opacity: 1;
          visibility: visible;
        }

        .tipo-transporte-card {
          transition: all 0.2s ease;
        }

        .tipo-transporte-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .tipo-transporte-card.border-blue-500 {
          transform: scale(1.02);
        }

        @keyframes checkmarkScale {
          0% { transform: scale(0); opacity: 0; }
          50% { transform: scale(1.2); }
          100% { transform: scale(1); opacity: 1; }
        }

        .checkmark-animated {
          animation: checkmarkScale 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          animation-delay: 0.2s;
          animation-fill-mode: both;
        }

        /* Marcadores de mapa con pulso */
        .pulse-marker {
          animation: markerPulse 2s infinite;
        }
        @keyframes markerPulse {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
          70% { box-shadow: 0 0 0 10px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }

        .pulse-marker-red {
          animation: markerPulseRed 2s infinite;
        }
        @keyframes markerPulseRed {
          0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
          70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
          100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }

        /* Animación de trazado de ruta */
        .animated-route {
          stroke-dasharray: 1000;
          stroke-dashoffset: 1000;
          animation: drawRoute 3s ease-out forwards;
        }
        @keyframes drawRoute {
          to { stroke-dashoffset: 0; }
        }
      </style>
    `;

    const styleEl = document.createElement('div');
    styleEl.innerHTML = estilos;
    document.head.appendChild(styleEl);
  }

// =====================================
// 🚀 INICIALIZACIÓN PRINCIPAL
// =====================================

  async function inicializar() {
    try {
      console.log('🚀 Iniciando aplicación cliente...');

      // Agregar estilos
      agregarEstilosTransicion();

      // Cargar Leaflet CSS si no está ya cargado
      if (!document.querySelector('link[href*="leaflet"]')) {
        const leafletCss = document.createElement('link');
        leafletCss.rel = 'stylesheet';
        leafletCss.href = 'https://unpkg.com/leaflet/dist/leaflet.css';
        document.head.appendChild(leafletCss);
      }

      // Cargar direcciones guardadas
      await cargarDireccionesGuardadas();

      // Configurar direcciones
      configurarDirecciones();

      // Cargar script de Leaflet
      const leafletScript = document.createElement('script');
      leafletScript.src = "https://unpkg.com/leaflet/dist/leaflet.js";
      leafletScript.onload = iniciarMapa;
      document.head.appendChild(leafletScript);

      // Inicializar sistema de gestión de pasos
      await gestionPasos.inicializar();

      console.log('✅ Aplicación cliente inicializada correctamente');

    } catch (error) {
      console.error('❌ Error al inicializar aplicación:', error);
      notificaciones.mostrar('Error al inicializar la aplicación', 'error');
    }
  }

// =====================================
// 🌐 EXPORTAR FUNCIONES GLOBALES
// =====================================

  window.gestionPasos = gestionPasos;
  window.wizardState = wizardState;
  window.notificaciones = notificaciones;

// Inicializar cuando el DOM esté listo
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
  } else {
    inicializar();
  }

})();
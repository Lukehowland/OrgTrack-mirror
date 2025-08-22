(function () {
  'use strict';

  // =====================================
  // 🔧 FIX MAP-VISIBILITY · helper global
  // =====================================

  // Función mejorada para asegurar visibilidad del mapa
  function ensureMapVisible() {
    if (!window.__wizardMap) return;

    console.log('🔧 Asegurando visibilidad del mapa...');

    // Ejecutamos con tiempos más espaciados para evitar conflictos
    const timeouts = [100, 400, 1000];

    timeouts.forEach((ms, index) => {
      setTimeout(() => {
        try {
          if (window.__wizardMap) {
            window.__wizardMap.invalidateSize();
            console.log(`✅ invalidateSize ejecutado (${ms}ms)`);

            // Solo ejecutar fitMapToSavedMarkers en el último timeout y si hay datos válidos
            if (index === timeouts.length - 1) {
              setTimeout(() => {
                fitMapToSavedMarkersWithValidation();
              }, 200);
            }
          }
        } catch (error) {
          console.error(`❌ Error en ensureMapVisible (${ms}ms):`, error);
        }
      }, ms);
    });
  }

  // 🔧 VERSIÓN MINIMALISTA - Solo eliminar error de consola
  function fitMapToSavedMarkersWithValidation() {
    const map = window.__wizardMap;
    if (!map) return;

    const currentStep = gestionPasos?.pasoActual || wizardState.data?.currentStep || 1;
    const o = wizardState.data?.origen?.coords;
    const d = wizardState.data?.destino?.coords;

    // Validación simple pero efectiva
    const isValid = (coord) => coord && Array.isArray(coord) && !coord.some(isNaN);

    const origenValido = isValid(o);
    const destinoValido = isValid(d);

    const opts = {
      duration: currentStep > 1 ? 1.5 : 1.2,
      easeLinearity: 0.25,
      padding: [60, 60]
    };

    try {
      if (origenValido && destinoValido) {
        // 🔧 FIX: Usar setView en lugar de flyToBounds para evitar el error
        const bounds = L.latLngBounds([o, d]);
        const center = bounds.getCenter();
        const zoom = map.getBoundsZoom(bounds) - 1; // -1 para dar más espacio
        map.flyTo([center.lat, center.lng], zoom, opts);

      } else if (origenValido) {
        map.flyTo(o, currentStep > 1 ? 13 : 14, opts);
      } else if (destinoValido) {
        map.flyTo(d, currentStep > 1 ? 13 : 14, opts);
      } else {
        map.flyTo([-17.7833, -63.1821], 12, opts);
      }
    } catch (error) {
      // Fallback silencioso - sin logs para no llenar consola
      map.setView([-17.7833, -63.1821], 12);
    }
  }

  // =====================================
  // 🔧 UTILIDADES Y CONFIGURACIÓN
  // =====================================

  // Obtener ID del cliente desde la URL
  function obtenerIdClienteDeURL() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('id');
  }

  // =====================================
  // 👤 SISTEMA DE PROGRESO POR USUARIO
  // =====================================

  const userProgressManager = {
    clienteActual: null,

    // Inicializar con el cliente actual
    init() {
      this.clienteActual = obtenerIdClienteDeURL();
      if (!this.clienteActual) {
        console.error('No se encontró ID de cliente en la URL');
        return false;
      }
      console.log(`📋 Iniciando wizard para cliente: ${this.clienteActual}`);
      return true;
    },

    // Generar clave única para el cliente
    getStorageKey() {
      return `wizardProgress_cliente_${this.clienteActual}`;
    },

    // Verificar si existe progreso previo
    hasExistingProgress() {
      const key = this.getStorageKey();
      const progress = localStorage.getItem(key);
      return progress !== null;
    },

    // Obtener progreso guardado
    getProgress() {
      const key = this.getStorageKey();
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : null;
    },

    // Guardar progreso del cliente
    saveProgress(data) {
      const key = this.getStorageKey();
      const progressData = {
        ...data,
        clienteId: this.clienteActual,
        timestamp: new Date().toISOString(),
        version: '1.1'
      };

      localStorage.setItem(key, JSON.stringify(progressData));
      console.log(`💾 Progreso guardado para cliente ${this.clienteActual}`);
      return progressData;
    },

    // Limpiar progreso del cliente
    clearProgress() {
      const key = this.getStorageKey();
      localStorage.removeItem(key);
      console.log(`🗑️ Progreso eliminado para cliente ${this.clienteActual}`);
    },

    // Obtener información del cliente para mostrar en el modal
    async getClientInfo() {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(buildUrl(`/usuarios/${this.clienteActual}`), {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.ok) {
          return await res.json();
        }
      } catch (error) {
        console.error('Error al obtener info del cliente:', error);
      }

      return { nombre: 'Cliente', apellido: `#${this.clienteActual}` };
    }
  };

  // =====================================
  // 📋 MODAL DE CONFIRMACIÓN DE PROGRESO
  // =====================================

  const progressModal = {
    // Crear y mostrar modal
    async show() {
      const clientInfo = await userProgressManager.getClientInfo();
      const progress = userProgressManager.getProgress();

      if (!progress) return Promise.resolve('new');

      // Determinar el paso actual del progreso
      const currentStep = this.determineProgressStep(progress);
      const stepNames = ['Ubicaciones', 'Datos del envío', 'Transportista', 'Confirmación'];

      return new Promise((resolve) => {
        // Crear overlay
        const overlay = document.createElement('div');
        overlay.id = 'progress-modal-overlay';
        overlay.className = 'fixed inset-0 bg-black bg-opacity-50 z-[10000] flex items-center justify-center p-4 modal-overlay';
        overlay.style.backdropFilter = 'blur(4px)';

        // Crear modal
        const modal = document.createElement('div');
        modal.className = 'modal-content bg-white rounded-2xl shadow-2xl max-w-md w-full transform transition-all duration-300';

        modal.innerHTML = `
          <div class="p-6">
            <!-- Header -->
            <div class="text-center mb-6">
              <div class="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span class="material-symbols-rounded text-blue-600 text-2xl">history</span>
              </div>
              <h3 class="text-xl font-bold text-gray-900 mb-2">Envío incompleto encontrado</h3>
              <p class="text-gray-600 text-sm">
                Se encontró un envío incompleto para <strong>${clientInfo.nombre} ${clientInfo.apellido}</strong>
              </p>
            </div>

            <!-- Progress info -->
            <div class="bg-gray-50 rounded-lg p-4 mb-6">
              <div class="flex items-center gap-3 mb-3">
                <span class="material-symbols-rounded text-blue-600">schedule</span>
                <div>
                  <p class="text-sm font-medium text-gray-900">Último avance</p>
                  <p class="text-xs text-gray-500">${this.formatDate(progress.timestamp)}</p>
                </div>
              </div>

              <div class="flex items-center gap-3">
                <span class="material-symbols-rounded text-green-600">location_on</span>
                <div>
                  <p class="text-sm font-medium text-gray-900">Progreso: Paso ${currentStep} de 4</p>
                  <p class="text-xs text-gray-500">${stepNames[currentStep - 1]}</p>
                </div>
              </div>

              ${progress.origen ? `
                <div class="mt-3 p-3 bg-white rounded border">
                  <p class="text-xs text-gray-500 mb-1">Origen configurado:</p>
                  <p class="text-sm font-medium text-gray-900">${progress.origen.name}</p>
                </div>
              ` : ''}

              ${progress.destino ? `
                <div class="mt-2 p-3 bg-white rounded border">
                  <p class="text-xs text-gray-500 mb-1">Destino configurado:</p>
                  <p class="text-sm font-medium text-gray-900">${progress.destino.name}</p>
                </div>
              ` : ''}
            </div>

            <!-- Actions -->
            <div class="flex flex-col gap-3">
              <button id="btn-restore-progress" class="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition duration-200 flex items-center justify-center gap-2">
                <span class="material-symbols-rounded">restore</span>
                Continuar envío anterior
              </button>

              <button id="btn-new-progress" class="w-full py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition duration-200 flex items-center justify-center gap-2">
                <span class="material-symbols-rounded">add</span>
                Crear envío nuevo
              </button>
            </div>

            <p class="text-xs text-gray-500 text-center mt-4">
              Si creas un envío nuevo, se perderá el progreso anterior
            </p>
          </div>
        `;

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        // Event listeners
        const btnRestore = modal.querySelector('#btn-restore-progress');
        const btnNew = modal.querySelector('#btn-new-progress');

        btnRestore.addEventListener('click', () => {
          this.closeModal(overlay);
          resolve('restore');
        });

        btnNew.addEventListener('click', () => {
          this.closeModal(overlay);
          resolve('new');
        });

        // Cerrar con ESC
        const handleEsc = (e) => {
          if (e.key === 'Escape') {
            this.closeModal(overlay);
            document.removeEventListener('keydown', handleEsc);
            resolve('new');
          }
        };
        document.addEventListener('keydown', handleEsc);
      });
    },

    // Cerrar modal con animación
    closeModal(overlay) {
      const modal = overlay.querySelector('.modal-content');
      modal.style.transform = 'scale(0.95)';
      modal.style.opacity = '0';

      setTimeout(() => {
        overlay.remove();
      }, 300);
    },

    // Determinar paso actual basado en el progreso
    determineProgressStep(progress) {
      if (progress.currentStep) return progress.currentStep;
      if (progress.particiones?.length) return 4;
      if (progress.ruta) return 3;
      if (progress.destino) return 2;
      if (progress.origen) return 1;
      return 1;
    },

    // Formatear fecha
    formatDate(timestamp) {
      const date = new Date(timestamp);
      const now = new Date();
      const diff = now - date;

      if (diff < 60000) return 'Hace un momento';
      if (diff < 3600000) return `Hace ${Math.floor(diff / 60000)} minutos`;
      if (diff < 86400000) return `Hace ${Math.floor(diff / 3600000)} horas`;

      return date.toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  // =====================================
  // 🗂️ ESTADO GLOBAL DEL WIZARD
  // =====================================

  const wizardState = {
    currentStep: 1,
    totalSteps: 4,
    data: null,
    clienteId: null,

    // Inicializar con gestión por usuario
    async init() {
      // Inicializar manager de progreso
      if (!userProgressManager.init()) {
        console.error('No se pudo inicializar el sistema de progreso');
        return;
      }

      this.clienteId = userProgressManager.clienteActual;

      // Verificar si existe progreso previo
      if (userProgressManager.hasExistingProgress()) {
        const decision = await progressModal.show();

        if (decision === 'restore') {
          // Restaurar progreso previo
          this.data = userProgressManager.getProgress();
          this.showRestoreNotification();
        } else {
          // Crear nuevo envío
          userProgressManager.clearProgress();
          this.data = this.getEmptyData();
          this.showNewEnvioNotification();
        }
      } else {
        // No hay progreso previo, inicializar vacío
        this.data = this.getEmptyData();
      }
    },

    // Datos vacíos iniciales
    getEmptyData() {
      return {
        clienteId: this.clienteId,
        currentStep: 1,
        origen: null,
        destino: null,
        ruta: null,
        particiones: []
      };
    },

    // Guardar progreso específico del cliente
    saveProgress() {
      userProgressManager.saveProgress({
        ...this.data,
        currentStep: gestionPasos?.pasoActual ?? this.data.currentStep ?? 1
      });
      this.showSaveIndicator();
    },

    // Cargar progreso específico del cliente
    loadProgress() {
      return userProgressManager.getProgress();
    },

    // Limpiar progreso específico del cliente
    clearProgress() {
      userProgressManager.clearProgress();
      this.data = this.getEmptyData();
    },

    // Notificaciones específicas
    showRestoreNotification() {
      if (window.notificaciones) {
        window.notificaciones.mostrar(
            `Progreso restaurado para el cliente`,
            "exito",
            5000
        );
      }
    },

    showNewEnvioNotification() {
      if (window.notificaciones) {
        window.notificaciones.mostrar(
            `Nuevo envío iniciado`,
            "primario",
            3000
        );
      }
    },

    // Mostrar indicador de guardado
    showSaveIndicator() {
      const indicator = document.querySelector('.save-indicator');
      if (indicator) {
        indicator.classList.add('show');
        setTimeout(() => indicator.classList.remove('show'), 2000);
      }
    }
  };

  // =====================================
  // 📋 SISTEMA DE GESTIÓN DE PASOS
  // =====================================

  const gestionPasos = {
    pasoActual: 1,
    totalPasos: 4,
    _necesitaActualizarPaso3: false,
    _necesitaActualizarPaso4: false,

    // Inicializar la gestión de pasos
    async inicializar() {
      // Inicializar estado global con el nuevo sistema
      await wizardState.init();

      // Si hay datos restaurados, determinar el paso actual
      if (wizardState.data?.currentStep) {
        this.pasoActual = wizardState.data.currentStep;
      } else if (wizardState.data) {
        this.pasoActual = this.determineCurrentStep(wizardState.data);
      }

      // Si el paso actual es 2 (o mayor) inicializamos ya el manager
      if (this.pasoActual >= 2 && !paso2Manager._iniciado) {
        await paso2Manager.init();
      }
      if (this.pasoActual >= 3 && !paso3Manager._iniciado) {
        await paso3Manager.init();
      }
      if (this.pasoActual >= 4 && !paso4Manager._iniciado) {
        await paso4Manager.init();
      }

      // Ocultar todos los pasos excepto el actual
      document.querySelectorAll('.section-content').forEach((seccion, index) => {
        // Primero remover TODAS las clases de animación y active
        seccion.classList.remove('active', 'fade-in', 'fade-out');

        // Luego activar solo el paso actual
        if (index === this.pasoActual - 1) {
          seccion.classList.add('active');
        }
      });

      // Activar el paso actual en la barra de progreso
      this.actualizarBarraProgreso(this.pasoActual);

      // 🚨 FIX: Solo asignar eventos básicos si los managers no están configurados
      this.asignarEventosBasicos();

      // Crear indicador de guardado
      this.createSaveIndicator();

      console.log(`🚀 Wizard inicializado en paso ${this.pasoActual} para cliente ${wizardState.clienteId}`);
    },

    // Determinar paso actual basado en datos
    determineCurrentStep(data) {
      if (data.particiones && data.particiones.length > 0) return 4;
      if (data.ruta) return 3;
      if (data.destino && data.origen) return 2;
      if (data.origen) return 2;
      return 1;
    },

    // Crear indicador de guardado mejorado
    createSaveIndicator() {
      if (document.querySelector('.save-indicator')) return;

      const saveIndicator = document.createElement('div');
      saveIndicator.className = 'save-indicator fixed bottom-8 right-8 bg-white rounded-full shadow-lg px-6 py-3 flex items-center gap-2 z-50';
      saveIndicator.innerHTML = `
        <span class="material-symbols-rounded text-green-500">check_circle</span>
        <div>
          <span class="text-sm font-medium">Progreso guardado</span>
          <div class="text-xs text-gray-500">Cliente #${wizardState.clienteId}</div>
        </div>
      `;
      document.body.appendChild(saveIndicator);
    },

    // Avanzar al siguiente paso
    avanzar() {
      if (this.pasoActual < this.totalPasos) {
        if (this.validarPasoActual()) {
          this.cambiarPaso(this.pasoActual + 1);
        }
      }
    },

    // Retroceder al paso anterior
    retroceder() {
      if (this.pasoActual > 1) {
        this.cambiarPaso(this.pasoActual - 1);
      }
    },

    // Cambiar paso
    cambiarPaso(numeroPaso) {
      if (numeroPaso < 1 || numeroPaso > this.totalPasos) return;

      // Ocultar paso actual con animación
      const pasoActualEl = document.getElementById(`paso-${this.pasoActual}`);
      if (pasoActualEl) {
        pasoActualEl.classList.add('fade-out');
        setTimeout(() => {
          pasoActualEl.classList.remove('active', 'fade-out');
        }, 300);
      }

      // Mostrar nuevo paso con animación
      setTimeout(() => {
        const nuevoPasoEl = document.getElementById(`paso-${numeroPaso}`);
        if (nuevoPasoEl) {
          nuevoPasoEl.classList.add('active', 'fade-in');
          setTimeout(() => {
            nuevoPasoEl.classList.remove('fade-in');
          }, 300);
        }

        if (numeroPaso === 1) ensureMapVisible();

        // Inicializar paso 2 si es necesario
        if (numeroPaso === 2 && !paso2Manager._iniciado) {
          paso2Manager.init();
        }
        if (numeroPaso === 3 && !paso3Manager._iniciado) {
          paso3Manager.init();
        }

        if (numeroPaso === 4 && !paso4Manager._iniciado) {
          paso4Manager.init();
        }
      }, 320);

      // Actualizar paso actual
      this.pasoActual = numeroPaso;
      wizardState.data.currentStep = numeroPaso;
      wizardState.saveProgress();

      if (numeroPaso === 2 && (paso3Manager._iniciado || paso4Manager._iniciado)) {
        // Si volvemos al paso 2 y ya habíamos estado en paso 3 o 4,
        // marcar que necesitamos actualizar
        this._necesitaActualizarPaso3 = true;
        this._necesitaActualizarPaso4 = true;
      } else if (numeroPaso === 3 && this._necesitaActualizarPaso3) {
        // Regenerar paso 3 si hay cambios del paso 2
        setTimeout(async () => {
          await paso3Manager.crearCardsAsignacion();
          this._necesitaActualizarPaso3 = false;
        }, 500);
      } else if (numeroPaso === 4 && (this._necesitaActualizarPaso4 || this._necesitaActualizarPaso3)) {
        // Regenerar paso 4 si hay cambios
        setTimeout(() => {
          paso4Manager.generarResumen();
          this._necesitaActualizarPaso4 = false;
        }, 500);
      }

      // Actualizar barra de progreso
      this.actualizarBarraProgreso(numeroPaso);

      // Scroll suave al inicio
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    },

    // Actualizar visualmente la barra de progreso
    actualizarBarraProgreso(pasoActivo) {
      // Actualizar todos los pasos
      for (let i = 1; i <= this.totalPasos; i++) {
        const indicador = document.getElementById(`paso-${i}-indicador`);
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
          const iconos = ['location_on', 'inventory_2', 'local_shipping', 'check_circle'];
          indicador.innerHTML = `<span class="material-symbols-rounded">${iconos[i-1]}</span>`;
          if (texto) texto.className = 'text-sm font-medium text-blue-600';
          if (subtexto) subtexto.className = 'text-xs text-gray-500 mt-1';
        } else {
          // Paso pendiente
          indicador.className = 'step-indicator w-14 h-14 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center mb-2 transition-all duration-300';
          const iconos = ['location_on', 'inventory_2', 'local_shipping', 'check_circle'];
          indicador.innerHTML = `<span class="material-symbols-rounded">${iconos[i-1]}</span>`;
          if (texto) texto.className = 'text-sm font-medium text-gray-500';
          if (subtexto) subtexto.className = 'text-xs text-gray-400 mt-1';
        }
      }

      for (let i = 1; i < this.totalPasos; i++) {
        const linea = document.getElementById(`linea-${i}-${i+1}`);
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

    // Validar el paso actual antes de avanzar
    validarPasoActual() {
      switch (this.pasoActual) {
        case 1: // Origen y Destino
          if (!wizardState.data.origen) {
            this.showValidationError("Debes seleccionar un punto de origen");
            return false;
          }

          if (!wizardState.data.destino) {
            this.showValidationError("Debes seleccionar un punto de destino");
            return false;
          }

          if (!wizardState.data.ruta) {
            this.showValidationError("Debes trazar una ruta entre origen y destino");
            return false;
          }

          // Guardar progreso antes de avanzar
          wizardState.saveProgress();
          this.showSuccessMessage("¡Excelente! Continuemos con los datos del envío");
          return true;

        case 2: // Datos del envío
          return paso2Manager.validarPaso2();

        case 3: // Transportista
          return paso3Manager.validarPaso3();

        default:
          return true;
      }
    },

    // Funciones de mensajes
    showValidationError(message) {
      if (window.notificaciones) {
        notificaciones.mostrar(message, "error");
      }
    },

    showSuccessMessage(message) {
      if (window.notificaciones) {
        notificaciones.mostrar(message, "exito");
      }
    },

    showInfoMessage(message) {
      if (window.notificaciones) {
        notificaciones.mostrar(message, "info");
      }
    },

    // 🚨 FIX: Solo eventos básicos para paso 1 y botón confirmar
    asignarEventosBasicos() {
      // Siempre asignar evento al botón del paso 1 (el mapa no tiene manager propio)
      const btnPaso1 = document.getElementById('btn-siguiente-paso-1');
      if (btnPaso1) {
        btnPaso1.addEventListener('click', () => this.avanzar());
      }

      // Botón confirmar (paso 4) - siempre necesario
      const btnConfirmar = document.getElementById('btn-confirmar-envio');
      if (btnConfirmar && !paso4Manager._iniciado) {
        btnConfirmar.addEventListener('click', () => {
          notificaciones.mostrar("Funcionalidad de confirmación en desarrollo", "info");
        });
      }

      // Botones de retroceso - solo los básicos
      document.getElementById('btn-volver-paso-1')?.addEventListener('click', () => this.retroceder());

      // Botón cancelar (paso 1) - volver a la vista de clientes y envíos
      const btnCancelarPaso1 = document.getElementById('btn-cancelar-paso-1');
      if (btnCancelarPaso1 && !btnCancelarPaso1.dataset.eventAdded) {
        btnCancelarPaso1.addEventListener('click', () => {
          if (typeof cargarVista === 'function') {
            // Si la función SPA existe, úsala
            cargarVista('clientes_y_envios');
          } else {
            // Fallback: navegar una página atrás
            window.history.back();
          }
        });
        // Marcar para evitar duplicar oyentes si se re‑inyecta la vista
        btnCancelarPaso1.dataset.eventAdded = 'true';
      }

    }
  };

  // =====================================
  // 🎨 ESTILOS CSS DINÁMICOS
  // =====================================

  function agregarEstilosTransicion() {
    const estilos = `
      <style id="wizard-styles">
        /* Transiciones de contenido mejoradas */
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
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeOutDown {
          from {
            opacity: 1;
            transform: translateY(0);
          }
          to {
            opacity: 0;
            transform: translateY(20px);
          }
        }

        /* Indicadores de paso mejorados */
        .step-indicator {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .step-indicator.active {
          transform: scale(1.1);
          box-shadow: 0 0 0 4px rgba(0, 119, 182, 0.1);
        }

        .step-indicator.completed {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        }

        /* Líneas de progreso animadas */
        .progress-line {
          position: relative;
          background: #e5e7eb;
          overflow: hidden;
          transition: all 0.5s ease;
        }

        .progress-line.active {
          background: linear-gradient(90deg, 
            transparent 0%, 
            rgba(0, 119, 182, 0.3) 20%, 
            #0077b6 50%, 
            rgba(0, 119, 182, 0.3) 80%, 
            transparent 100%);
          background-size: 200% 100%;
          animation: progressFlow 3s linear infinite;
        }

        .progress-line.completed {
           background: #10b981;
        }

        @keyframes progressFlow {
          0% {
            background-position: 200% center;
          }
          100% {
            background-position: -200% center;
          }
        }

        /* Indicador de guardado mejorado */
        .save-indicator {
          opacity: 0;
          transform: translateY(20px);
          transition: all 0.3s ease;
          pointer-events: none;
          backdrop-filter: blur(8px);
          background: rgba(255, 255, 255, 0.95);
          border: 1px solid rgba(0, 0, 0, 0.1);
        }

        .save-indicator.show {
          opacity: 1;
          transform: translateY(0);
          animation: slideInRight 0.3s ease-out;
        }

        /* Modal styles */
        .modal-overlay {
          backdrop-filter: blur(4px);
          animation: fadeIn 0.3s ease-out;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .modal-content {
          animation: slideUp 0.3s ease-out;
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        /* Mejoras para el mapa */
        .map-status {
          backdrop-filter: blur(8px);
          background: rgba(255, 255, 255, 0.9);
        }

        /* Animación de notificaciones */
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }

        .notification-enter {
          animation: slideInRight 0.3s ease-out;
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

        /* Estilos para el Paso 2 */
        .particion-bloque {
          border: 1px solid #e5e7eb;
        }

        .particion-bloque:hover .particion-header {
          background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
        }

        /* Animaciones de validación */
        .campo-error {
          animation: shake 0.5s ease-in-out;
        }

        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }

        /* Transiciones para cargas */
        .carga-item {
          transition: all 0.3s ease;
        }

        .carga-item:hover .btn-eliminar-carga {
          opacity: 1;
          visibility: visible;
        }

        /* Estilos para tipos de transporte */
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

        /* Toggle de instrucciones */
        .toggle-instrucciones {
          user-select: none;
        }

        .contenido-instrucciones {
          animation: slideDown 0.3s ease-out;
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Mejoras para inputs numéricos */
        input[type="number"]::-webkit-inner-spin-button,
        input[type="number"]::-webkit-outer-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }

        /* Focus states mejorados */
        input:focus, select:focus, textarea:focus {
          outline: none;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        /* Hover states para botones */
        .btn-cantidad-menos:hover,
        .btn-cantidad-mas:hover,
        .btn-peso-menos:hover,
        .btn-peso-mas:hover {
          background-color: #e5e7eb;
        }

        /* Responsive adjustments */
        @media (max-width: 768px) {
          .particion-header {
            padding: 1rem;
          }

          .particion-titulo {
            font-size: 1.125rem;
          }
        }

        .campo-cantidad input,
        .campo-peso input {
          width: 60px;
          min-width: 60px;
        }

        /* Mejorar alineación en móviles */
        @media (max-width: 640px) {
          .carga-item .grid {
            gap: 0.75rem;
          }

          .campo-cantidad input,
          .campo-peso input {
            width: 50px;
            min-width: 50px;
            padding-left: 0.5rem;
            padding-right: 0.5rem;
          }
        }

        /* Animación de pre-carga */
        #contenedor-particiones:empty::before {
          content: "Cargando particiones...";
          display: block;
          text-align: center;
          color: #9ca3af;
          padding: 2rem;
          font-style: italic;
        }

        /* Mejora visual para el botón agregar partición */
        #btn-agregar-particion {
          margin-top: 1.5rem;
          margin-bottom: 1rem;
        }

        /* Estilos para el paso 3 y 4 */
        .particion-asignacion {
          transition: all 0.3s ease;
        }

        .particion-asignacion:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
        }

        /* Cards de selección */
        .card-transportista,
        .card-vehiculo {
          transition: all 0.2s ease;
        }

        .card-transportista:hover:not(.cursor-not-allowed),
        .card-vehiculo:hover:not(.cursor-not-allowed) {
          transform: translateY(-2px);
        }

        /* Animación del camión */
        .truck-fill {
          transition: width 0.8s cubic-bezier(0.4, 0, 0.2, 1);
        }

        /* Animación de rotación para el botón de carga */
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .animate-spin {
          animation: spin 1s linear infinite;
        }

        /* Scrollbar personalizado para las grids */
        .grid-transportistas::-webkit-scrollbar,
        .grid-vehiculos::-webkit-scrollbar {
          width: 6px;
        }

        .grid-transportistas::-webkit-scrollbar-track,
        .grid-vehiculos::-webkit-scrollbar-track {
          background: #f3f4f6;
          border-radius: 3px;
        }

        .grid-transportistas::-webkit-scrollbar-thumb,
        .grid-vehiculos::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 3px;
        }

        .grid-transportistas::-webkit-scrollbar-thumb:hover,
        .grid-vehiculos::-webkit-scrollbar-thumb:hover {
          background: #9ca3af;
        }

        @keyframes checkmarkScale {
          0% {
            transform: scale(0) rotate(-45deg);
            opacity: 0;
          }
          50% {
            transform: scale(1.2) rotate(-45deg);
          }
          100% {
            transform: scale(1) rotate(0deg);
            opacity: 1;
          }
        }

        @keyframes modalSlideUp {
          from {
            transform: translateY(100px) scale(0.9);
            opacity: 0;
          }
          to {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
        }

        .checkmark-animated {
          animation: checkmarkScale 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          animation-delay: 0.2s;
          animation-fill-mode: both;
        }

        .modal-content-animated {
          animation: modalSlideUp 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        @keyframes pulseGlow {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.4);
          }
          50% {
            box-shadow: 0 0 0 20px rgba(59, 130, 246, 0);
          }
        }

        .pulse-glow {
          animation: pulseGlow 2s infinite;
        }
      </style>
    `;

    if (!document.querySelector('#wizard-styles')) {
      const styleEl = document.createElement('div');
      styleEl.innerHTML = estilos;
      document.head.appendChild(styleEl);
    }
  }

  // =====================================
  // 🔔 SISTEMA DE NOTIFICACIONES
  // =====================================

  const notificaciones = {
    contenedor: null,
    activas: new Map(),
    contador: 0,

    // Inicializar el contenedor de notificaciones
    inicializar() {
      if (this.contenedor) return this.contenedor;

      this.contenedor = document.createElement('div');
      this.contenedor.id = 'sistema-notificaciones';
      this.contenedor.className = 'fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none max-w-sm';
      document.body.appendChild(this.contenedor);

      return this.contenedor;
    },

    // Mostrar una notificación con diseño mejorado
    mostrar(mensaje, tipo = 'info', duracion = 4000) {
      this.inicializar();
      const id = `notif-${++this.contador}`;

      // Crear notificación
      const notif = document.createElement('div');
      notif.id = id;
      notif.className = `notification-enter flex items-center gap-3 ${this.getColorClass(tipo)} text-white p-4 rounded-lg shadow-lg pointer-events-auto min-w-[300px]`;

      // Contenido de la notificación
      notif.innerHTML = `
        <span class="material-symbols-rounded flex-shrink-0">${this.getIcono(tipo)}</span>
        <span class="flex-1 text-sm font-medium">${mensaje}</span>
        <button class="hover:opacity-80 transition-opacity flex-shrink-0" onclick="notificaciones.remover('${id}')">
          <span class="material-symbols-rounded text-sm">close</span>
        </button>
      `;

      // Agregar al contenedor
      this.contenedor.appendChild(notif);
      this.activas.set(id, notif);

      // Temporizador para remover
      if (duracion > 0) {
        const timeoutId = setTimeout(() => {
          this.remover(id);
        }, duracion);

        // Pausar temporizador al pasar el mouse
        notif.addEventListener('mouseenter', () => {
          clearTimeout(timeoutId);
        });

        // Reiniciar temporizador al quitar el mouse
        notif.addEventListener('mouseleave', () => {
          setTimeout(() => {
            this.remover(id);
          }, duracion / 2);
        });
      }

      return id;
    },

    // Remover una notificación
    remover(id) {
      const notif = this.activas.get(id);
      if (!notif) return;

      notif.style.opacity = '0';
      notif.style.transform = 'translateX(100%)';

      setTimeout(() => {
        notif.remove();
        this.activas.delete(id);
      }, 300);
    },

    // Obtener clase de color según tipo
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

    // Obtener icono según tipo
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

  // Hacer notificaciones disponible globalmente
  window.notificaciones = notificaciones;

  // =====================================
  // 🗺️ SISTEMA DE MAPAS COMPLETO
  // =====================================

  // Cargar Leaflet CSS si no está ya cargado
  const leafletLink = document.querySelector('link[href*="leaflet"]');
  if (!leafletLink) {
    const leafletCss = document.createElement('link');
    leafletCss.rel = 'stylesheet';
    leafletCss.href = 'https://unpkg.com/leaflet/dist/leaflet.css';
    document.head.appendChild(leafletCss);
  }

  // Cargar script de Leaflet
  const leafletScript = document.createElement('script');
  leafletScript.src = "https://unpkg.com/leaflet/dist/leaflet.js";
  leafletScript.onload = iniciarMapa;
  document.head.appendChild(leafletScript);

  async function iniciarMapa() {
    try {
      // Inicializar estilos y sistema de gestión de pasos
      agregarEstilosTransicion();
      await gestionPasos.inicializar();

      // Verificar si el elemento del mapa existe
      const mapElement = document.getElementById("map");
      if (!mapElement) {
        console.error("Elemento del mapa no encontrado");
        return;
      }

      const map = L.map("map").setView([-17.7833, -63.1821], 12);
      window.__wizardMap = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      ensureMapVisible();

      map.whenReady(() => {
        setTimeout(() => map.invalidateSize(), 300);
        window.addEventListener('resize', () => map.invalidateSize());
      });

      const apiKey = "5b3ce3597851110001cf6248dbff311ed4d34185911c2eb9e6c50080";

      // Variables principales
      let origenMarker = null;
      let destinoMarker = null;
      let rutaLayer = null;
      let seleccionando = "origen";
      let ultimoClick = 0;

      // Restaurar marcadores si existen datos guardados
      if (wizardState.data.origen) {
        const coords = wizardState.data.origen.coords;
        origenMarker = createStaticMarker(coords, true).addTo(map);
        document.getElementById("coordenadasOrigen").value = `${coords[0]}, ${coords[1]}`;
        document.getElementById("nombreOrigen").value = wizardState.data.origen.name;
        seleccionando = "destino";
      }

      if (wizardState.data.destino) {
        const coords = wizardState.data.destino.coords;
        destinoMarker = createStaticMarker(coords, false).addTo(map);
        document.getElementById("coordenadasDestino").value = `${coords[0]}, ${coords[1]}`;
        document.getElementById("nombreDestino").value = wizardState.data.destino.name;
        seleccionando = "completo";
      }

      if (wizardState.data.ruta && origenMarker && destinoMarker) {
        // Recrear la ruta guardada
        const coordinates = wizardState.data.ruta.coordinates;
        const latLngs = coordinates.map(coord => [coord[1], coord[0]]);

        rutaLayer = L.polyline(latLngs, {
          color: '#60a5fa',
          weight: 4,
          opacity: 0.9,
          smoothFactor: 1.2,
          lineCap: 'round',
          lineJoin: 'round'
        }).addTo(map);

        // Ajustar vista para mostrar toda la ruta
        const bounds = L.latLngBounds(latLngs);
        map.fitBounds(bounds, {padding: [50, 50]});
      }

      // Actualizar estado del mapa
      actualizarEstadoMapa();

      // Animación de ruta
      function animateRoute(geoJsonData) {
        try {
          if (rutaLayer) map.removeLayer(rutaLayer);

          if (!geoJsonData || !geoJsonData.features || !geoJsonData.features[0]) {
            console.error("Datos GeoJSON inválidos:", geoJsonData);
            notificaciones.mostrar("Error al procesar la ruta. Intenta de nuevo.", "error");
            return;
          }

          const coordinates = geoJsonData.features[0].geometry.coordinates;
          const latLngs = coordinates.map(coord => [coord[1], coord[0]]);

          if (latLngs.length < 2) {
            console.error("Ruta demasiado corta o inválida");
            notificaciones.mostrar("La ruta es demasiado corta o inválida.", "error");
            return;
          }

          // Ajustar vista
          const bounds = L.latLngBounds(latLngs);
          map.fitBounds(bounds, {padding: [50, 50]});

          actualizarEstadoMapa("calculando");

          // Crear ruta con estilo animado
          rutaLayer = L.polyline(latLngs, {
            color: '#60a5fa',
            weight: 4,
            opacity: 0.9,
            className: 'animated-route',
            smoothFactor: 1.2,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(map);

          // Guardar ruta en el estado
          wizardState.data.ruta = geoJsonData.features[0].geometry;
          wizardState.saveProgress();

          setTimeout(() => {
            actualizarEstadoMapa("completo");
            notificaciones.mostrar("¡Ruta trazada correctamente!", "exito");
          }, 2000);
        } catch (e) {
          console.error("Error general al animar la ruta:", e);
          notificaciones.mostrar("Ocurrió un error al trazar la ruta.", "error");
        }
      }

      // Crear marcadores estáticos con pulso
      function createStaticMarker(latlng, isOrigin = true) {
        const color = isOrigin ? '#10b981' : '#ef4444';
        const pulseClass = isOrigin ? 'pulse-marker' : 'pulse-marker-red';
        const label = isOrigin ? '🌟 Origen' : '🚩 Destino';

        return L.marker(latlng, {
          icon: L.divIcon({
            html: `
              <div style="position: relative;">
                <div class="${pulseClass}" style="
                  width: 20px;
                  height: 20px;
                  background: ${color};
                  border-radius: 50%;
                  border: 3px solid white;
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

      // Controles UI del mapa
      function createMapControls() {
        const container = document.querySelector("#map").parentElement;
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
              <p class="text-sm font-medium text-gray-900">Selecciona el punto de origen en el mapa</p>
              <p class="text-xs text-gray-500">Haz clic en el mapa para marcar la ubicación</p>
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
        container.insertBefore(controls, document.querySelector("#map"));

        // Notificación inicial
        setTimeout(() => {
          if (!wizardState.data.origen) {
            notificaciones.mostrar("Haz clic en el mapa para seleccionar el punto de origen", "primario", 6000);
          }
        }, 1000);
      }

      function actualizarEstadoMapa(estado = null) {
        const statusEl = document.querySelector("#map-status");
        const estadoActual = estado || seleccionando;

        const states = {
          origen: {
            icon: "location_on",
            title: "Selecciona el punto de origen en el mapa",
            subtitle: "Haz clic en el mapa para marcar la ubicación",
            color: "blue"
          },
          destino: {
            icon: "flag",
            title: "Ahora selecciona el punto de destino",
            subtitle: "Haz clic en el mapa para marcar la entrega",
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
            title: "Ruta trazada correctamente",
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

      function resetMapa() {
        console.log('🔄 Reiniciando mapa...');

        // Limpiar marcadores y ruta
        [origenMarker, destinoMarker, rutaLayer].forEach(layer => {
          if (layer && map.hasLayer(layer)) map.removeLayer(layer);
        });

        origenMarker = destinoMarker = rutaLayer = null;
        seleccionando = "origen";

        // Limpiar formularios
        ["coordenadasOrigen", "coordenadasDestino", "nombreOrigen", "nombreDestino"]
            .forEach(id => {
              const el = document.getElementById(id);
              if (el) el.value = "";
            });

        // Limpiar datos guardados
        wizardState.data.origen = null;
        wizardState.data.destino = null;
        wizardState.data.ruta = null;
        wizardState.saveProgress();

        actualizarEstadoMapa();
        notificaciones.mostrar("Mapa reiniciado correctamente", "exito");
      }

      // Event handler principal del mapa
      map.on("click", async function (e) {
        // Prevenir doble clic
        const ahora = Date.now();
        if (ahora - ultimoClick < 500) return;
        ultimoClick = ahora;

        if (seleccionando === "completo") {
          notificaciones.mostrar("Para modificar la ruta, primero reinicia el mapa", "aviso");
          return;
        }

        const lat = e.latlng.lat.toFixed(6);
        const lng = e.latlng.lng.toFixed(6);

        // Geocoding
        let nombreLugar = "Lugar desconocido";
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
          if (origenMarker) map.removeLayer(origenMarker);

          origenMarker = createStaticMarker([lat, lng], true).addTo(map);
          origenMarker.openPopup();

          // Auto-cerrar popup
          setTimeout(() => {
            if (origenMarker && origenMarker._popup && origenMarker._popup.isOpen()) {
              origenMarker.closePopup();
            }
          }, 3000);

          // Guardar datos
          wizardState.data.origen = {
            coords: [parseFloat(lat), parseFloat(lng)],
            name: nombreLugar
          };

          document.getElementById("coordenadasOrigen").value = `${lat}, ${lng}`;
          document.getElementById("nombreOrigen").value = nombreLugar;
          seleccionando = "destino";

          origenMarker.on("click", resetMapa);

          wizardState.saveProgress();
          actualizarEstadoMapa();

        } else if (seleccionando === "destino") {
          if (destinoMarker) map.removeLayer(destinoMarker);

          destinoMarker = createStaticMarker([lat, lng], false).addTo(map);
          destinoMarker.openPopup();

          // Auto-cerrar popup
          setTimeout(() => {
            if (destinoMarker && destinoMarker._popup && destinoMarker._popup.isOpen()) {
              destinoMarker.closePopup();
            }
          }, 3000);

          // Guardar datos
          wizardState.data.destino = {
            coords: [parseFloat(lat), parseFloat(lng)],
            name: nombreLugar
          };

          document.getElementById("coordenadasDestino").value = `${lat}, ${lng}`;
          document.getElementById("nombreDestino").value = nombreLugar;
          seleccionando = "completo";

          destinoMarker.on("click", resetMapa);

          // Calcular ruta
          if (origenMarker && destinoMarker) {
            const origenCoords = origenMarker.getLatLng();
            const destinoCoords = destinoMarker.getLatLng();

            fetch("https://api.openrouteservice.org/v2/directions/driving-car/geojson", {
              method: "POST",
              mode: "cors",
              headers: {
                "Content-Type": "application/json",
                "Authorization": apiKey
              },
              body: JSON.stringify({
                coordinates: [
                  [origenCoords.lng, origenCoords.lat],
                  [destinoCoords.lng, destinoCoords.lat]
                ]
              })
            })
                .then(res => res.json())
                .then(data => {
                  animateRoute(data);
                })
                .catch(err => {
                  console.error("Error al obtener ruta:", err);
                  notificaciones.mostrar("No se pudo trazar la ruta", "error");
                  seleccionando = "destino";
                  actualizarEstadoMapa();
                });
          }
        }
      });

      // Inicializar controles
      createMapControls();

      // Inicializar botones para mostrar/ocultar coordenadas
      document.querySelectorAll('.toggle-coordenadas').forEach(btn => {
        btn.addEventListener('click', function () {
          const originSection = document.getElementById('coordenadas-origen-section');
          const destSection = document.getElementById('coordenadas-destino-section');
          const icon = this.querySelector('.material-symbols-rounded');
          const label = this.querySelector('span:first-child');

          const hidden = originSection.classList.contains('hidden') && destSection.classList.contains('hidden');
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
      });

    } catch (error) {
      console.error("Error al inicializar el mapa:", error);
      notificaciones.mostrar("Error al cargar el mapa", "error");
    }
  }

  // =====================================
  // 📦 PASO 2: GESTIÓN DE PARTICIONES Y CARGAS MEJORADO
  // =====================================

  const paso2Manager = {
    // Estado de inicialización
    _iniciado: false,
    _completo: false,

    // Cache de datos de API
    categoriasCache: null,
    productosCache: {},
    empaquesCache: {},
    tiposTransporteCache: null,

    // Contadores
    contadorParticiones: 0,
    contadorCargas: 0,

    // Inicialización completa
    async init() {
      if (this._iniciado) return;
      console.log('🚀 Inicializando Paso 2…');
      this._iniciado = true;

      // 1. Traer datos remotos (categorías + tipos transporte)
      await this.cargarDatosIniciales();

      // 2. Wire de botones principales
      this.configurarEventosPrincipales();

      // 3. Crear o restaurar particiones
      if (!wizardState.data.particiones || wizardState.data.particiones.length === 0) {
        await this.crearParticionInicial();
      } else {
        await this.restaurarParticiones();
      }

      this._completo = true;
    },

    // Cargar datos iniciales de las APIs
    async cargarDatosIniciales() {
      try {
        // Categorías
        const categoriasP = fetch(buildUrl('/categorias', true))
            .then(r => r.json())
            .then(lista => {
              // La API devuelve [{ id, nombre }]
              this.categoriasCache = lista
                  .filter(c => c.nombre !== 'Proximamente!')
                  .map(c => c.nombre);
              console.log('✅ Categorías', this.categoriasCache);
            })
            .catch(err => {
              console.error('❌ Categorías', err);
              this.categoriasCache = ['Frutas','Verduras','Granos','Lácteos'];
            });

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
                { id:1, nombre:'Refrigerado', descripcion:'Para productos que necesitan refrigeración' },
                { id:2, nombre:'Ventilado',  descripcion:'Para productos que necesitan ventilación' },
                { id:3, nombre:'Aislado',    descripcion:'Para productos sensibles a la temperatura' }
              ];
            });

        // Esperamos a que ambas peticiones terminen
        await Promise.all([categoriasP, tiposP]);

      } catch (e) {
        console.error('❌ Error general cargando datos', e);
      }
    },

    // Cargar productos por categoría
    async cargarProductosPorCategoria(nombreCategoria) {
      if (this.productosCache[nombreCategoria]) {
        return this.productosCache[nombreCategoria];
      }

      try {
        const r = await fetch(buildUrl(`/productos?categoria=${encodeURIComponent(nombreCategoria)}`, true));
        const lista = await r.json();
        const nombres = lista.map(p => p.nombre || p);
        this.productosCache[nombreCategoria] = nombres;
        return nombres;
      } catch (err) {
        console.error('❌ Productos', err);
        const fallback = {
          'Frutas': ['Manzanas','Naranjas','Plátanos','Uvas','Fresas'],
          'Verduras': ['Tomates','Lechugas','Zanahorias','Papas','Cebollas'],
          'Granos': ['Arroz','Quinua','Trigo','Maíz','Avena'],
          'Lácteos': ['Leche','Queso','Yogurt','Mantequilla','Crema']
        };
        return fallback[nombreCategoria] || [];
      }
    },

    async cargarEmpaquesPorCategoria(nombreCategoria) {
      if (this.empaquesCache[nombreCategoria]) {
        return this.empaquesCache[nombreCategoria];
      }

      try {
        const r = await fetch(buildUrl(`/empaques?categoria=${encodeURIComponent(nombreCategoria)}`, true));
        const lista = await r.json();
        this.empaquesCache[nombreCategoria] = lista;
        return lista;
      } catch (err) {
        console.error('❌ Empaques', err);
        const fallback = [
          { id: 1, nombre: 'Caja de cartón' },
          { id: 2, nombre: 'Bolsa plástica' },
          { id: 3, nombre: 'Contenedor' }
        ];
        this.empaquesCache[nombreCategoria] = fallback;
        return fallback;
      }
    },

    // 🚨 FIX: Configurar eventos principales (YA NO DUPLICADOS)
    configurarEventosPrincipales() {
      // Botón agregar partición
      const btnAgregarParticion = document.querySelector('#btn-agregar-particion');
      if (btnAgregarParticion) {
        // Remover eventos anteriores
        btnAgregarParticion.replaceWith(btnAgregarParticion.cloneNode(true));
        const btnNuevo = document.querySelector('#btn-agregar-particion');
        btnNuevo.addEventListener('click', () => this.agregarParticion());
      }

      // 🚨 FIX: Botón siguiente - SOLO lógica de guardado, sin llamar avanzar()
      const btnSiguiente = document.querySelector('#btn-siguiente-paso-2');
      if (btnSiguiente) {
        btnSiguiente.replaceWith(btnSiguiente.cloneNode(true));
        const btnNuevo = document.querySelector('#btn-siguiente-paso-2');
        btnNuevo.addEventListener('click', async () => {
          this.guardarDatos();
          // 🚨 FIX: Validar y avanzar en una sola llamada
          if (this.validarPaso2()) {
            gestionPasos.cambiarPaso(gestionPasos.pasoActual + 1);
          }
        });
      }

      // Botón volver
      const btnVolver = document.querySelector('#btn-volver-paso-1');
      if (btnVolver) {
        btnVolver.addEventListener('click', () => gestionPasos.retroceder());
      }

      const btnVolverInferior = document.querySelector('#btn-volver-paso-1-inferior');
      if (btnVolverInferior) {
        btnVolverInferior.addEventListener('click', () => gestionPasos.retroceder());
      }
    },

    // Crear partición inicial
    async crearParticionInicial() {
      // Incrementar contador primero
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

      // Crear y agregar el elemento al DOM
      const contenedor = document.querySelector('#contenedor-particiones');
      if (!contenedor) {
        console.error('Contenedor de particiones no encontrado');
        return;
      }

      const elemento = await this.crearElementoParticion(particionData);
      contenedor.appendChild(elemento);

      // Agregar carga inicial después de que esté en el DOM
      setTimeout(() => {
        this.agregarCarga(particionData.id);
      }, 100);
    },

    // Crear elemento DOM de partición
    async crearElementoParticion(particionData) {
      const template = document.querySelector('#template-particion');
      if (!template) {
        console.error('Template de partición no encontrado');
        return document.createElement('div');
      }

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

    // Obtener número de partición
    obtenerNumeroParticion(particionId) {
      const index = wizardState.data.particiones.findIndex(p => p.id === particionId);
      return index >= 0 ? index + 1 : 1;
    },

    // Configurar campos de fecha y hora
    configurarCamposFecha(elemento, particionData) {
      // Establecer fecha mínima (hoy)
      const inputFecha = elemento.querySelector('.input-fecha');
      const hoy = new Date().toISOString().split('T')[0];
      inputFecha.min = hoy;

      // Restaurar valor si existe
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

      // Restaurar valores si existen
      if (particionData.horaRecogida) {
        selectRecogida.value = particionData.horaRecogida;
      }
      if (particionData.horaEntrega) {
        selectEntrega.value = particionData.horaEntrega;
      }

      // AGREGAR EVENT LISTENERS PARA GUARDAR EN TIEMPO REAL
      const particionId = elemento.dataset.particionId;

      // Guardar fecha cuando cambie
      inputFecha.addEventListener('change', () => {
        const particion = wizardState.data.particiones.find(p => p.id === particionId);
        if (particion) {
          particion.fecha = inputFecha.value;
          wizardState.saveProgress();
          console.log('📅 Fecha guardada:', inputFecha.value);
        }
      });

      // Guardar hora de recogida cuando cambie
      selectRecogida.addEventListener('change', () => {
        const particion = wizardState.data.particiones.find(p => p.id === particionId);
        if (particion) {
          particion.horaRecogida = selectRecogida.value;
          wizardState.saveProgress();
          console.log('🕐 Hora recogida guardada:', selectRecogida.value);
        }
      });

      // Guardar hora de entrega cuando cambie
      selectEntrega.addEventListener('change', () => {
        const particion = wizardState.data.particiones.find(p => p.id === particionId);
        if (particion) {
          particion.horaEntrega = selectEntrega.value;
          wizardState.saveProgress();
          console.log('🕑 Hora entrega guardada:', selectEntrega.value);
        }
      });
    },

    // Configurar toggle de instrucciones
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

      // Abrir / cerrar
      toggle.addEventListener('click', () => {
        const abierto = !contenido.classList.contains('hidden');
        contenido.classList.toggle('hidden', abierto);
        icono.style.transform = abierto ? 'rotate(0deg)' : 'rotate(180deg)';
      });

      // Autosave con debounce (4 s)
      const inRec = elemento.querySelector('.input-instrucciones-recogida');
      const inEnt = elemento.querySelector('.input-instrucciones-entrega');

      let timerRec, timerEnt;

      function guardarRecogida() {
        if (!particion) return;
        particion.instruccionesRecogida = inRec.value.trim();
        wizardState.saveProgress();
        console.log('📝 Instrucciones recogida guardadas');
      }

      function guardarEntrega() {
        if (!particion) return;
        particion.instruccionesEntrega = inEnt.value.trim();
        wizardState.saveProgress();
        console.log('📝 Instrucciones entrega guardadas');
      }

      if (inRec) {
        inRec.addEventListener('input', () => {
          clearTimeout(timerRec);
          timerRec = setTimeout(guardarRecogida, 4000);
        });
        inRec.addEventListener('blur', guardarRecogida);
      }

      if (inEnt) {
        inEnt.addEventListener('input', () => {
          clearTimeout(timerEnt);
          timerEnt = setTimeout(guardarEntrega, 4000);
        });
        inEnt.addEventListener('blur', guardarEntrega);
      }
    },

    // Configurar tipos de transporte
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

        // Si ya hay un tipo seleccionado, marcarlo
        if (particionData.tipoTransporte === tipo.id) {
          card.classList.add('border-blue-500', 'bg-blue-50');
          descripcion.textContent = tipo.descripcion || `Transporte tipo ${tipo.nombre}`;
          descripcion.classList.remove('hidden');
        }

        card.addEventListener('click', () => {
          // Deseleccionar otros
          grid.querySelectorAll('.tipo-transporte-card').forEach(c => {
            c.classList.remove('border-blue-500', 'bg-blue-50');
          });

          // Seleccionar actual
          card.classList.add('border-blue-500', 'bg-blue-50');

          // Mostrar descripción
          descripcion.textContent = tipo.descripcion || `Transporte tipo ${tipo.nombre}`;
          descripcion.classList.remove('hidden');

          // Guardar selección
          const particionId = elemento.dataset.particionId;
          const particion = wizardState.data.particiones.find(p => p.id === particionId);
          if (particion) {
            particion.tipoTransporte = tipo.id;
            wizardState.saveProgress();
          }
        });

        grid.appendChild(card);
      });
    },

    // Agregar carga a partición
    async agregarCarga(particionId, cargaData = null) {
      // Buscar el elemento de la partición en el DOM
      const particionElemento = document.querySelector(`[data-particion-id="${particionId}"]`);
      if (!particionElemento) {
        console.error(`Partición ${particionId} no encontrada en el DOM`);
        return;
      }

      const contenedorCargas = particionElemento.querySelector('.contenedor-cargas');
      if (!contenedorCargas) {
        console.error('Contenedor de cargas no encontrado');
        return;
      }

      const template = document.querySelector('#template-carga');
      if (!template) {
        console.error('Template de carga no encontrado');
        return;
      }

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

          // Cargar productos y empaques si hay categoría seleccionada
          await this.actualizarProductos(elemento, cargaData.tipo);
          await this.actualizarEmpaques(elemento, cargaData.tipo);

          const selectVariedad = elemento.querySelector('.select-variedad');
          if (selectVariedad && cargaData.variedad) {
            selectVariedad.value = cargaData.variedad;
          }

          // Restaurar empaque después de cargar las opciones
          const selectEmpaquetado = elemento.querySelector('.select-empaquetado');
          if (selectEmpaquetado && cargaData.empaquetado) {
            // Pequeño delay para asegurar que las opciones se cargaron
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

      // Configurar eventos de categoría/variedad
      if (selectTipo) {
        selectTipo.addEventListener('change', async (e) => {
          const categoria = e.target.value;
          await this.actualizarProductos(elemento, categoria);
          await this.actualizarEmpaques(elemento, categoria);
          this.actualizarDatosCarga(particionId);
        });
      }

      // Configurar eventos de otros campos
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
      if (cargas.length > 0) {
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

      // Agregar al DOM
      contenedorCargas.appendChild(elemento);

      // Actualizar datos solo si es nueva carga
      if (!cargaData) {
        setTimeout(() => {
          this.actualizarDatosCarga(particionId);
        }, 100);
      }
    },

    // Actualizar productos según categoría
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

    // Actualizar empaques según categoría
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

    // Configurar botones de cantidad/peso
    configurarBotonesCantidad(elemento, particionId) {
      // Cantidad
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

      // Peso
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

    // Actualizar datos de carga
    actualizarDatosCarga(particionId) {
      const particion = wizardState.data.particiones.find(p => p.id === particionId);
      if (!particion) {
        console.warn(`Partición ${particionId} no encontrada en los datos`);
        return;
      }

      const particionElemento = document.querySelector(`[data-particion-id="${particionId}"]`);
      if (!particionElemento) {
        console.warn(`Elemento de partición ${particionId} no encontrado en el DOM`);
        return;
      }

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

      wizardState.saveProgress();
      if (gestionPasos._necesitaActualizarPaso3 !== undefined) {
        gestionPasos._necesitaActualizarPaso3 = true;
        gestionPasos._necesitaActualizarPaso4 = true;
      }
    },

    // Agregar nueva partición
    async agregarParticion() {
      this.contadorParticiones++;

      const particionData = {
        id: `particion-${this.contadorParticiones}`,
        esInicial: false,
        cargas: []
      };

      wizardState.data.particiones.push(particionData);

      // Crear el elemento
      const elemento = await this.crearElementoParticion(particionData);
      if (!elemento) return;

      // Animación de entrada
      elemento.style.opacity = '0';
      elemento.style.transform = 'translateY(20px)';

      // Agregar al DOM
      const contenedor = document.querySelector('#contenedor-particiones');
      if (contenedor) {
        contenedor.appendChild(elemento);
      }

      // Animar entrada
      setTimeout(() => {
        elemento.style.opacity = '1';
        elemento.style.transform = 'translateY(0)';
      }, 10);

      // Agregar carga inicial después de que esté en el DOM
      setTimeout(() => {
        this.agregarCarga(particionData.id);
      }, 200);

      // Scroll suave a la nueva partición
      setTimeout(() => {
        elemento.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 350);

      notificaciones.mostrar('Nueva partición agregada', 'exito');
      wizardState.saveProgress();
    },

    // Eliminar partición
    eliminarParticion(particionId) {
      const elemento = document.querySelector(`[data-particion-id="${particionId}"]`);

      if (!elemento) return;

      // Animación de salida
      elemento.style.opacity = '0';
      elemento.style.transform = 'translateY(-20px)';

      setTimeout(() => {
        elemento.remove();

        // Actualizar datos
        wizardState.data.particiones = wizardState.data.particiones.filter(p => p.id !== particionId);

        // Actualizar números de particiones
        this.actualizarNumerosParticiones();

        wizardState.saveProgress();
        notificaciones.mostrar('Partición eliminada', 'info');
      }, 300);
    },

    // Actualizar números de particiones después de eliminar
    actualizarNumerosParticiones() {
      const particiones = document.querySelectorAll('.particion-bloque');
      particiones.forEach((particion, index) => {
        const titulo = particion.querySelector('.particion-titulo');
        titulo.textContent = `Partición ${index + 1}`;

        // Actualizar estado del botón eliminar
        const btnEliminar = particion.querySelector('.btn-eliminar-particion');
        if (index === 0 || particiones.length === 1) {
          btnEliminar.classList.add('opacity-0', 'invisible');
        } else {
          btnEliminar.classList.remove('opacity-0', 'invisible');
        }
      });
    },

    // Restaurar particiones guardadas
    async restaurarParticiones() {
      const contenedor = document.querySelector('#contenedor-particiones');
      if (!contenedor) {
        console.error('Contenedor de particiones no encontrado');
        return;
      }

      contenedor.innerHTML = '';

      // Resetear contadores para mantener consistencia
      this.contadorParticiones = 0;
      this.contadorCargas = 0;

      for (const particionData of wizardState.data.particiones) {
        // Actualizar el contador
        const numero = parseInt(particionData.id.split('-')[1]);
        if (numero > this.contadorParticiones) {
          this.contadorParticiones = numero;
        }

        particionData.esInicial = wizardState.data.particiones.indexOf(particionData) === 0;

        // Crear el elemento
        const elemento = await this.crearElementoParticion(particionData);
        if (!elemento) continue;

        // Agregar al DOM
        contenedor.appendChild(elemento);

        // Restaurar instrucciones si existen
        if (particionData.instruccionesRecogida) {
          const input = elemento.querySelector('.input-instrucciones-recogida');
          if (input) input.value = particionData.instruccionesRecogida;
        }
        if (particionData.instruccionesEntrega) {
          const input = elemento.querySelector('.input-instrucciones-entrega');
          if (input) input.value = particionData.instruccionesEntrega;
        }

        // Restaurar cargas
        if (particionData.cargas && particionData.cargas.length > 0) {
          for (const cargaData of particionData.cargas) {
            await this.agregarCarga(particionData.id, cargaData);
          }
        } else {
          // Si no hay cargas, agregar una vacía
          await this.agregarCarga(particionData.id);
        }
      }

      console.log('✅ Particiones restauradas correctamente');
    },

    // Validar paso 2
    validarPaso2() {
      const particiones = document.querySelectorAll('.particion-bloque');
      let esValido = true;
      let primerError = null;

      if (particiones.length === 0) {
        notificaciones.mostrar('Debes agregar al menos una partición', 'error');
        return false;
      }

      for (const particion of particiones) {
        // Validar fecha
        const fecha = particion.querySelector('.input-fecha');
        if (!fecha.value) {
          this.marcarCampoError(fecha);
          if (!primerError) primerError = fecha;
          esValido = false;
        }

        // Validar horas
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

        // Validar que hora de entrega sea posterior a recogida
        if (horaRecogida.value && horaEntrega.value) {
          if (horaRecogida.value >= horaEntrega.value) {
            this.marcarCampoError(horaEntrega);
            if (!primerError) primerError = horaEntrega;
            notificaciones.mostrar('La hora de entrega debe ser posterior a la de recogida', 'error');
            esValido = false;
          }
        }

        // Validar cargas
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

          // Validar peso
          const inputPeso = carga.querySelector('.input-peso');
          const peso = inputPeso ? parseFloat(inputPeso.value) || 0 : 0;
          if (peso <= 0) {
            if (inputPeso) this.marcarCampoError(inputPeso);
            if (!primerError) primerError = inputPeso;
            notificaciones.mostrar('El peso debe ser mayor a 0', 'error');
            esValido = false;
          }
        }

        // Validar tipo de transporte
        const tipoSeleccionado = particion.querySelector('.tipo-transporte-card.border-blue-500');
        if (!tipoSeleccionado) {
          notificaciones.mostrar('Selecciona un tipo de transporte para cada partición', 'error');
          if (!primerError) primerError = particion.querySelector('.tipos-transporte-grid');
          esValido = false;
        }
      }

      // Si hay errores, hacer scroll al primero
      if (!esValido && primerError) {
        primerError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => {
          if (primerError.focus) primerError.focus();
        }, 500);
      }

      return esValido;
    },

    // Marcar campo con error
    marcarCampoError(campo) {
      if (!campo) return;
      campo.classList.add('border-red-500', 'ring-2', 'ring-red-200');

      // Agregar animación de shake
      campo.classList.add('campo-error');
      setTimeout(() => campo.classList.remove('campo-error'), 500);

      // Remover error al cambiar
      const removeError = () => {
        campo.classList.remove('border-red-500', 'ring-2', 'ring-red-200');
        campo.removeEventListener('change', removeError);
        campo.removeEventListener('input', removeError);
      };

      campo.addEventListener('change', removeError);
      campo.addEventListener('input', removeError);
    },

    // Guardar datos antes de avanzar
    guardarDatos() {
      document.querySelectorAll('.particion-bloque').forEach(particionEl => {
        const particionId = particionEl.dataset.particionId;
        const particion = wizardState.data.particiones.find(p => p.id === particionId);

        if (particion) {
          // Datos de fecha y hora
          particion.fecha = particionEl.querySelector('.input-fecha').value;
          particion.horaRecogida = particionEl.querySelector('.select-hora-recogida').value;
          particion.horaEntrega = particionEl.querySelector('.select-hora-entrega').value;

          // Instrucciones
          particion.instruccionesRecogida = particionEl.querySelector('.input-instrucciones-recogida')?.value || '';
          particion.instruccionesEntrega = particionEl.querySelector('.input-instrucciones-entrega')?.value || '';

          // Tipo de transporte
          const tipoCard = particionEl.querySelector('.tipo-transporte-card.border-blue-500');
          if (tipoCard) {
            particion.tipoTransporte = parseInt(tipoCard.dataset.tipoId);
          }

          // Actualizar cargas
          this.actualizarDatosCarga(particionId);
        }
      });

      wizardState.saveProgress();
      console.log('✅ Datos guardados:', wizardState.data);
    }
  };

  // =====================================
  // 🚚 PASO 3: SELECCIÓN DE TRANSPORTISTA Y VEHÍCULO
  // =====================================

  const paso3Manager = {
    // Estado
    _iniciado: false,
    transportistasCache: null,
    vehiculosCache: null,
    asignacionesActuales: {},

    // Inicializar
    async init() {
      console.log('🚀 Inicializando Paso 3...');

      this._iniciado = true;

      // Cargar datos
      await this.cargarDatos();

      // Configurar eventos
      this.configurarEventos();

      // Crear cards de asignación para cada partición
      await this.crearCardsAsignacion();

      console.log('✅ Paso 3 inicializado');
    },

    // Cargar transportistas y vehículos
    async cargarDatos() {
      try {
        const token = localStorage.getItem('token');
        const headers = { 'Authorization': `Bearer ${token}` };

        // Cargar en paralelo
        const [transportistas, vehiculos] = await Promise.all([
          fetch(buildUrl('/transportistas/'), { headers })
              .then(res => res.json())
              .catch(() => []),
          fetch(buildUrl('/vehiculos'), { headers })
              .then(res => res.json())
              .catch(() => [])
        ]);

        this.transportistasCache = transportistas;
        this.vehiculosCache = vehiculos;

        console.log('✅ Datos cargados:', {
          transportistas: this.transportistasCache.length,
          vehiculos: this.vehiculosCache.length
        });

      } catch (error) {
        console.error('❌ Error cargando datos:', error);
        notificaciones.mostrar('Error al cargar transportistas y vehículos', 'error');
      }
    },

    // 🚨 FIX: Configurar eventos principales (YA NO DUPLICADOS)
    configurarEventos() {
      // 🚨 FIX: Botón siguiente - SOLO lógica de guardado, sin llamar avanzar()
      const btnSiguiente = document.querySelector('#btn-siguiente-paso-3');
      if (btnSiguiente) {
        btnSiguiente.replaceWith(btnSiguiente.cloneNode(true));
        const btnNuevo = document.querySelector('#btn-siguiente-paso-3');
        btnNuevo.addEventListener('click', async () => {
          this.guardarDatos();
          // 🚨 FIX: Validar y avanzar en una sola llamada
          if (this.validarPaso3()) {
            gestionPasos.cambiarPaso(gestionPasos.pasoActual + 1);
          }
        });
      }

      // Botones volver
      const btnVolver = document.querySelector('#btn-volver-paso-2');
      if (btnVolver) {
        btnVolver.addEventListener('click', () => gestionPasos.retroceder());
      }

      const btnVolverInferior = document.querySelector('#btn-volver-paso-2-inferior');
      if (btnVolverInferior) {
        btnVolverInferior.addEventListener('click', () => gestionPasos.retroceder());
      }
    },

    // Crear cards de asignación para cada partición
    async crearCardsAsignacion() {
      const contenedor = document.querySelector('#contenedor-asignaciones');
      if (!contenedor) return;

      // Guardar estado visual del camión antes de limpiar
      const estadosCamiones = {};
      document.querySelectorAll('.particion-asignacion').forEach(card => {
        const particionId = card.dataset.particionId;
        const visualizacion = card.querySelector('.visualizacion-capacidad');
        if (visualizacion && !visualizacion.classList.contains('hidden')) {
          estadosCamiones[particionId] = true;
        }
      });

      // Solo limpiar si no hay asignaciones previas
      const hasExistingAssignments = Object.keys(this.asignacionesActuales).length > 0;
      const tempAsignaciones = { ...this.asignacionesActuales };

      contenedor.innerHTML = '';

      if (!hasExistingAssignments) {
        this.asignacionesActuales = {};
      }

      // Crear una card por cada partición
      for (const particion of wizardState.data.particiones) {
        const card = await this.crearCardParticion(particion);
        contenedor.appendChild(card);
      }

      // 🚨 FIX: Restaurar asignaciones Y gráficos de camión
      if (hasExistingAssignments) {
        this.asignacionesActuales = { ...tempAsignaciones };

        setTimeout(() => {
          for (const particion of wizardState.data.particiones) {
            if (particion.transportistaId || particion.vehiculoId) {
              this.restaurarSeleccion(particion);

              // 🚨 FIX: Forzar actualización de visualización si hay vehículo seleccionado
              if (particion.vehiculoId) {
                const card = document.querySelector(`[data-particion-id="${particion.id}"]`);
                const vehiculo = this.vehiculosCache.find(v => v.id === particion.vehiculoId);
                if (card && vehiculo) {
                  // Pequeño delay para asegurar que el DOM esté listo
                  setTimeout(() => {
                    this.actualizarVisualizacionCapacidad(card, particion, vehiculo);
                  }, 300);
                }
              }
            }
          }
        }, 200);
      }
    },

    // Crear card individual de partición
    async crearCardParticion(particion) {
      const template = document.querySelector('#template-particion-paso3');
      const card = template.content.cloneNode(true);
      const elemento = card.querySelector('.particion-asignacion');

      elemento.dataset.particionId = particion.id;

      // Configurar información básica
      const numero = paso2Manager.obtenerNumeroParticion(particion.id);
      elemento.querySelector('.particion-titulo').textContent = `Partición ${numero}`;

      // Fecha y horario
      const fechaTexto = particion.fecha ? new Date(particion.fecha).toLocaleDateString('es-ES') : 'Sin fecha';
      elemento.querySelector('.fecha-resumen').textContent = fechaTexto;
      elemento.querySelector('.horario-resumen').textContent =
          `Recogida: ${particion.horaRecogida || '-'} | Entrega: ${particion.horaEntrega || '-'}`;

      // Tipo de transporte
      const tipoTransporte = paso2Manager.tiposTransporteCache?.find(t => t.id === particion.tipoTransporte);
      elemento.querySelector('.tipo-transporte-resumen').textContent =
          tipoTransporte ? tipoTransporte.nombre : 'No especificado';

      // Cargas
      const listaCargas = elemento.querySelector('.lista-cargas-resumen');
      let pesoTotal = 0;

      particion.cargas?.forEach(carga => {
        // Sólo las cargas completas y con peso
        if (carga.tipo && carga.variedad && carga.peso > 0) {

          // 1. Calcular peso por unidad y peso total
          const pesoUnidad = parseFloat(carga.peso) || 0;
          const cantidad = parseInt(carga.cantidad) || 0;
          const pesoTotalCarga = pesoUnidad * cantidad;

          // 2. Crear el <li> mostrando peso por unidad y empaque
          const li = document.createElement('li');
          const empaque = carga.empaquetado ? ` ${carga.empaquetado.toLowerCase()}` : '';
          li.textContent = `• ${cantidad} ×${empaque} ${carga.variedad} (${pesoUnidad}kg c/u = ${pesoTotalCarga.toFixed(1)}kg total)`;
          listaCargas.appendChild(li);

          // 3. Acumular al total
          pesoTotal += pesoTotalCarga;
        }
      });

      elemento.querySelector('.peso-total-resumen').textContent = pesoTotal.toFixed(1);

      // Guardar peso total para uso posterior
      particion.pesoTotal = pesoTotal;

      // Cargar transportistas y vehículos
      this.cargarTransportistas(elemento, particion);
      this.cargarVehiculos(elemento, particion);

      // 🚨 FIX: Si hay datos guardados, restaurarlos CON gráfico
      if (particion.transportistaId || particion.vehiculoId) {
        setTimeout(() => {
          this.restaurarSeleccion(particion);

          // 🚨 FIX: Forzar renderizado del gráfico para datos restaurados
          if (particion.vehiculoId) {
            const vehiculo = this.vehiculosCache.find(v => v.id === particion.vehiculoId);
            if (vehiculo) {
              setTimeout(() => {
                this.actualizarVisualizacionCapacidad(elemento, particion, vehiculo);
              }, 200);
            }
          }
        }, 100);
      }

      return elemento;
    },

    // Cargar transportistas en la grid
    cargarTransportistas(cardElement, particion) {
      const grid = cardElement.querySelector('.grid-transportistas');
      if (!grid || !this.transportistasCache) return;

      grid.innerHTML = '';

      this.transportistasCache.forEach(transportista => {
        const template = document.querySelector('#template-transportista');
        const card = template.content.cloneNode(true);
        const elemento = card.querySelector('.card-transportista');

        elemento.dataset.transportistaId = transportista.id;

        // Información básica
        elemento.querySelector('.nombre-transportista').textContent =
            `${transportista.nombre} ${transportista.apellido}`;
        elemento.querySelector('.telefono-transportista').textContent =
            transportista.telefono || 'Sin teléfono';

        // Estado
        const estadoBadge = elemento.querySelector('.estado-badge');
        const disponible = transportista.estado === 'Disponible';

        // Verificar si ya está asignado a otra partición
        const yaAsignado = Object.values(this.asignacionesActuales).some(
            a => a.transportistaId === transportista.id && a.particionId !== particion.id
        );

        if (!disponible || yaAsignado) {
          elemento.classList.add('opacity-50', 'cursor-not-allowed');
          estadoBadge.textContent = yaAsignado ? 'Asignado' : 'No disponible';
          estadoBadge.className = 'estado-badge px-2 py-1 text-xs rounded-full font-medium bg-red-100 text-red-800';
        } else {
          estadoBadge.textContent = 'Disponible';
          estadoBadge.className = 'estado-badge px-2 py-1 text-xs rounded-full font-medium bg-green-100 text-green-800';

          // Evento click
          elemento.addEventListener('click', () => {
            if (!yaAsignado && disponible) {
              this.seleccionarTransportista(cardElement, particion, transportista);
            }
          });
        }

        grid.appendChild(elemento);
      });
    },

    // Cargar vehículos en la grid
    cargarVehiculos(cardElement, particion) {
      const grid = cardElement.querySelector('.grid-vehiculos');
      if (!grid || !this.vehiculosCache) return;

      grid.innerHTML = '';

      this.vehiculosCache.forEach(vehiculo => {
        const template = document.querySelector('#template-vehiculo');
        const card = template.content.cloneNode(true);
        const elemento = card.querySelector('.card-vehiculo');

        elemento.dataset.vehiculoId = vehiculo.id;

        // Información básica
        elemento.querySelector('.tipo-vehiculo').textContent = vehiculo.tipo;
        elemento.querySelector('.placa-vehiculo').textContent = `Placa: ${vehiculo.placa}`;
        elemento.querySelector('.capacidad-vehiculo').textContent = vehiculo.capacidad;

        // Estado
        const estadoBadge = elemento.querySelector('.estado-badge');
        const disponible = vehiculo.estado === 'Disponible';

        // Verificar si ya está asignado a otra partición
        const yaAsignado = Object.values(this.asignacionesActuales).some(
            a => a.vehiculoId === vehiculo.id && a.particionId !== particion.id
        );

        // Extraer capacidad numérica
        const capacidadNum = this.extraerCapacidadNumerica(vehiculo.capacidad);
        const pesoParticion = particion.pesoTotal || 0;
        const capacidadSuficiente = capacidadNum >= pesoParticion;

        if (!disponible || yaAsignado || !capacidadSuficiente) {
          elemento.classList.add('opacity-50', 'cursor-not-allowed');

          if (yaAsignado) {
            estadoBadge.textContent = 'Asignado';
            estadoBadge.className = 'estado-badge px-2 py-1 text-xs rounded-full font-medium bg-yellow-100 text-yellow-800';
          } else if (!capacidadSuficiente) {
            estadoBadge.textContent = 'Capacidad insuficiente';
            estadoBadge.className = 'estado-badge px-2 py-1 text-xs rounded-full font-medium bg-orange-100 text-orange-800';
          } else {
            estadoBadge.textContent = 'No disponible';
            estadoBadge.className = 'estado-badge px-2 py-1 text-xs rounded-full font-medium bg-red-100 text-red-800';
          }
        } else {
          estadoBadge.textContent = 'Disponible';
          estadoBadge.className = 'estado-badge px-2 py-1 text-xs rounded-full font-medium bg-green-100 text-green-800';

          // Evento click
          elemento.addEventListener('click', () => {
            if (!yaAsignado && disponible && capacidadSuficiente) {
              this.seleccionarVehiculo(cardElement, particion, vehiculo);
            }
          });
        }

        grid.appendChild(elemento);
      });
    },

    // Extraer capacidad numérica del string
    extraerCapacidadNumerica(capacidad) {
      if (capacidad == null) return 0;

      // 1. Si ya es número, asumimos que está en kg
      if (typeof capacidad === 'number') return capacidad;

      // 2. Si es string, extraemos el número
      const texto = String(capacidad).trim().toLowerCase();
      const match = texto.match(/([\d.,]+)/);
      if (!match) return 0;

      // Normalizar separador decimal y parsear
      const num = parseFloat(match[1].replace(',', '.'));

      // 3. Detectar unidad
      if (texto.includes('ton') || texto.includes(' t')) {
        return num * 1000;
      }
      if (texto.includes('kg')) {
        return num;
      }

      // 4. Sin unidad explícita: deja el número tal cual
      return num;
    },

    // Seleccionar transportista
    seleccionarTransportista(cardElement, particion, transportista) {
      // Deseleccionar otros
      cardElement.querySelectorAll('.card-transportista').forEach(card => {
        card.classList.remove('border-blue-500', 'bg-blue-50', 'ring-2', 'ring-blue-200');
      });

      // Seleccionar actual
      const transportistaCard = cardElement.querySelector(`[data-transportista-id="${transportista.id}"]`);
      transportistaCard.classList.add('border-blue-500', 'bg-blue-50', 'ring-2', 'ring-blue-200');

      // Actualizar datos
      particion.transportistaId = transportista.id;
      particion.transportistaNombre = `${transportista.nombre} ${transportista.apellido}`;

      // Actualizar asignaciones actuales
      if (!this.asignacionesActuales[particion.id]) {
        this.asignacionesActuales[particion.id] = { particionId: particion.id };
      }
      this.asignacionesActuales[particion.id].transportistaId = transportista.id;

      // Recargar grids de otras particiones para actualizar disponibilidad
      this.actualizarDisponibilidad();

      // Actualizar estado
      this.actualizarEstadoAsignacion(cardElement, particion);

      // Guardar
      wizardState.saveProgress();
    },

    // Seleccionar vehículo
    seleccionarVehiculo(cardElement, particion, vehiculo) {
      // Deseleccionar otros
      cardElement.querySelectorAll('.card-vehiculo').forEach(card => {
        card.classList.remove('border-green-500', 'bg-green-50', 'ring-2', 'ring-green-200');
      });

      // Seleccionar actual
      const vehiculoCard = cardElement.querySelector(`[data-vehiculo-id="${vehiculo.id}"]`);
      vehiculoCard.classList.add('border-green-500', 'bg-green-50', 'ring-2', 'ring-green-200');

      // Actualizar datos
      particion.vehiculoId = vehiculo.id;
      particion.vehiculoInfo = vehiculo;

      // Actualizar asignaciones actuales
      if (!this.asignacionesActuales[particion.id]) {
        this.asignacionesActuales[particion.id] = { particionId: particion.id };
      }
      this.asignacionesActuales[particion.id].vehiculoId = vehiculo.id;

      // Recargar grids de otras particiones
      this.actualizarDisponibilidad();

      // Actualizar visualización de capacidad
      this.actualizarVisualizacionCapacidad(cardElement, particion, vehiculo);

      // Actualizar estado
      this.actualizarEstadoAsignacion(cardElement, particion);

      // Guardar
      wizardState.saveProgress();
    },

    // Actualizar visualización de capacidad
    actualizarVisualizacionCapacidad(cardElement, particion, vehiculo) {
      const visualizacion = cardElement.querySelector('.visualizacion-capacidad');
      if (!visualizacion) return;

      visualizacion.classList.remove('hidden');

      const capacidadNum = this.extraerCapacidadNumerica(vehiculo.capacidad);
      const pesoParticion = particion.pesoTotal || 0;
      const porcentaje = (pesoParticion / capacidadNum) * 100;

      // Actualizar números
      visualizacion.querySelector('.peso-actual').textContent = pesoParticion.toFixed(1);
      visualizacion.querySelector('.capacidad-maxima').textContent = capacidadNum;
      visualizacion.querySelector('.porcentaje-capacidad').textContent = `${porcentaje.toFixed(0)}%`;

      // Actualizar barra visual
      const truckFill = visualizacion.querySelector('.truck-fill');
      const fillWidth = Math.min(porcentaje, 100) * 1.7;
      truckFill.setAttribute('width', fillWidth);

      // Actualizar el degradado dinámicamente
      const svg = visualizacion.querySelector('svg');
      let gradient = svg.querySelector('#capacityGradient');
      if (!gradient) {
        // Si no existe, buscar en defs
        gradient = svg.querySelector('linearGradient');
      }

      if (gradient && porcentaje <= 100) {
        // Limpiar stops anteriores
        gradient.innerHTML = '';

        if (porcentaje <= 60) {
          // Solo verde
          gradient.innerHTML = `
            <stop offset="0%" style="stop-color:#10b981;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#10b981;stop-opacity:1" />
        `;
        } else if (porcentaje <= 80) {
          // Verde a amarillo
          gradient.innerHTML = `
            <stop offset="0%" style="stop-color:#10b981;stop-opacity:1" />
            <stop offset="60%" style="stop-color:#10b981;stop-opacity:1" />
            <stop offset="80%" style="stop-color:#eab308;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#eab308;stop-opacity:1" />
        `;
        } else {
          // Verde, amarillo a rojo
          gradient.innerHTML = `
            <stop offset="0%" style="stop-color:#10b981;stop-opacity:1" />
            <stop offset="60%" style="stop-color:#10b981;stop-opacity:1" />
            <stop offset="80%" style="stop-color:#eab308;stop-opacity:1" />
            <stop offset="95%" style="stop-color:#ef4444;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#ef4444;stop-opacity:1" />
        `;
        }
      }
      // Actualizar estado
      const estadoElement = visualizacion.querySelector('.estado-capacidad');
      if (porcentaje <= 50) {
        estadoElement.innerHTML = '<span class="text-green-600">✅ Capacidad óptima</span>';
      } else if (porcentaje <= 75) {
        estadoElement.innerHTML = '<span class="text-yellow-600">⚠️ Cerca del límite</span>';
      } else if (porcentaje <= 100) {
        estadoElement.innerHTML = '<span class="text-orange-600">⚠️ Al límite de capacidad</span>';
      } else {
        estadoElement.innerHTML = '<span class="text-red-600">❌ Sobrecarga</span>';
      }
    },

    // Actualizar disponibilidad en todas las particiones
    actualizarDisponibilidad() {
      document.querySelectorAll('.particion-asignacion').forEach(card => {
        const particionId = card.dataset.particionId;
        const particion = wizardState.data.particiones.find(p => p.id === particionId);
        if (particion) {
          this.cargarTransportistas(card, particion);
          this.cargarVehiculos(card, particion);

          // Restaurar selecciones
          if (particion.transportistaId) {
            const transportistaCard = card.querySelector(`[data-transportista-id="${particion.transportistaId}"]`);
            if (transportistaCard) {
              transportistaCard.classList.add('border-blue-500', 'bg-blue-50', 'ring-2', 'ring-blue-200');
            }
          }

          if (particion.vehiculoId) {
            const vehiculoCard = card.querySelector(`[data-vehiculo-id="${particion.vehiculoId}"]`);
            if (vehiculoCard) {
              vehiculoCard.classList.add('border-green-500', 'bg-green-50', 'ring-2', 'ring-green-200');
            }
          }
        }
      });
    },

    // Actualizar estado de asignación
    actualizarEstadoAsignacion(cardElement, particion) {
      const estadoElement = cardElement.querySelector('.estado-asignacion');

      if (particion.transportistaId && particion.vehiculoId) {
        estadoElement.innerHTML = `
        <span class="material-symbols-rounded text-white text-sm">check_circle</span>
        <span class="text-white text-sm font-medium">Asignado</span>
      `;
        estadoElement.className = 'estado-asignacion flex items-center gap-2 px-3 py-1 bg-green-600 rounded-full';
      } else if (particion.transportistaId || particion.vehiculoId) {
        estadoElement.innerHTML = `
        <span class="material-symbols-rounded text-white text-sm">pending</span>
        <span class="text-white text-sm font-medium">Parcialmente asignado</span>
      `;
        estadoElement.className = 'estado-asignacion flex items-center gap-2 px-3 py-1 bg-yellow-600 rounded-full';
      } else {
        estadoElement.innerHTML = `
        <span class="material-symbols-rounded text-white text-sm">pending</span>
        <span class="text-white text-sm font-medium">Sin asignar</span>
      `;
        estadoElement.className = 'estado-asignacion flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full';
      }
    },

    // 🚨 FIX: Restaurar selección guardada CON gráfico
    restaurarSeleccion(particion) {
      const cardElement = document.querySelector(`[data-particion-id="${particion.id}"]`);
      if (!cardElement) return;

      // Restaurar transportista
      if (particion.transportistaId) {
        const transportista = this.transportistasCache.find(t => t.id === particion.transportistaId);
        if (transportista) {
          // Actualizar asignaciones actuales
          if (!this.asignacionesActuales[particion.id]) {
            this.asignacionesActuales[particion.id] = { particionId: particion.id };
          }
          this.asignacionesActuales[particion.id].transportistaId = transportista.id;
        }
      }

      // Restaurar vehículo
      if (particion.vehiculoId) {
        const vehiculo = this.vehiculosCache.find(v => v.id === particion.vehiculoId);
        if (vehiculo) {
          // Actualizar asignaciones actuales
          if (!this.asignacionesActuales[particion.id]) {
            this.asignacionesActuales[particion.id] = { particionId: particion.id };
          }
          this.asignacionesActuales[particion.id].vehiculoId = vehiculo.id;

          // 🚨 FIX: FORZAR actualización de visualización de capacidad para restauraciones
          setTimeout(() => {
            this.actualizarVisualizacionCapacidad(cardElement, particion, vehiculo);
          }, 100);
        }
      }

      // Actualizar disponibilidad
      setTimeout(() => {
        this.actualizarDisponibilidad();
        this.actualizarEstadoAsignacion(cardElement, particion);
      }, 200);
    },

    // Validar paso 3
    validarPaso3() {
      let esValido = true;
      let primerError = null;

      for (const particion of wizardState.data.particiones) {
        if (!particion.transportistaId) {
          notificaciones.mostrar(`Debes seleccionar un transportista para la Partición ${paso2Manager.obtenerNumeroParticion(particion.id)}`, 'error');
          if (!primerError) {
            primerError = document.querySelector(`[data-particion-id="${particion.id}"]`);
          }
          esValido = false;
        }

        if (!particion.vehiculoId) {
          notificaciones.mostrar(`Debes seleccionar un vehículo para la Partición ${paso2Manager.obtenerNumeroParticion(particion.id)}`, 'error');
          if (!primerError) {
            primerError = document.querySelector(`[data-particion-id="${particion.id}"]`);
          }
          esValido = false;
        }
      }

      if (!esValido && primerError) {
        primerError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      return esValido;
    },

    // Guardar datos
    guardarDatos() {
      // Los datos ya se guardan en tiempo real con cada selección
      wizardState.saveProgress();
      console.log('✅ Asignaciones guardadas');
    }
  };

  // =====================================
  // ✅ PASO 4: CONFIRMACIÓN Y CREACIÓN DE ENVÍO
  // =====================================

  const paso4Manager = {
    _iniciado: false,

    // Inicializar
    init() {
      console.log('🚀 Inicializando Paso 4...');

      this._iniciado = true;

      // Configurar eventos
      this.configurarEventos();

      // Generar resumen
      this.generarResumen();

      console.log('✅ Paso 4 inicializado');
    },

    // Configurar eventos
    configurarEventos() {
      // Botón confirmar envío
      const btnConfirmar = document.querySelector('#btn-confirmar-envio');
      if (btnConfirmar) {
        btnConfirmar.replaceWith(btnConfirmar.cloneNode(true));
        const btnNuevo = document.querySelector('#btn-confirmar-envio');
        btnNuevo.addEventListener('click', () => this.crearEnvio());
      }

      // Botón volver
      const btnVolver = document.querySelector('#btn-volver-paso-3-inferior');
      if (btnVolver) {
        btnVolver.addEventListener('click', () => gestionPasos.retroceder());
      }
    },

    // Generar resumen completo
    generarResumen() {
      // Ubicaciones
      document.querySelector('#resumen-origen').textContent = wizardState.data.origen?.name || 'No especificado';
      document.querySelector('#resumen-destino').textContent = wizardState.data.destino?.name || 'No especificado';

      // Contenedor de particiones
      const contenedor = document.querySelector('#resumen-particiones-final');
      contenedor.innerHTML = '';

      let totalParticiones = 0;
      let totalPeso = 0;
      let totalProductos = 0;

      // Crear resumen para cada partición
      wizardState.data.particiones.forEach((particion, index) => {
        totalParticiones++;

        const card = document.createElement('div');
        card.className = 'bg-white rounded-xl shadow-sm p-6';

        // Calcular totales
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

        // Obtener información del transportista y vehículo
        const transportista = paso3Manager.transportistasCache?.find(t => t.id === particion.transportistaId);
        const vehiculo = paso3Manager.vehiculosCache?.find(v => v.id === particion.vehiculoId);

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
              <span class="font-medium">Tipo transporte:</span> ${paso2Manager.tiposTransporteCache?.find(t => t.id === particion.tipoTransporte)?.nombre || '-'}
            </p>
          </div>
          <div class="space-y-2">
            <p class="text-sm text-gray-600">
              <span class="font-medium">Transportista:</span> ${transportista ? `${transportista.nombre} ${transportista.apellido}` : '-'}
            </p>
            <p class="text-sm text-gray-600">
              <span class="font-medium">Vehículo:</span> ${vehiculo ? `${vehiculo.tipo} (${vehiculo.placa})` : '-'}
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

      // Actualizar totales
      document.querySelector('#total-particiones').textContent = totalParticiones;
      document.querySelector('#total-peso').textContent = `${totalPeso.toFixed(1)} kg`;
      document.querySelector('#total-productos').textContent = totalProductos;
    },

    // Crear envío
    async crearEnvio() {
      const btnConfirmar = document.querySelector('#btn-confirmar-envio');

      // Deshabilitar botón y mostrar loading
      btnConfirmar.disabled = true;
      btnConfirmar.innerHTML = `
      <span class="material-symbols-rounded animate-spin">sync</span>
      <span>Creando envío...</span>
    `;

      try {
        // Preparar datos para el API
        const datosEnvio = {
          id_usuario_cliente: parseInt(wizardState.clienteId),
          ubicacion: {
            nombreOrigen: wizardState.data.origen.name,
            coordenadasOrigen: wizardState.data.origen.coords,
            nombreDestino: wizardState.data.destino.name,
            coordenadasDestino: wizardState.data.destino.coords,
            rutaGeoJSON: wizardState.data.ruta
          },
          particiones: wizardState.data.particiones.map(particion => ({
            id_tipo_transporte: particion.tipoTransporte,
            id_transportista: particion.transportistaId,
            id_vehiculo: particion.vehiculoId,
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

        console.log('📤 Enviando datos:', datosEnvio);

        // Hacer la petición
        const token = localStorage.getItem('token');
        const response = await fetch(buildUrl('/envios/admin/crear-completo'), {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(datosEnvio)
        });

        const resultado = await response.json();

        if (response.ok) {
          console.log('✅ Envío creado:', resultado);
          // Limpiar progreso guardado
          wizardState.clearProgress();

          // Mostrar modal de confirmación
          this.mostrarModalConfirmacion(datosEnvio);

        } else {
          throw new Error(resultado.error || 'Error al crear el envío');
        }

      } catch (error) {
        console.error('❌ Error:', error);
        notificaciones.mostrar(error.message || 'Error al crear el envío', 'error');

        // Restaurar botón
        btnConfirmar.disabled = false;
        btnConfirmar.innerHTML = `
        <span class="material-symbols-rounded">check_circle</span>
        <span>Crear Envío</span>
      `;
      }
    },

    // Mostrar modal de confirmación

    mostrarModalConfirmacion(datosEnvio) {
      // Función auxiliar $ (igual que en clientes)
      const $ = (id) => document.getElementById(id);

      const modal = $('modal-confirmacion-envio');
      const modalContent = $('modal-content-confirmacion');

      // Obtener datos para mostrar
      const primeraParticion = datosEnvio.particiones[0];
      const origen = datosEnvio.ubicacion.nombreOrigen;
      const destino = datosEnvio.ubicacion.nombreDestino;

      // Llenar contenido del modal
      $('texto-origen-modal').textContent = `Recogida en ${origen}`;
      $('texto-destino-modal').textContent = `Entrega en ${destino}`;
      $('texto-hora-recogida-modal').textContent =
          `Fecha: ${primeraParticion.recogidaEntrega.fecha_recogida} — ${primeraParticion.recogidaEntrega.hora_recogida}`;
      $('texto-hora-entrega-modal').textContent =
          `Fecha: ${primeraParticion.recogidaEntrega.fecha_recogida} — ${primeraParticion.recogidaEntrega.hora_entrega}`;

      // Mostrar modal con animación
      modal.classList.remove('hidden');
      modal.classList.add('flex');

      setTimeout(() => {
        modalContent.classList.remove('scale-95', 'opacity-0');
        modalContent.classList.add('scale-100', 'opacity-100');

        // Animar el checkmark después de que el modal aparezca
        const checkIcon = modal.querySelector('.material-symbols-rounded');
        if (checkIcon) {
          checkIcon.classList.add('checkmark-animated');
        }
      }, 50);

      // Configurar eventos de botones (igual que en clientes)
      $('btn-volver-envios-modal').onclick = () => {
        if (typeof cargarVista !== 'undefined') {
          cargarVista('envios'); // Vista principal de envíos
        } else {
          window.location.href = '/admin.html';
        }
      };

      $('btn-nuevo-envio-modal').onclick = () => {
        window.location.reload();
      };
    },

// Cerrar modal
    cerrarModal() {
      const modal = document.getElementById('modal-confirmacion-envio');
      const modalContent = document.getElementById('modal-content-confirmacion');

      modalContent.classList.add('scale-95', 'opacity-0');
      modalContent.classList.remove('scale-100', 'opacity-100');

      setTimeout(() => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }, 300);
    }
  };

  // =====================================
  // 🌐 EXPORTAR FUNCIONES GLOBALES
  // =====================================

  // Hacer sistemas disponibles globalmente
  window.gestionPasos = gestionPasos;
  window.wizardState = wizardState;
  window.userProgressManager = userProgressManager;
  window.progressModal = progressModal;

})();

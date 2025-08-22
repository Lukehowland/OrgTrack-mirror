(function () {
  'use strict';

  // =====================================
  // 🔧 CONFIGURACIÓN Y VARIABLES
  // =====================================

  // Using centralized API configuration
  const token = localStorage.getItem("token");

  let enviosCache = [];
  let enviosFiltrados = [];
  let tabActual = 'pendientes';
  let busquedaActual = '';
  let filtrosAdicionales = {
    fecha: '',
    cliente: ''
  };

  // =====================================
  // 🔐 UTILIDADES DE AUTENTICACIÓN
  // =====================================

  function obtenerRolDesdeToken(token) {
    try {
      const payloadBase64 = token.split('.')[1];
      const payload = JSON.parse(atob(payloadBase64));
      return payload.rol;
    } catch (e) {
      console.error('Error al decodificar el token:', e);
      return null;
    }
  }

  const rolUsuario = obtenerRolDesdeToken(token);

  // =====================================
  // 📡 LLAMADAS A LA API
  // =====================================

  async function obtenerEnvios() {
    mostrarLoading(true);

    try {
      const res = await fetch(buildUrl('/envios'), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!res.ok) {
        throw new Error("No se pudo obtener los envíos");
      }

      const envios = await res.json();
      enviosCache = envios;
      return envios;
    } catch (err) {
      console.error("Error al obtener los envíos:", err);
      mostrarError('Error al cargar los envíos');
      return [];
    } finally {
      mostrarLoading(false);
    }
  }

  // =====================================
  // 🎨 GENERACIÓN DE UI
  // =====================================

  function generarEstadisticas() {
    const container = document.getElementById('estadisticas-envios');
    if (!container) return;

    const stats = {
      pendientes: enviosCache.filter(e => e.estado === 'Pendiente').length,
      asignados: enviosCache.filter(e => e.estado === 'Asignado').length,
      enCurso: enviosCache.filter(e => e.estado === 'En curso' || e.estado === 'Parcialmente completado').length,
      completados: enviosCache.filter(e => e.estado === 'Entregado').length
    };

    container.innerHTML = `
      <div class="stat-card bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-5 border border-yellow-200 hover:shadow-lg transition-all duration-300 transform hover:scale-105" style="animation-delay: 0ms">
        <div class="flex items-center justify-between mb-3">
          <div class="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-md">
            <span class="material-symbols-rounded text-yellow-600 text-xl">schedule</span>
          </div>
          <span class="text-yellow-600 text-xs font-bold uppercase tracking-wider">Pendientes</span>
        </div>
        <p class="text-3xl font-bold text-gray-900 mb-1">${stats.pendientes}</p>
        <p class="text-xs text-gray-600">Esperando asignación</p>
      </div>

      <div class="stat-card bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-5 border border-purple-200 hover:shadow-lg transition-all duration-300 transform hover:scale-105" style="animation-delay: 100ms">
        <div class="flex items-center justify-between mb-3">
          <div class="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-md">
            <span class="material-symbols-rounded text-purple-600 text-xl">assignment</span>
          </div>
          <span class="text-purple-600 text-xs font-bold uppercase tracking-wider">Asignados</span>
        </div>
        <p class="text-3xl font-bold text-gray-900 mb-1">${stats.asignados}</p>
        <p class="text-xs text-gray-600">Listos para recoger</p>
      </div>

      <div class="stat-card bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-5 border border-blue-200 hover:shadow-lg transition-all duration-300 transform hover:scale-105" style="animation-delay: 200ms">
        <div class="flex items-center justify-between mb-3">
          <div class="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-md">
            <span class="material-symbols-rounded text-blue-600 text-xl">local_shipping</span>
          </div>
          <span class="text-blue-600 text-xs font-bold uppercase tracking-wider">En Curso</span>
        </div>
        <p class="text-3xl font-bold text-gray-900 mb-1">${stats.enCurso}</p>
        <p class="text-xs text-gray-600">En tránsito</p>
      </div>

      <div class="stat-card bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-5 border border-green-200 hover:shadow-lg transition-all duration-300 transform hover:scale-105" style="animation-delay: 300ms">
        <div class="flex items-center justify-between mb-3">
          <div class="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-md">
            <span class="material-symbols-rounded text-green-600 text-xl">check_circle</span>
          </div>
          <span class="text-green-600 text-xs font-bold uppercase tracking-wider">Completados</span>
        </div>
        <p class="text-3xl font-bold text-gray-900 mb-1">${stats.completados}</p>
        <p class="text-xs text-gray-600">Entregados con éxito</p>
      </div>
    `;
  }

  function generarCards(envios) {
    const container = document.getElementById('cards-container');
    const emptyState = document.getElementById('empty-state');

    if (!container) return;

    container.innerHTML = '';

    if (envios.length === 0) {
      container.classList.add('hidden');
      emptyState.classList.remove('hidden');
      return;
    }

    container.classList.remove('hidden');
    emptyState.classList.add('hidden');

    envios.forEach((envio, index) => {
      const card = crearCardEnvio(envio, index);
      container.appendChild(card);
    });
  }

  function crearCardEnvio(envio, index) {
    const card = document.createElement('div');
    card.className = 'card-envio bg-white rounded-xl shadow-md hover:shadow-xl p-0 cursor-pointer transition-all duration-300 border border-gray-100 overflow-hidden group';
    card.style.animationDelay = `${index * 50}ms`;

    // Obtener fecha de recogida de las particiones
    let fechaRecogida = null;
    let horaRecogida = '—';
    let horaEntrega = '—';

    if (envio.particiones && envio.particiones.length > 0 && envio.particiones[0].recogidaEntrega) {
      const recogidaEntrega = envio.particiones[0].recogidaEntrega;

      if (recogidaEntrega.fecha_recogida) {
        fechaRecogida = new Date(recogidaEntrega.fecha_recogida);
      }

      horaRecogida = formatearHora(recogidaEntrega.hora_recogida);
      horaEntrega = formatearHora(recogidaEntrega.hora_entrega);
    }

    const fecha = fechaRecogida ? fechaRecogida.toLocaleDateString('es-ES', {
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    }) : '—';

    const nombreOrigen = envio.nombre_origen || 'Origen desconocido';
    const nombreDestino = envio.nombre_destino || 'Destino desconocido';

    const creador = `${envio.nombre_usuario} ${envio.apellido_usuario}`;

    const estadoConfig = obtenerConfigEstado(envio.estado);

    // Calcular productos totales y peso total desde las particiones
    let productosTotal = 0;
    let pesoTotal = 0;

    if (envio.particiones) {
      envio.particiones.forEach(particion => {
        if (particion.cargas) {
          particion.cargas.forEach(carga => {
            productosTotal += carga.cantidad || 0;
            pesoTotal += (carga.peso || 0) * (carga.cantidad || 0);
          });
        }
      });
    }

    // Formatear el peso total
    const pesoFormateado = pesoTotal >= 1000 ? `${(pesoTotal / 1000).toFixed(1)} ton` : `${pesoTotal.toFixed(1)} kg`;

    card.innerHTML = `
      <!-- Header con gradiente según estado -->
      <div class="h-1.5 ${estadoConfig.gradient}"></div>

      <div class="p-5">
        <!-- Header con ID y Estado -->
        <div class="flex items-start justify-between mb-4">
          <div>
            <div class="flex items-center gap-3 mb-1">
              <span class="text-xl font-bold text-gray-900">#${envio.id}</span>
              <span class="${estadoConfig.badgeClass} px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-sm">
                <span class="material-symbols-rounded text-xs">${estadoConfig.icon}</span>
                ${envio.estado}
              </span>
            </div>
            <p class="text-xs text-gray-500 flex items-center gap-1">
              <span class="material-symbols-rounded text-sm">calendar_today</span>
              ${fecha}
            </p>
          </div>
          <span class="material-symbols-rounded text-gray-300 text-xl group-hover:text-gray-400 card-arrow transition-all duration-300">arrow_forward</span>
        </div>

        <!-- Ruta visual -->
        <div class="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-4 mb-4">
          <div class="space-y-3">
            <!-- Origen -->
            <div class="flex items-start gap-3">
              <div class="relative">
                <div class="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <div class="w-3 h-3 bg-green-500 rounded-full ${envio.estado === 'Pendiente' ? 'animate-pulse' : ''}"></div>
                </div>
                <div class="absolute top-10 left-1/2 -translate-x-1/2 w-0.5 h-6 ${
        envio.estado === 'Entregado' ? 'bg-green-400' :
            envio.estado === 'En curso' ? 'bg-blue-400' :
                'bg-gray-300'
    }"></div>
              </div>
              <div class="flex-1">
                <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Recogida • ${horaRecogida}</p>
                <p class="text-sm font-semibold text-gray-900 line-clamp-2">${nombreOrigen}</p>
              </div>
            </div>

            <!-- Destino -->
            <div class="flex items-start gap-3">
              <div class="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <div class="w-3 h-3 bg-red-500 rounded-full ${
        envio.estado === 'En curso' || envio.estado === 'Asignado' ? 'animate-pulse' : ''
    }"></div>
              </div>
              <div class="flex-1">
                <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Entrega • ${horaEntrega}</p>
                <p class="text-sm font-semibold text-gray-900 line-clamp-2">${nombreDestino}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Info adicional -->
        <div class="grid grid-cols-2 gap-3 mb-4">
          <div class="flex items-center gap-2">
            <div class="w-7 h-7 bg-blue-50 rounded-lg flex items-center justify-center">
              <span class="material-symbols-rounded text-blue-600 text-xs">inventory_2</span>
            </div>
            <div>
              <p class="text-xs text-gray-500">Productos</p>
              <p class="text-sm font-semibold text-gray-900">${productosTotal} items</p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <div class="w-7 h-7 bg-purple-50 rounded-lg flex items-center justify-center">
              <span class="material-symbols-rounded text-purple-600 text-xs">fitness_center</span>
            </div>
            <div>
              <p class="text-xs text-gray-500">Peso total</p>
              <p class="text-sm font-semibold text-gray-900">${pesoFormateado}</p>
            </div>
          </div>
        </div>

        <!-- Footer con creador -->
        <div class="border-t pt-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 bg-gradient-to-br ${
        envio.rol_usuario === 'admin' ? 'from-blue-400 to-blue-600' : 'from-gray-400 to-gray-600'
    } rounded-full flex items-center justify-center shadow-md">
                <span class="material-symbols-rounded text-white text-xs">
                  ${envio.rol_usuario === 'admin' ? 'shield' : 'person'}
                </span>
              </div>
              <div>
                <p class="text-sm font-semibold text-gray-900">${creador}</p>
                <p class="text-xs text-gray-500 flex items-center gap-1">
                  <span class="material-symbols-rounded text-xs">verified</span>
                  ${envio.rol_usuario === 'admin' ? 'Administrador' : 'Cliente verificado'}
                </p>
              </div>
            </div>

            <button class="opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-1.5 bg-blue-50 hover:bg-blue-100 rounded-lg" onclick="event.stopPropagation()">
              <span class="material-symbols-rounded text-blue-600 text-sm">visibility</span>
            </button>
          </div>
        </div>
      </div>
    `;

    card.addEventListener('click', () => {
      localStorage.setItem('envioEnSeguimiento', envio.id);

      if (envio.estado === 'Pendiente' && rolUsuario === 'admin') {
        cargarVista('asignar');
      } else {
        cargarVista('seguimiento_envio');
      }
    });

    return card;
  }

  // =====================================
  // 🛠️ FUNCIONES AUXILIARES
  // =====================================

  function formatearHora(hora) {
    if (!hora) return '—';

    try {
      // Si es una hora ISO con fecha completa
      if (hora.includes('T')) {
        const date = new Date(hora);
        return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
      }

      // Si es solo hora en formato HH:mm:ss
      if (hora.includes(':')) {
        return hora.substring(0, 5);
      }

      return '—';
    } catch (e) {
      console.error('Error al formatear hora:', e);
      return '—';
    }
  }

  function obtenerConfigEstado(estado) {
    const configs = {
      'Pendiente': {
        badgeClass: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
        icon: 'schedule',
        gradient: 'bg-gradient-to-r from-yellow-400 to-yellow-500'
      },
      'Asignado': {
        badgeClass: 'bg-purple-100 text-purple-800 border border-purple-200',
        icon: 'assignment',
        gradient: 'bg-gradient-to-r from-purple-400 to-purple-500'
      },
      'En curso': {
        badgeClass: 'bg-blue-100 text-blue-800 border border-blue-200',
        icon: 'local_shipping',
        gradient: 'bg-gradient-to-r from-blue-400 to-blue-500'
      },
      'Parcialmente completado': {
        badgeClass: 'bg-orange-100 text-orange-800 border border-orange-200',
        icon: 'pending',
        gradient: 'bg-gradient-to-r from-orange-400 to-orange-500'
      },
      'Entregado': {
        badgeClass: 'bg-green-100 text-green-800 border border-green-200',
        icon: 'check_circle',
        gradient: 'bg-gradient-to-r from-green-400 to-green-500'
      }
    };

    return configs[estado] || {
      badgeClass: 'bg-gray-100 text-gray-800 border border-gray-200',
      icon: 'help',
      gradient: 'bg-gradient-to-r from-gray-400 to-gray-500'
    };
  }

  function mostrarLoading(show) {
    const loading = document.getElementById('loading-container');
    const cards = document.getElementById('cards-container');

    if (show) {
      loading?.classList.remove('hidden');
      cards?.classList.add('hidden');
    } else {
      loading?.classList.add('hidden');
      cards?.classList.remove('hidden');
    }
  }

  function mostrarError(mensaje) {
    console.error(mensaje);
    // Aquí podrías implementar una notificación toast si tienes un sistema de notificaciones
  }

  // =====================================
  // 🔍 SISTEMA DE FILTRADO
  // =====================================

  function filtrarEnvios() {
    let filtrados = [...enviosCache];

    // Filtrar por tab actual
    switch (tabActual) {
      case 'pendientes':
        filtrados = filtrados.filter(e => e.estado === 'Pendiente');
        break;
      case 'asignados':
        filtrados = filtrados.filter(e => e.estado === 'Asignado');
        break;
      case 'en-curso':
        filtrados = filtrados.filter(e =>
            e.estado === 'En curso' || e.estado === 'Parcialmente completado'
        );
        break;
      case 'completados':
        filtrados = filtrados.filter(e => e.estado === 'Entregado');
        break;
    }

    // Filtrar por búsqueda
    if (busquedaActual) {
      const busqueda = busquedaActual.toLowerCase();
      filtrados = filtrados.filter(envio => {
        return (
            envio.id.toString().includes(busqueda) ||
            (envio.nombre_usuario && envio.nombre_usuario.toLowerCase().includes(busqueda)) ||
            (envio.apellido_usuario && envio.apellido_usuario.toLowerCase().includes(busqueda)) ||
            (envio.nombre_origen && envio.nombre_origen.toLowerCase().includes(busqueda)) ||
            (envio.nombre_destino && envio.nombre_destino.toLowerCase().includes(busqueda))
        );
      });
    }

    // Filtros adicionales (fecha, cliente)
    if (filtrosAdicionales.fecha) {
      filtrados = aplicarFiltroFecha(filtrados, filtrosAdicionales.fecha);
    }

    if (filtrosAdicionales.cliente) {
      filtrados = filtrados.filter(e =>
          e.id_usuario === parseInt(filtrosAdicionales.cliente)
      );
    }

    enviosFiltrados = filtrados;
    generarCards(filtrados);
    actualizarContadores();
  }

  function aplicarFiltroFecha(envios, filtro) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    return envios.filter(envio => {
      // Buscar fecha de recogida en las particiones
      let fechaRecogida = null;

      if (envio.particiones && envio.particiones.length > 0) {
        const recogidaEntrega = envio.particiones[0].recogidaEntrega;
        if (recogidaEntrega && recogidaEntrega.fecha_recogida) {
          fechaRecogida = new Date(recogidaEntrega.fecha_recogida);
          fechaRecogida.setHours(0, 0, 0, 0);
        }
      }

      if (!fechaRecogida) return false;

      switch (filtro) {
        case 'hoy':
          return fechaRecogida.getTime() === hoy.getTime();

        case 'semana':
          const inicioSemana = new Date(hoy);
          inicioSemana.setDate(hoy.getDate() - hoy.getDay());
          return fechaRecogida >= inicioSemana;

        case 'mes':
          const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
          return fechaRecogida >= inicioMes;

        default:
          return true;
      }
    });
  }

  function actualizarContadores() {
    // Solo mostrar el contador en la tab de pendientes
    const badgePendientes = document.querySelector('#tab-pendientes .badge-count');
    if (badgePendientes) {
      const countPendientes = enviosCache.filter(e => e.estado === 'Pendiente').length;
      badgePendientes.textContent = countPendientes;
      badgePendientes.classList.toggle('hidden', countPendientes === 0);
    }

    // Ocultar badges de las otras tabs
    ['asignados', 'en-curso', 'completados'].forEach(tab => {
      const badge = document.querySelector(`#tab-${tab} .badge-count`);
      if (badge) {
        badge.classList.add('hidden');
      }
    });
  }

  function llenarSelectClientes() {
    const select = document.getElementById('filtro-cliente');
    if (!select) return;

    const clientesMap = new Map();
    enviosCache.forEach(envio => {
      if (envio.id_usuario) {
        const key = `${envio.nombre_usuario} ${envio.apellido_usuario}`;
        clientesMap.set(envio.id_usuario, key);
      }
    });

    select.innerHTML = '<option value="">Todos los clientes</option>';
    clientesMap.forEach((nombre, id) => {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = nombre;
      select.appendChild(option);
    });
  }

  // =====================================
  // 📌 EVENT LISTENERS
  // =====================================

  function configurarEventListeners() {
    // Tabs
    document.querySelectorAll('.tab-envio').forEach(tab => {
      tab.addEventListener('click', function() {
        const tabId = this.id.replace('tab-', '');
        cambiarTab(tabId);
      });
    });

    // Búsqueda
    const inputBusqueda = document.getElementById('busqueda-envios');
    const btnLimpiarBusqueda = document.getElementById('limpiar-busqueda');

    inputBusqueda?.addEventListener('input', function() {
      busquedaActual = this.value;
      if (busquedaActual) {
        btnLimpiarBusqueda.classList.remove('invisible', 'opacity-0');
        btnLimpiarBusqueda.classList.add('opacity-100');
      } else {
        btnLimpiarBusqueda.classList.add('invisible', 'opacity-0');
        btnLimpiarBusqueda.classList.remove('opacity-100');
      }
      filtrarEnvios();
    });

    btnLimpiarBusqueda?.addEventListener('click', function() {
      inputBusqueda.value = '';
      busquedaActual = '';
      this.classList.add('invisible', 'opacity-0');
      this.classList.remove('opacity-100');
      filtrarEnvios();
    });

    // Filtros adicionales
    document.getElementById('filtro-fecha')?.addEventListener('change', function() {
      filtrosAdicionales.fecha = this.value;
      filtrarEnvios();
    });

    document.getElementById('filtro-cliente')?.addEventListener('change', function() {
      filtrosAdicionales.cliente = this.value;
      filtrarEnvios();
    });

    // Toggle filtros con animación mejorada
    const btnToggleFiltros = document.getElementById('btn-toggle-filtros');
    const filtrosContainer = document.getElementById('filtros-adicionales');
    const mainContent = document.getElementById('main-content');

    btnToggleFiltros?.addEventListener('click', function() {
      filtrosContainer.classList.toggle('hidden');
      this.classList.toggle('rotate-180');

      // Ajustar el padding del main content
      if (!filtrosContainer.classList.contains('hidden')) {
        mainContent.classList.add('filtros-abiertos');
      } else {
        mainContent.classList.remove('filtros-abiertos');
      }
    });

    // Botón limpiar filtros avanzados
    document.getElementById('btn-limpiar-filtros-avanzados')?.addEventListener('click', function() {
      document.getElementById('filtro-fecha').value = '';
      document.getElementById('filtro-cliente').value = '';
      filtrosAdicionales = { fecha: '', cliente: '' };
      filtrarEnvios();
    });

    // Botón limpiar filtros del empty state
    document.getElementById('btn-limpiar-filtros')?.addEventListener('click', function() {
      document.getElementById('busqueda-envios').value = '';
      document.getElementById('filtro-fecha').value = '';
      document.getElementById('filtro-cliente').value = '';
      busquedaActual = '';
      filtrosAdicionales = { fecha: '', cliente: '' };

      const btnLimpiarBusqueda = document.getElementById('limpiar-busqueda');
      btnLimpiarBusqueda?.classList.add('invisible', 'opacity-0');

      filtrarEnvios();
    });

    // Botón crear envío (solo admin)
    if (rolUsuario === 'admin') {
      const btnCrear = document.getElementById('btn-crear-envio');
      btnCrear?.classList.remove('hidden');
      btnCrear?.addEventListener('click', () => {
        cargarVista('crear_envio_admin');
      });
    }
  }

  function cambiarTab(nuevoTab) {
    tabActual = nuevoTab;

    // Actualizar estilos de tabs
    document.querySelectorAll('.tab-envio').forEach(tab => {
      tab.classList.remove('active');
      const indicator = tab.querySelector('.tab-indicator');
      indicator.style.transform = 'scaleX(0)';
    });

    const tabActiva = document.getElementById(`tab-${nuevoTab}`);
    tabActiva?.classList.add('active');
    const indicator = tabActiva?.querySelector('.tab-indicator');
    if (indicator) {
      indicator.style.transform = 'scaleX(1)';
    }

    filtrarEnvios();
  }


  // =====================================
  // 🚀 INICIALIZACIÓN
  // =====================================

  async function inicializar() {
    mostrarLoading(true);

    await obtenerEnvios();
    generarEstadisticas();
    llenarSelectClientes();
    configurarEventListeners();
    cambiarTab('pendientes');
    actualizarContadores();

    mostrarLoading(false);
  }

  // Iniciar cuando el DOM esté listo
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
  } else {
    inicializar();
  }



})();

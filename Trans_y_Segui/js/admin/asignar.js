(async function () {
  'use strict';

  // =====================================
  // 🔧 CONFIGURACIÓN Y VARIABLES
  // =====================================

  const idEnvio = localStorage.getItem("envioEnSeguimiento");
  const token = localStorage.getItem("token");

  let envioData = null;
  let asignaciones = {};
  let transportistasData = [];
  let vehiculosData = [];

  // =====================================
  // 🚀 INICIALIZACIÓN
  // =====================================

  async function inicializar() {
    if (!idEnvio || !token) {
      alert("No se encontró el envío o el token");
      cargarVista('envios');
      return;
    }

    // Cargar Leaflet si no está cargado
    await cargarLeaflet();

    // Cargar datos
    await Promise.all([
      cargarDatosEnvio(),
      cargarTransportistas(),
      cargarVehiculos()
    ]);

    // Configurar event listeners
    configurarEventListeners();
  }

  // =====================================
  // 📦 CARGA DE RECURSOS
  // =====================================

  function cargarLeaflet() {
    return new Promise((resolve) => {
      if (window.L) {
        resolve();
        return;
      }

      // CSS
      if (!document.querySelector('link[href*="leaflet"]')) {
        const leafletCss = document.createElement("link");
        leafletCss.rel = "stylesheet";
        leafletCss.href = "https://unpkg.com/leaflet/dist/leaflet.css";
        document.head.appendChild(leafletCss);
      }

      // JS
      const leafletScript = document.createElement("script");
      leafletScript.src = "https://unpkg.com/leaflet/dist/leaflet.js";
      leafletScript.onload = resolve;
      document.head.appendChild(leafletScript);
    });
  }

  // =====================================
  // 📡 LLAMADAS A LA API
  // =====================================

  async function cargarDatosEnvio() {
    try {
      const res = await fetch(buildUrl(`/envios/${idEnvio}`), {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error("Error al obtener el envío");

      envioData = await res.json();
      mostrarInformacionEnvio();
      mostrarParticiones();
    } catch (err) {
      console.error("Error al cargar envío:", err);
      alert("Error al cargar los datos del envío");
    }
  }

  async function cargarTransportistas() {
    try {
      const res = await fetch(buildUrl("/transportistas"), {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error("Error al obtener transportistas");
      transportistasData = await res.json();
    } catch (err) {
      console.error("Error al cargar transportistas:", err);
    }
  }

  async function cargarVehiculos() {
    try {
      const res = await fetch(buildUrl("/vehiculos"), {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error("Error al obtener vehículos");
      vehiculosData = await res.json();
    } catch (err) {
      console.error("Error al cargar vehículos:", err);
    }
  }

  // =====================================
  // 🎨 RENDERIZADO DE UI
  // =====================================

  function mostrarInformacionEnvio() {
    const container = document.getElementById('info-envio');

    const estadoConfig = obtenerConfigEstado(envioData.estado);

    container.innerHTML = `
      <div class="flex items-start justify-between mb-4">
        <div>
          <div class="flex items-center gap-3 mb-2">
            <h2 class="text-2xl font-bold text-gray-900">Envío #${envioData.id}</h2>
            <span class="${estadoConfig.badgeClass} px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
              <span class="material-symbols-rounded text-sm">${estadoConfig.icon}</span>
              ${envioData.estado}
            </span>
          </div>
          <p class="text-sm text-gray-600">
            Creado por: <span class="font-medium">${envioData.nombre_usuario} ${envioData.apellido_usuario}</span>
            <span class="mx-2">•</span>
            <span>${formatearFecha(envioData.fecha_creacion, true)}</span>
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- Origen -->
        <div class="bg-green-50 rounded-xl p-4 border border-green-200">
          <div class="flex items-center gap-2 mb-2">
            <div class="w-3 h-3 bg-green-500 rounded-full"></div>
            <h3 class="text-sm font-semibold text-green-900">Origen</h3>
          </div>
          <p class="text-sm text-gray-700">${envioData.nombre_origen || 'No especificado'}</p>
        </div>

        <!-- Destino -->
        <div class="bg-red-50 rounded-xl p-4 border border-red-200">
          <div class="flex items-center gap-2 mb-2">
            <div class="w-3 h-3 bg-red-500 rounded-full"></div>
            <h3 class="text-sm font-semibold text-red-900">Destino</h3>
          </div>
          <p class="text-sm text-gray-700">${envioData.nombre_destino || 'No especificado'}</p>
        </div>
      </div>
    `;
  }

  function mostrarParticiones() {
    const container = document.getElementById('particiones-container');
    container.innerHTML = '';

    envioData.particiones.forEach((particion, index) => {
      const particionElement = crearParticionElement(particion, index);
      container.appendChild(particionElement);

      // Inicializar mapa después de renderizar
      setTimeout(() => {
        inicializarMapa(particion.id_asignacion, envioData);
      }, 300);

      // Mostrar transportistas y vehículos
      mostrarTransportistas(particion.id_asignacion);
      mostrarVehiculos(particion.id_asignacion);
    });
  }

  function crearParticionElement(particion, index) {
    const template = document.getElementById('particion-template');
    const clone = template.content.cloneNode(true);

    const card = clone.querySelector('.particion-card');
    card.style.animationDelay = `${index * 100}ms`;

    // Información básica
    clone.querySelector('.particion-titulo').textContent = `Partición ${index + 1}`;
    clone.querySelector('.particion-estado').textContent = `Estado: ${particion.estado}`;

    // Badge de estado
    const badge = clone.querySelector('.particion-badge');
    const estadoConfig = obtenerConfigEstado(particion.estado);
    badge.className = `${estadoConfig.badgeClass} px-3 py-1 rounded-full text-xs font-semibold`;
    badge.textContent = particion.estado;

    // Información de ruta
    clone.querySelector('.particion-origen').textContent = envioData.nombre_origen || 'No especificado';
    clone.querySelector('.particion-destino').textContent = envioData.nombre_destino || 'No especificado';

    // Fechas y horas
    const recogidaEntrega = particion.recogidaEntrega || {};
    clone.querySelector('.particion-fecha-recogida').textContent = formatearFecha(recogidaEntrega.fecha_recogida);
    clone.querySelector('.particion-hora-recogida').textContent = formatearHora(recogidaEntrega.hora_recogida);
    clone.querySelector('.particion-fecha-entrega').textContent = formatearFecha(recogidaEntrega.fecha_recogida);
    clone.querySelector('.particion-hora-entrega').textContent = formatearHora(recogidaEntrega.hora_entrega);

    // Instrucciones
    clone.querySelector('.particion-instrucciones-recogida').textContent =
        recogidaEntrega.instrucciones_recogida || 'Sin instrucciones especiales';
    clone.querySelector('.particion-instrucciones-entrega').textContent =
        recogidaEntrega.instrucciones_entrega || 'Sin instrucciones especiales';

    // Cargas
    const cargasContainer = clone.querySelector('.particion-cargas');
    let totalItems = 0;
    let totalPeso = 0;

    (particion.cargas || []).forEach(carga => {
      totalItems += carga.cantidad || 0;
      totalPeso += (carga.peso || 0) * (carga.cantidad || 0);

      const cargaDiv = document.createElement('div');
      cargaDiv.className = 'flex justify-between items-center text-sm';
      cargaDiv.innerHTML = `
        <span class="text-gray-700">
          ${carga.tipo} - ${carga.variedad} 
          <span class="text-xs text-gray-500">(${carga.empaquetado})</span>
        </span>
        <span class="font-medium text-gray-900">
          ${carga.cantidad} unid. • ${carga.peso * carga.cantidad} kg
        </span>
      `;
      cargasContainer.appendChild(cargaDiv);
    });

    clone.querySelector('.particion-total-items').textContent = `${totalItems} items`;
    clone.querySelector('.particion-total-peso').textContent = `${totalPeso.toFixed(1)} kg total`;

    // Tipo de transporte
    clone.querySelector('.particion-tipo-transporte').textContent =
        particion.tipoTransporte?.nombre || 'No especificado';
    clone.querySelector('.particion-tipo-descripcion').textContent =
        particion.tipoTransporte?.descripcion || '';

    // IDs para el mapa y contenedores
    clone.querySelector('.particion-mapa').id = `map-${particion.id_asignacion}`;
    clone.querySelector('.particion-transportistas').id = `transportistas-${particion.id_asignacion}`;
    clone.querySelector('.particion-vehiculos').id = `vehiculos-${particion.id_asignacion}`;

    // Guardar datos de la partición
    card.dataset.particionId = particion.id_asignacion;
    card.dataset.pesoTotal = totalPeso;

    return clone;
  }

  // =====================================

  function mostrarTransportistas(idParticion) {
    const container = document.getElementById(`transportistas-${idParticion}`);
    if (!container) return;
    container.innerHTML = '';

    // ① Dispone primero -> alfabético
    const sortedTransportistas = [...transportistasData].sort((a, b) => {
      const dispA = a.estado === "Disponible" ? 0 : 1;
      const dispB = b.estado === "Disponible" ? 0 : 1;
      if (dispA !== dispB) return dispA - dispB;
      return (a.nombre + a.apellido).localeCompare(b.nombre + b.apellido, 'es', { sensitivity: 'base' });
    });

    sortedTransportistas.forEach(transportista => {
      const disponible = transportista.estado === "Disponible";
      const card = document.createElement('div');
      card.className = `transportista-card border-2 rounded-xl p-3 cursor-pointer transition-all ${
          disponible ? 'border-gray-200 hover:border-blue-400' : 'border-gray-100 opacity-60'
      }`;
      card.dataset.id = transportista.id;

      const estadoClase = disponible ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';

      card.innerHTML = `
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
            <span class="material-symbols-rounded text-gray-600 text-lg">person</span>
          </div>
          <div>
            <p class="font-medium text-sm text-gray-900">${transportista.nombre} ${transportista.apellido}</p>
            <p class="text-xs text-gray-500">Tel: ${transportista.telefono}</p>
          </div>
        </div>
        <span class="${estadoClase} text-xs px-2 py-1 rounded-full font-medium">${transportista.estado}</span>
      </div>
    `;

      if (disponible) {
        card.addEventListener('click', () => seleccionarTransportista(idParticion, transportista));
      }

      container.appendChild(card);
    });
  }

  function mostrarVehiculos(idParticion) {
    const container = document.getElementById(`vehiculos-${idParticion}`);
    if (!container) return;
    container.innerHTML = '';

    const pesoParticion = obtenerPesoParticion(idParticion);

    // Tipo requerido para esta partición (ligero/mediano/pesado + ambiente)
    const particion = envioData.particiones?.find(p => p.id_asignacion === idParticion);
    const requiredTipo = particion?.tipoTransporte?.nombre?.toLowerCase() || null;

    // Ordenar: disponibles → coinciden con tipo requerido → resto alfabético
    const sortedVehiculos = [...vehiculosData].sort((a, b) => {
      const dispA = a.estado === "Disponible" ? 0 : 1;
      const dispB = b.estado === "Disponible" ? 0 : 1;
      if (dispA !== dispB) return dispA - dispB;

      const matchA = requiredTipo && a.tipo?.toLowerCase().includes(requiredTipo) ? 0 : 1;
      const matchB = requiredTipo && b.tipo?.toLowerCase().includes(requiredTipo) ? 0 : 1;
      if (matchA !== matchB) return matchA - matchB;

      return (a.tipo || '').localeCompare(b.tipo || '', 'es', { sensitivity: 'base' });
    });

    sortedVehiculos.forEach(vehiculo => {
      const disponible = vehiculo.estado === "Disponible";
      const tieneCapacidad = vehiculoTieneSuficienteCapacidad(vehiculo, idParticion);
      const puedeSeleccionarse = disponible && tieneCapacidad;

      const card = document.createElement('div');
      let cardClasses = 'vehiculo-card border-2 rounded-xl p-3 transition-all ';
      if (puedeSeleccionarse) {
        cardClasses += 'border-gray-200 hover:border-blue-400 cursor-pointer';
      } else if (!disponible) {
        cardClasses += 'border-gray-100 opacity-60 cursor-not-allowed';
      } else if (!tieneCapacidad) {
        cardClasses += 'border-red-200 bg-red-50 opacity-70 cursor-not-allowed';
      }
      card.className = cardClasses;
      card.dataset.id = vehiculo.id;

      const estadoClase =
          vehiculo.estado === 'Disponible' ? 'bg-green-100 text-green-800' :
              vehiculo.estado === 'En ruta' ? 'bg-blue-100 text-blue-800' :
                  'bg-red-100 text-red-800';

      const capacidadKg = calcularCapacidadVehiculo(vehiculo);
      const porcentajeUso = (pesoParticion / capacidadKg) * 100;

      card.innerHTML = `
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
            <span class="material-symbols-rounded text-gray-600 text-lg">local_shipping</span>
          </div>
          <div>
            <p class="font-medium text-sm text-gray-900">${vehiculo.tipo}</p>
            <p class="text-xs text-gray-500">Placa: ${vehiculo.placa} • Cap: ${capacidadKg.toLocaleString()} kg</p>
            ${!tieneCapacidad && disponible ? `
              <p class="text-xs text-red-600 font-medium mt-1">⚠️ Capacidad insuficiente</p>
            ` : ''}
          </div>
        </div>
        <div class="text-right">
          <span class="${estadoClase} text-xs px-2 py-1 rounded-full font-medium block mb-1">${vehiculo.estado}</span>
          <span class="text-xs ${porcentajeUso > 100 ? 'text-red-600 font-bold' : porcentajeUso > 90 ? 'text-yellow-600' : 'text-green-600'} font-medium">
            ${porcentajeUso.toFixed(0)}%
          </span>
        </div>
      </div>
    `;

      if (puedeSeleccionarse) {
        card.addEventListener('click', () => seleccionarVehiculo(idParticion, vehiculo));
      } else if (!tieneCapacidad && disponible) {
        card.addEventListener('click', () => {
          mostrarModalError(
              'Capacidad insuficiente',
              `Este vehículo no puede transportar la carga de esta partición.\n\n` +
              `Peso: ${pesoParticion.toFixed(1)} kg\nCapacidad: ${capacidadKg.toLocaleString()} kg`
          );
        });
      }

      container.appendChild(card);
    });
  }

// 🧮 FUNCIONES DE VALIDACIÓN DE CAPACIDAD
  // =====================================

  function calcularCapacidadVehiculo(vehiculo) {
    let capacidadKg = 5000; // Valor por defecto seguro

    try {
      const capacidad = vehiculo.capacidad;

      if (capacidad) {
        if (typeof capacidad === 'string') {
          const valorNumerico = parseFloat(capacidad.replace(',', '.'));
          if (!isNaN(valorNumerico)) {
            // Asume que los strings siempre son en toneladas
            capacidadKg = valorNumerico * 1000;
          }
        } else if (typeof capacidad === 'number') {
          // Asume que los números ya están en kg
          capacidadKg = capacidad;
        }
      }
    } catch (e) {
      console.error("Error procesando capacidad:", e);
      // Mantiene el valor por defecto
    }

    return capacidadKg;
  }

  function obtenerPesoParticion(idParticion) {
    const card = document.querySelector(`[data-particion-id="${idParticion}"]`);
    return card ? parseFloat(card.dataset.pesoTotal || 0) : 0;
  }

  function vehiculoTieneSuficienteCapacidad(vehiculo, idParticion) {
    const capacidadKg = calcularCapacidadVehiculo(vehiculo);
    const pesoTotal = obtenerPesoParticion(idParticion);
    return pesoTotal <= capacidadKg;
  }

  function inicializarMapa(idParticion, envio) {
    const mapId = `map-${idParticion}`;
    const mapElement = document.getElementById(mapId);

    if (!mapElement || !window.L) return;

    const map = L.map(mapId).setView(envio.coordenadas_origen, 12);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // Marcadores personalizados
    const origenIcon = L.divIcon({
      html: '<div class="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center shadow-lg"><span class="material-symbols-rounded text-white text-sm">location_on</span></div>',
      iconSize: [32, 32],
      className: 'custom-marker'
    });

    const destinoIcon = L.divIcon({
      html: '<div class="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center shadow-lg"><span class="material-symbols-rounded text-white text-sm">flag</span></div>',
      iconSize: [32, 32],
      className: 'custom-marker'
    });

    L.marker(envio.coordenadas_origen, { icon: origenIcon }).addTo(map).bindPopup("Origen");
    L.marker(envio.coordenadas_destino, { icon: destinoIcon }).addTo(map).bindPopup("Destino");

    if (envio.rutaGeoJSON) {
      const ruta = L.geoJSON(envio.rutaGeoJSON, {
        style: { color: "#3b82f6", weight: 4, opacity: 0.8 }
      }).addTo(map);
      map.fitBounds(ruta.getBounds(), { padding: [30, 30] });
    } else {
      map.fitBounds([envio.coordenadas_origen, envio.coordenadas_destino], { padding: [30, 30] });
    }
  }

  // =====================================
  // 🎯 SELECCIÓN Y VALIDACIÓN
  // =====================================

  function seleccionarTransportista(idParticion, transportista) {
    // Actualizar selección visual
    const container = document.getElementById(`transportistas-${idParticion}`);
    container.querySelectorAll('.transportista-card').forEach(card => {
      card.classList.remove('selected', 'border-blue-600', 'bg-blue-50');
      card.classList.add('border-gray-200');
    });

    const selectedCard = container.querySelector(`[data-id="${transportista.id}"]`);
    selectedCard.classList.remove('border-gray-200');
    selectedCard.classList.add('selected', 'border-blue-600', 'bg-blue-50');

    // Guardar asignación
    asignaciones[idParticion] = asignaciones[idParticion] || {};
    asignaciones[idParticion].id_transportista = transportista.id;

    validarAsignaciones();
  }

  function seleccionarVehiculo(idParticion, vehiculo) {
    // VALIDACIÓN DE CAPACIDAD ANTES DE ASIGNAR
    if (!vehiculoTieneSuficienteCapacidad(vehiculo, idParticion)) {
      const pesoParticion = obtenerPesoParticion(idParticion);
      const capacidadKg = calcularCapacidadVehiculo(vehiculo);

      mostrarModalError(
          "Capacidad Insuficiente",
          `No se puede asignar este vehículo porque su capacidad es insuficiente.

        Peso de la partición: ${pesoParticion.toFixed(1)} kg
        Capacidad del vehículo: ${capacidadKg.toLocaleString()} kg
        Exceso: ${(pesoParticion - capacidadKg).toFixed(1)} kg

        Por favor, selecciona un vehículo con mayor capacidad.`
      );
      return; // NO permite la asignación
    }

    // Actualizar selección visual
    const container = document.getElementById(`vehiculos-${idParticion}`);
    if (!container) {
      console.error(`No se encontró el contenedor de vehículos para la partición ${idParticion}`);
      return;
    }

    container.querySelectorAll('.vehiculo-card').forEach(card => {
      card.classList.remove('selected', 'border-blue-600', 'bg-blue-50');
      card.classList.add('border-gray-200');
    });

    const selectedCard = container.querySelector(`[data-id="${vehiculo.id}"]`);
    if (selectedCard) {
      selectedCard.classList.remove('border-gray-200');
      selectedCard.classList.add('selected', 'border-blue-600', 'bg-blue-50');
    }

    // Guardar asignación
    asignaciones[idParticion] = asignaciones[idParticion] || {};
    asignaciones[idParticion].id_vehiculo = vehiculo.id;

    // Actualizar visualización de capacidad
    actualizarCapacidadVehiculo(idParticion, vehiculo);

    validarAsignaciones();
  }

  function actualizarCapacidadVehiculo(idParticion, vehiculo) {
    const card = document.querySelector(`[data-particion-id="${idParticion}"]`);
    if (!card) {
      console.error(`No se encontró la card para la partición ${idParticion}`);
      return;
    }

    const pesoTotal = parseFloat(card.dataset.pesoTotal || 0);
    const capacidadKg = calcularCapacidadVehiculo(vehiculo);
    const porcentajeUso = Math.min((pesoTotal / capacidadKg) * 100, 100);

    // Buscar los elementos que YA EXISTEN en el template
    const barraCapacidad = card.querySelector('.particion-capacidad-visual');
    const textoPorcentaje = card.querySelector('.particion-capacidad-porcentaje');
    const infoCapacidad = card.querySelector('.particion-capacidad-info');

    if (!barraCapacidad || !textoPorcentaje || !infoCapacidad) {
      console.error('No se encontraron los elementos de capacidad en el template');
      return;
    }

    // Actualizar la altura de la barra de capacidad
    barraCapacidad.style.height = `${porcentajeUso}%`;

    // Actualizar el color de la barra según el porcentaje
    if (porcentajeUso <= 70) {
      barraCapacidad.style.background = 'linear-gradient(to top, #10b981, #34d399)';
      textoPorcentaje.className = 'particion-capacidad-porcentaje text-2xl font-bold text-green-600';
    } else if (porcentajeUso <= 90) {
      barraCapacidad.style.background = 'linear-gradient(to top, #f59e0b, #fbbf24)';
      textoPorcentaje.className = 'particion-capacidad-porcentaje text-2xl font-bold text-yellow-600';
    } else {
      barraCapacidad.style.background = 'linear-gradient(to top, #ef4444, #f87171)';
      textoPorcentaje.className = 'particion-capacidad-porcentaje text-2xl font-bold text-red-600';
    }

    // Actualizar el texto del porcentaje
    textoPorcentaje.textContent = `${porcentajeUso.toFixed(1)}%`;

    // Actualizar la información de capacidad
    infoCapacidad.innerHTML = `
    <div class="space-y-2">
      <div class="flex justify-between items-center text-sm">
        <span class="text-gray-600">Peso cargado:</span>
        <span class="font-semibold ${
        porcentajeUso <= 70 ? 'text-green-800' :
            porcentajeUso <= 90 ? 'text-yellow-800' : 'text-red-800'
    }">${pesoTotal.toFixed(1)} kg</span>
      </div>
      <div class="flex justify-between items-center text-sm">
        <span class="text-gray-600">Capacidad máxima:</span>
        <span class="font-semibold text-gray-900">${capacidadKg.toLocaleString()} kg</span>
      </div>
      <div class="flex justify-between items-center text-sm">
        <span class="text-gray-600">Espacio disponible:</span>
        <span class="font-semibold text-gray-700">${(capacidadKg - pesoTotal).toFixed(1)} kg</span>
      </div>

      <!-- Información del vehículo -->
      <div class="mt-3 pt-3 border-t border-gray-200">
        <div class="flex items-center justify-between">
          <div>
            <p class="font-medium text-gray-900 text-sm">${vehiculo.tipo}</p>
            <p class="text-xs text-gray-500">Placa: ${vehiculo.placa}</p>
          </div>
          <div class="text-right">
            <span class="inline-block px-2 py-1 text-xs font-medium rounded-full ${
        vehiculo.estado === 'Disponible' ? 'bg-green-100 text-green-800' :
            vehiculo.estado === 'En ruta' ? 'bg-blue-100 text-blue-800' :
                'bg-red-100 text-red-800'
    }">${vehiculo.estado}</span>
          </div>
        </div>
      </div>

      <!-- Alerta si está sobrecargado (esto no debería pasar ahora) -->
      ${porcentajeUso > 100 ? `
        <div class="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div class="flex items-start gap-2">
            <span class="material-symbols-rounded text-red-600 text-sm mt-0.5">warning</span>
            <div>
              <p class="text-sm font-medium text-red-800">¡Error en la validación!</p>
              <p class="text-xs text-red-600 mt-1">
                Este vehículo no debería haberse podido asignar.
              </p>
            </div>
          </div>
        </div>
      ` : ''}

      <!-- Recomendación de carga -->
      ${porcentajeUso > 90 && porcentajeUso <= 100 ? `
        <div class="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div class="flex items-start gap-2">
            <span class="material-symbols-rounded text-yellow-600 text-sm mt-0.5">info</span>
            <div>
              <p class="text-sm font-medium text-yellow-800">Carga casi al límite</p>
              <p class="text-xs text-yellow-600 mt-1">
                Queda poco espacio disponible (${(capacidadKg - pesoTotal).toFixed(1)} kg)
              </p>
            </div>
          </div>
        </div>
      ` : ''}
    </div>
  `;
  }

  // Función para limpiar la visualización cuando no hay vehículo seleccionado
  function limpiarCapacidadVehiculo(idParticion) {
    const card = document.querySelector(`[data-particion-id="${idParticion}"]`);
    if (!card) return;

    const barraCapacidad = card.querySelector('.particion-capacidad-visual');
    const textoPorcentaje = card.querySelector('.particion-capacidad-porcentaje');
    const infoCapacidad = card.querySelector('.particion-capacidad-info');

    if (barraCapacidad) {
      barraCapacidad.style.height = '0%';
      barraCapacidad.style.background = 'linear-gradient(to top, #6b7280, #9ca3af)';
    }

    if (textoPorcentaje) {
      textoPorcentaje.textContent = '0%';
      textoPorcentaje.className = 'particion-capacidad-porcentaje text-2xl font-bold text-gray-700';
    }

    if (infoCapacidad) {
      infoCapacidad.innerHTML = '<p class="text-sm text-gray-600">Selecciona un vehículo para ver la capacidad</p>';
    }
  }

  // Opcional: función para cuando se deselecciona un vehículo
  function deseleccionarVehiculo(idParticion) {
    const container = document.getElementById(`vehiculos-${idParticion}`);
    if (container) {
      container.querySelectorAll('.vehiculo-card').forEach(card => {
        card.classList.remove('selected', 'border-blue-600', 'bg-blue-50');
        card.classList.add('border-gray-200');
      });
    }

    // Limpiar asignación
    if (asignaciones[idParticion]) {
      delete asignaciones[idParticion].id_vehiculo;
    }

    // Limpiar visualización
    limpiarCapacidadVehiculo(idParticion);

    validarAsignaciones();
  }

  function validarAsignaciones() {
    const todasAsignadas = envioData.particiones.every(particion => {
      const asignacion = asignaciones[particion.id_asignacion];
      return asignacion && asignacion.id_transportista && asignacion.id_vehiculo;
    });

    const btnConfirmar = document.getElementById('btn-confirmar-asignaciones');
    btnConfirmar.disabled = !todasAsignadas;

    // Actualizar estado visual de las cards
    document.querySelectorAll('.particion-card').forEach(card => {
      const idParticion = card.dataset.particionId;
      const asignacion = asignaciones[idParticion];
      const completa = asignacion && asignacion.id_transportista && asignacion.id_vehiculo;

      card.classList.remove('complete', 'incomplete');
      card.classList.add(completa ? 'complete' : 'incomplete');
    });
  }

  // =====================================
  // 💾 CONFIRMACIÓN DE ASIGNACIONES
  // =====================================

  async function confirmarTodasAsignaciones() {
    // Validación final antes de enviar
    const hayErroresCapacidad = envioData.particiones.some(particion => {
      const asignacion = asignaciones[particion.id_asignacion];
      if (!asignacion || !asignacion.id_vehiculo) return false;

      const vehiculo = vehiculosData.find(v => v.id === asignacion.id_vehiculo);
      return !vehiculoTieneSuficienteCapacidad(vehiculo, particion.id_asignacion);
    });

    if (hayErroresCapacidad) {
      mostrarModalError(
          "Error de Validación",
          "Se detectaron problemas de capacidad en algunas asignaciones. Por favor, revisa las selecciones antes de continuar."
      );
      return;
    }

    // Usar el modal personalizado en lugar del confirm() nativo
    mostrarModalConfirmacion(
        "Confirmar Asignaciones",
        "¿Estás seguro de asignar estos transportistas y vehículos a todas las particiones? Esta acción no se puede deshacer y comenzará el proceso de entrega.",
        async () => {
          // Esta función se ejecuta cuando el usuario confirma
          const btnConfirmar = document.getElementById('btn-confirmar-asignaciones');
          btnConfirmar.disabled = true;
          btnConfirmar.innerHTML = `
        <span class="material-symbols-rounded text-2xl animate-spin">sync</span>
        <span>Asignando...</span>
      `;

          try {
            for (const particion of envioData.particiones) {
              const datos = asignaciones[particion.id_asignacion];

              const res = await fetch(buildUrl(`/envios/asignar-particion/${particion.id_asignacion}`), {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(datos)
              });

              if (!res.ok) {
                const error = await res.json();
                throw new Error(error.error || 'Error al asignar');
              }
            }

            // Éxito
            btnConfirmar.innerHTML = `
          <span class="material-symbols-rounded text-2xl">check_circle</span>
          <span>¡Asignación exitosa!</span>
        `;

            setTimeout(() => {
              cargarVista('envios');
            }, 1500);

          } catch (err) {
            console.error("Error al asignar:", err);
            mostrarModalError("Error en la Asignación", `No se pudieron asignar las particiones: ${err.message}`);

            btnConfirmar.disabled = false;
            btnConfirmar.innerHTML = `
          <span class="material-symbols-rounded text-2xl">check_circle</span>
          <span>Confirmar todas las asignaciones</span>
        `;
          }
        }
    );
  }

  // =====================================
  // 🛠️ FUNCIONES AUXILIARES
  // =====================================

  function formatearFecha(fecha, incluirHora = false) {
    if (!fecha) return "—";

    const date = new Date(fecha);
    const opciones = {
      year: "numeric",
      month: "short",
      day: "numeric"
    };

    if (incluirHora) {
      opciones.hour = "2-digit";
      opciones.minute = "2-digit";
    }

    return date.toLocaleDateString("es-ES", opciones);
  }

  function formatearHora(hora) {
    if (!hora) return "—";

    try {
      const date = new Date(hora);
      return date.toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (e) {
      return "—";
    }
  }

  function obtenerConfigEstado(estado) {
    const configs = {
      'Pendiente': {
        badgeClass: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
        icon: 'schedule'
      },
      'Asignado': {
        badgeClass: 'bg-purple-100 text-purple-800 border border-purple-200',
        icon: 'assignment'
      },
      'En curso': {
        badgeClass: 'bg-blue-100 text-blue-800 border border-blue-200',
        icon: 'local_shipping'
      },
      'Entregado': {
        badgeClass: 'bg-green-100 text-green-800 border border-green-200',
        icon: 'check_circle'
      }
    };

    return configs[estado] || {
      badgeClass: 'bg-gray-100 text-gray-800 border border-gray-200',
      icon: 'help'
    };
  }

  // =====================================
  // 📌 EVENT LISTENERS
  // =====================================

  function configurarEventListeners() {
    document.getElementById('btn-confirmar-asignaciones')
        .addEventListener('click', confirmarTodasAsignaciones);
  }

  // Iniciar la aplicación
  inicializar();

  function mostrarModalConfirmacion(titulo, mensaje, onConfirmar) {
    // Crear el modal dinámicamente
    const modal = document.createElement('div');
    modal.id = 'modal-confirmacion';
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center backdrop-blur-sm';
    modal.style.opacity = '0';
    modal.style.transition = 'opacity 0.3s ease';

    modal.innerHTML = `
      <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 transform transition-all duration-300 scale-95" style="transition: transform 0.3s ease, opacity 0.3s ease;">
        <!-- Header -->
        <div class="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-t-2xl">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <span class="material-symbols-rounded text-white text-xl">help</span>
            </div>
            <div>
              <h3 class="text-xl font-bold text-white">${titulo}</h3>
              <p class="text-blue-100 text-sm">Esta acción requiere confirmación</p>
            </div>
          </div>
        </div>

        <!-- Contenido -->
        <div class="p-6">
          <div class="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-4 mb-6">
            <div class="flex items-start gap-3">
              <span class="material-symbols-rounded text-amber-600 text-lg mt-0.5">info</span>
              <div>
                <p class="text-sm text-gray-700 leading-relaxed">${mensaje}</p>
              </div>
            </div>
          </div>

          <!-- Botones -->
          <div class="flex gap-3">
            <button id="btn-cancelar-modal" class="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors duration-200 flex items-center justify-center gap-2">
              <span class="material-symbols-rounded text-sm">close</span>
              Cancelar
            </button>
            <button id="btn-confirmar-modal" class="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg">
              <span class="material-symbols-rounded text-sm">check</span>
              Confirmar
            </button>
          </div>
        </div>
      </div>
    `;

    // Agregar al DOM
    document.body.appendChild(modal);

    // Animar entrada
    requestAnimationFrame(() => {
      modal.style.opacity = '1';
      const content = modal.querySelector('.bg-white');
      content.style.transform = 'scale(1)';
      content.style.opacity = '1';
    });

    // Event listeners
    const btnCancelar = modal.querySelector('#btn-cancelar-modal');
    const btnConfirmar = modal.querySelector('#btn-confirmar-modal');

    function cerrarModal() {
      modal.style.opacity = '0';
      const content = modal.querySelector('.bg-white');
      content.style.transform = 'scale(0.95)';

      setTimeout(() => {
        document.body.removeChild(modal);
      }, 300);
    }

    btnCancelar.addEventListener('click', cerrarModal);

    btnConfirmar.addEventListener('click', () => {
      cerrarModal();
      if (onConfirmar) onConfirmar();
    });

    // Cerrar con click en el fondo
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        cerrarModal();
      }
    });

    // Cerrar con ESC
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        cerrarModal();
        document.removeEventListener('keydown', handleEsc);
      }
    };
    document.addEventListener('keydown', handleEsc);
  }
  function mostrarModalError(titulo, mensaje) {
    // Crear el modal dinámicamente
    const modal = document.createElement('div');
    modal.id = 'modal-error';
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center backdrop-blur-sm';
    modal.style.opacity = '0';
    modal.style.transition = 'opacity 0.3s ease';

    modal.innerHTML = `
    <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 transform transition-all duration-300 scale-95" style="transition: transform 0.3s ease, opacity 0.3s ease;">
      <!-- Header -->
      <div class="bg-gradient-to-r from-red-500 to-red-600 p-6 rounded-t-2xl">
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
            <span class="material-symbols-rounded text-white text-xl">error</span>
          </div>
          <div>
            <h3 class="text-xl font-bold text-white">${titulo}</h3>
            <p class="text-red-100 text-sm">Ha ocurrido un problema</p>
          </div>
        </div>
      </div>

      <!-- Contenido -->
      <div class="p-6">
        <div class="bg-gradient-to-r from-red-50 to-red-100 rounded-xl p-4 mb-6">
          <div class="flex items-start gap-3">
            <span class="material-symbols-rounded text-red-600 text-lg mt-0.5">warning</span>
            <div>
              <p class="text-sm text-gray-700 leading-relaxed whitespace-pre-line">${mensaje}</p>
            </div>
          </div>
        </div>

        <!-- Botón -->
        <div class="flex justify-center">
          <button id="btn-cerrar-error-modal" class="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg">
            <span class="material-symbols-rounded text-sm">close</span>
            Entendido
          </button>
        </div>
      </div>
    </div>
  `;

    // Agregar al DOM
    document.body.appendChild(modal);

    // Animar entrada
    requestAnimationFrame(() => {
      modal.style.opacity = '1';
      const content = modal.querySelector('.bg-white');
      content.style.transform = 'scale(1)';
      content.style.opacity = '1';
    });

    // Event listener para cerrar
    const btnCerrar = modal.querySelector('#btn-cerrar-error-modal');

    function cerrarModal() {
      modal.style.opacity = '0';
      const content = modal.querySelector('.bg-white');
      content.style.transform = 'scale(0.95)';

      setTimeout(() => {
        document.body.removeChild(modal);
      }, 300);
    }

    btnCerrar.addEventListener('click', cerrarModal);

    // Cerrar con click en el fondo
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        cerrarModal();
      }
    });

    // Cerrar con ESC
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        cerrarModal();
        document.removeEventListener('keydown', handleEsc);
      }
    };
    document.addEventListener('keydown', handleEsc);
  }

})();
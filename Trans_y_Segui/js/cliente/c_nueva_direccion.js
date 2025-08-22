(function () {

  /* ──────────────────────────────────────────────
     1) Funciones de utilidad para notificaciones
  ────────────────────────────────────────────── */
  // Control de notificaciones para evitar duplicados
  const notificacionesActivas = new Map();

  function mostrarNotificacion(mensaje, tipo = 'info', duracion = 5000) {
    // Verificar si ya existe una notificación con el mismo mensaje y tipo
    const notifId = `${mensaje}-${tipo}`;
    if (notificacionesActivas.has(notifId)) {
      return; // Evitar notificaciones duplicadas
    }

    const container = document.getElementById('notification-container');
    if (!container) return;

    const notif = document.createElement('div');
    notif.className = `notification p-3 rounded-lg shadow-md transform transition-all duration-300 flex items-center gap-3 ${
        tipo === 'error' ? 'bg-red-50 text-red-700 border-l-4 border-red-500' :
            tipo === 'success' ? 'bg-green-50 text-green-700 border-l-4 border-green-500' :
                'bg-blue-50 text-blue-700 border-l-4 border-blue-500'
    }`;

    const icon = document.createElement('span');
    icon.className = 'material-symbols-rounded';
    icon.textContent = tipo === 'error' ? 'error' :
        tipo === 'success' ? 'check_circle' : 'info';

    const texto = document.createElement('p');
    texto.className = 'flex-1';
    texto.textContent = mensaje;

    const closeBtn = document.createElement('button');
    closeBtn.className = 'text-gray-400 hover:text-gray-600';
    closeBtn.innerHTML = '&times;';
    closeBtn.onclick = () => {
      removerNotificacion(notif, notifId);
    };

    notif.appendChild(icon);
    notif.appendChild(texto);
    notif.appendChild(closeBtn);

    // Registrar notificación activa
    notificacionesActivas.set(notifId, notif);

    // Añadir a container
    container.appendChild(notif);

    // Animación de entrada
    notif.classList.add('opacity-0', 'scale-95');
    setTimeout(() => notif.classList.remove('opacity-0', 'scale-95'), 10);

    // Animación de salida después de la duración
    setTimeout(() => {
      removerNotificacion(notif, notifId);
    }, duracion);
  }

  function removerNotificacion(notif, notifId) {
    if (!notif || notif.classList.contains('removing')) return;

    notif.classList.add('removing', 'opacity-0', 'scale-95');

    setTimeout(() => {
      notif.remove();
      notificacionesActivas.delete(notifId);
    }, 300);
  }

  /* ──────────────────────────────────────────────
     2) Reverse‑Geocoding (Nominatim)
  ────────────────────────────────────────────── */
  async function reverseGeocode(lat, lon) {
    try {
      const r = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`
      );
      const j = await r.json();
      return j.address?.road || j.display_name || "";
    } catch {
      return "";
    }
  }

  /* ──────────────────────────────────────────────
     3) Cargar Leaflet – (código existente)
  ────────────────────────────────────────────── */
  const leafletLink = document.querySelector('link[href*="leaflet"]');
  if (!leafletLink) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://unpkg.com/leaflet/dist/leaflet.css';
    document.head.appendChild(css);
  }

  const leafletScript = document.createElement('script');
  leafletScript.src = 'https://unpkg.com/leaflet/dist/leaflet.js';
  leafletScript.onload = iniciarMapa;
  document.head.appendChild(leafletScript);

  /* ──────────────────────────────────────────────
     4) Manejador para mostrar/ocultar coordenadas
  ────────────────────────────────────────────── */
  function configToggleBotones() {
    // Toggle único para ambas coordenadas
    document.getElementById('toggle-coords')?.addEventListener('click', function() {
      const inputOrigen = document.getElementById('coordenadasOrigen');
      const inputDestino = document.getElementById('coordenadasDestino');
      const texto = this.querySelector('.toggle-text');
      const icono = this.querySelector('.material-symbols-rounded');

      // Verificamos si están ocultas (revisando cualquiera de las dos)
      const estanOcultas = inputOrigen.classList.contains('hidden');

      if (estanOcultas) {
        // Mostrar coordenadas
        inputOrigen.classList.remove('hidden');
        inputDestino.classList.remove('hidden');

        // Agregar etiquetas para cada uno
        if (!document.getElementById('label-coords-origen')) {
          const labelOrigen = document.createElement('div');
          labelOrigen.id = 'label-coords-origen';
          labelOrigen.className = 'text-sm font-medium text-gray-800 mt-4 mb-1';
          labelOrigen.textContent = 'Coordenadas de origen:';
          inputOrigen.insertAdjacentElement('beforebegin', labelOrigen);

          const labelDestino = document.createElement('div');
          labelDestino.id = 'label-coords-destino';
          labelDestino.className = 'text-sm font-medium text-gray-800 mt-4 mb-1';
          labelDestino.textContent = 'Coordenadas de destino:';
          inputDestino.insertAdjacentElement('beforebegin', labelDestino);
        }

        texto.textContent = 'OCULTAR COORDENADAS';
        icono.textContent = 'visibility_off';
      } else {
        // Ocultar coordenadas
        inputOrigen.classList.add('hidden');
        inputDestino.classList.add('hidden');

        // Eliminar etiquetas
        document.getElementById('label-coords-origen')?.remove();
        document.getElementById('label-coords-destino')?.remove();

        texto.textContent = 'MOSTRAR COORDENADAS';
        icono.textContent = 'visibility';
      }
    });
  }

  /* ──────────────────────────────────────────────
     5) Lógica principal del mapa
  ────────────────────────────────────────────── */
  function iniciarMapa() {
    // Configurar manejadores para botones de toggle
    configToggleBotones();

    // Estado de selección inicial
    const estadoSeleccion = document.getElementById('estado-seleccion');

    const map = L.map('map').setView([-17.7833, -63.1821], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    const apiKey = '5b3ce3597851110001cf6248dbff311ed4d34185911c2eb9e6c50080';

    /* variables de estado */
    let seleccionando = 'origen',
        origenMarker, destinoMarker,
        rutaLayer, rutaActual,
        mapaOcupado = false; // Flag para controlar interacciones rápidas

    /* util para resetear el mapa */
    function resetMapa() {
      // Si el mapa está procesando otra acción, ignorar
      if (mapaOcupado) return;

      mapaOcupado = true;
      setTimeout(() => { mapaOcupado = false; }, 500); // Desbloquear después de 500ms

      if (origenMarker) map.removeLayer(origenMarker);
      if (destinoMarker) map.removeLayer(destinoMarker);
      if (rutaLayer) map.removeLayer(rutaLayer);
      origenMarker = destinoMarker = rutaLayer = rutaActual = null;
      seleccionando = 'origen';
      document.getElementById('coordenadasOrigen').value = '';
      document.getElementById('coordenadasDestino').value = '';

      // Ocultar coordenadas si están visibles
      const inputOrigen = document.getElementById('coordenadasOrigen');
      const inputDestino = document.getElementById('coordenadasDestino');
      const toggleBtn = document.getElementById('toggle-coords');

      if (!inputOrigen.classList.contains('hidden')) {
        inputOrigen.classList.add('hidden');
        inputDestino.classList.add('hidden');

        // Eliminar etiquetas si existen
        document.getElementById('label-coords-origen')?.remove();
        document.getElementById('label-coords-destino')?.remove();

        // Resetear texto del botón
        if (toggleBtn) {
          toggleBtn.querySelector('.toggle-text').textContent = 'MOSTRAR COORDENADAS';
          toggleBtn.querySelector('.material-symbols-rounded').textContent = 'visibility';
        }
      }

      // Actualizar estado de selección
      if (estadoSeleccion) {
        estadoSeleccion.textContent = 'Selecciona el punto de origen en el mapa';
        estadoSeleccion.className = 'mb-4 p-3 bg-blue-50 rounded-lg text-blue-700 text-center font-medium';
      }
    }

    /* ───────── Click en el mapa ───────── */
    map.on('click', async e => {
      // Si el mapa está procesando otra acción, ignorar
      if (mapaOcupado) return;

      // Activar bloqueo temporal
      mapaOcupado = true;
      setTimeout(() => { mapaOcupado = false; }, 800); // Bloquear por 800ms

      const lat = e.latlng.lat.toFixed(6);
      const lng = e.latlng.lng.toFixed(6);

      if (seleccionando === 'origen') {
        if (origenMarker) map.removeLayer(origenMarker);
        origenMarker = L.marker([lat, lng]).addTo(map).bindPopup('Origen').openPopup();
        document.getElementById('coordenadasOrigen').value = `${lat}, ${lng}`;

        /* AUTOCOMPLETE ORIGEN */
        document.getElementById('nombreOrigen').value = await reverseGeocode(lat, lng);

        seleccionando = 'destino';
        origenMarker.on('click', function() {
          if (!mapaOcupado) resetMapa();
        });

        // Notificación y actualización de estado
        if (estadoSeleccion) {
          estadoSeleccion.textContent = 'Ahora selecciona el punto de destino en el mapa';
          estadoSeleccion.className = 'mb-4 p-3 bg-green-50 rounded-lg text-green-700 text-center font-medium';
        }
        mostrarNotificacion('Punto de origen seleccionado. Ahora selecciona el destino.', 'info');

      } else if (seleccionando === 'destino') {
        if (destinoMarker) map.removeLayer(destinoMarker);
        destinoMarker = L.marker([lat, lng]).addTo(map).bindPopup('Destino').openPopup();
        document.getElementById('coordenadasDestino').value = `${lat}, ${lng}`;

        /* AUTOCOMPLETE DESTINO */
        document.getElementById('nombreDestino').value = await reverseGeocode(lat, lng);

        seleccionando = 'completo';
        destinoMarker.on('click', function() {
          if (!mapaOcupado) resetMapa();
        });

        // Actualizar estado
        if (estadoSeleccion) {
          estadoSeleccion.textContent = 'Origen y destino seleccionados. Puedes guardar la dirección.';
          estadoSeleccion.className = 'mb-4 p-3 bg-green-50 rounded-lg text-green-700 text-center font-medium';
        }
        mostrarNotificacion('Punto de destino seleccionado. Ahora puedes guardar la dirección.', 'success');

        /* Traza de ruta */
        if (origenMarker && destinoMarker) {
          try {
            const o = origenMarker.getLatLng();
            const d = destinoMarker.getLatLng();
            const response = await fetch('https://api.openrouteservice.org/v2/directions/driving-car/geojson', {
              method: 'POST',
              mode: 'cors',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': apiKey
              },
              body: JSON.stringify({ coordinates: [[o.lng, o.lat], [d.lng, d.lat]] })
            });

            const geo = await response.json();

            if (rutaLayer) map.removeLayer(rutaLayer);
            rutaActual = geo.features[0].geometry;
            rutaLayer = L.geoJSON(geo, { style: { color: '#0077b6', weight: 5, opacity: .8 } }).addTo(map);
            map.fitBounds(rutaLayer.getBounds(), { padding: [30, 30] });
          } catch (error) {
            mostrarNotificacion('No se pudo trazar la ruta. Inténtalo de nuevo.', 'error');
          } finally {
            // Asegurarse de que el mapa se desbloquee incluso si hay errores
            setTimeout(() => { mapaOcupado = false; }, 200);
          }
        }
      }
    });

    /* ───────── Guardar Dirección ───────── */
    const btnGuardarDireccion = document.getElementById('btn-guardar-direccion');
    btnGuardarDireccion?.addEventListener('click', async function() {
      // Prevenir múltiples clics
      if (this.disabled || mapaOcupado) return;
      this.disabled = true;
      this.classList.add('opacity-70', 'cursor-not-allowed');

      /* Validaciones mínimas */
      const nombreOrigen = document.getElementById('nombreOrigen').value.trim();
      const nombreDestino = document.getElementById('nombreDestino').value.trim();
      const coordenadasOrigen = document.getElementById('coordenadasOrigen').value.trim();
      const coordenadasDestino = document.getElementById('coordenadasDestino').value.trim();

      if (!nombreOrigen || !nombreDestino || !coordenadasOrigen || !coordenadasDestino) {
        mostrarNotificacion('Completa todos los campos antes de guardar.', 'error');
        this.disabled = false;
        this.classList.remove('opacity-70', 'cursor-not-allowed');
        return;
      }

      /* armado del body */
      const [lat1, lng1] = coordenadasOrigen.split(',').map(Number);
      const [lat2, lng2] = coordenadasDestino.split(',').map(Number);
      const body = {
        nombreOrigen,
        nombreDestino,
        coordenadasOrigen: [lat1, lng1],
        coordenadasDestino: [lat2, lng2],
        rutaGeoJSON: rutaActual || undefined,
        id_usuario: localStorage.getItem('userId')
      };

      try {
        const token = localStorage.getItem('token');
        const res = await fetch(buildUrl('/ubicaciones'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(body)
        });
        const data = await res.json();

        if (!res.ok) throw new Error();

        /* Éxito – mostramos contenedor de confirmación */
        document.getElementById('formulario-direccion').classList.add('hidden');
        const contExito = document.getElementById('contenedor-exito');
        contExito.classList.remove('hidden');
        document.getElementById('origen-exito').textContent = `Recogida en ${nombreOrigen}`;
        document.getElementById('destino-exito').textContent = `Entrega en ${nombreDestino}`;

        /* Si veníamos de "Crear envío" */
        if (localStorage.getItem('volverA') === 'crear_envio') {
          /* guardamos la nueva ubicación para que crear‑envio la use */
          localStorage.setItem('nuevaUbicacion', JSON.stringify({
            id: data._id,
            nombreOrigen,
            nombreDestino
          }));

          /* Ocultar el botón de volver a direcciones guardadas */
          const btnVolver = document.getElementById('btn-direcciones-guardadas');
          if (btnVolver) {
            btnVolver.classList.add('hidden');
          }

          /* creamos el contador dentro del contenedor de éxito */
          const p = document.createElement('p');
          p.id = 'msg-redir';
          p.className = 'text-gray-600 mt-4';
          contExito.appendChild(p);

          let t = 5;
          const tick = () => {
            p.textContent = `Redireccionando a tu creación de envío en ${t} …`;
            if (t === 0) {
              localStorage.removeItem('volverA');
              cargarVista('nuevo_envio');
            } else {
              t--;
              setTimeout(tick, 1000);
            }
          };
          tick();
        }

      } catch (error) {
        mostrarNotificacion('Error al guardar la dirección. Inténtalo de nuevo.', 'error');
        // Restaurar botón para permitir otro intento
        this.disabled = false;
        this.classList.remove('opacity-70', 'cursor-not-allowed');
      }
    });

    /* ───────── Botón "Direcciones guardadas" ───────── */
    document.getElementById('btn-direcciones-guardadas')?.addEventListener('click', () => {
      if (mapaOcupado) return; // Prevenir clics mientras el mapa está ocupado
      localStorage.setItem('volverA', 'nuevo_envio');      // sólo si venías de allí
      cargarVista('direcciones_guardadas');
    });
  }

})();

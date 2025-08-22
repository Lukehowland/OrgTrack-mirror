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
     3) Cargar Leaflet
  ────────────────────────────────────────────── */
  const leafletLink = document.querySelector('link[href*="leaflet"]');
  if (!leafletLink) {
    const leafletCss = document.createElement('link');
    leafletCss.rel = 'stylesheet';
    leafletCss.href = 'https://unpkg.com/leaflet/dist/leaflet.css';
    document.head.appendChild(leafletCss);
  }

  const leafletScript = document.createElement('script');
  leafletScript.src = "https://unpkg.com/leaflet/dist/leaflet.js";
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

    let map = L.map("map").setView([-17.7833, -63.1821], 12);
    let origenMarker = null;
    let destinoMarker = null;
    let rutaLayer = null;
    let rutaActual = null;
    let seleccionando = "origen";
    let mapaOcupado = false; // Flag para controlar interacciones rápidas

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    const apiKey = "5b3ce3597851110001cf6248dbff311ed4d34185911c2eb9e6c50080";

    // Obtener el ID de la dirección desde la URL
    const url = new URL(window.location.href);
    const id = url.searchParams.get("id");

    if (!id) {
      mostrarNotificacion("No se proporcionó ID de la dirección", "error");
      return;
    }

    const token = localStorage.getItem("token");

    // Cargar la dirección existente
    fetch(buildUrl(`/ubicaciones/${id}`), {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    })
      .then(res => res.json())
      .then(data => {
        document.getElementById("nombreOrigen").value = data.nombreOrigen;
        document.getElementById("nombreDestino").value = data.nombreDestino;
        document.getElementById("coordenadasOrigen").value = data.coordenadasOrigen.join(", ");
        document.getElementById("coordenadasDestino").value = data.coordenadasDestino.join(", ");

        origenMarker = L.marker(data.coordenadasOrigen).addTo(map).bindPopup("Origen").openPopup();
        destinoMarker = L.marker(data.coordenadasDestino).addTo(map).bindPopup("Destino").openPopup();

        if (data.rutaGeoJSON && data.rutaGeoJSON.coordinates && data.rutaGeoJSON.coordinates.length > 0) {
          rutaLayer = L.geoJSON(data.rutaGeoJSON, {
            style: {
              color: '#0077b6',
              weight: 5,
              opacity: 0.8
            }
          }).addTo(map);
          rutaActual = data.rutaGeoJSON;
        }

        map.fitBounds([origenMarker.getLatLng(), destinoMarker.getLatLng()]);

        // Actualizar estado de selección
        if (estadoSeleccion) {
          estadoSeleccion.textContent = 'Puede hacer clic en el mapa para modificar los puntos';
          estadoSeleccion.className = 'mb-4 p-3 bg-blue-50 rounded-lg text-blue-700 text-center font-medium';
        }

        // Configurar eventos para los marcadores
        origenMarker.on('click', function() {
          if (!mapaOcupado) {
            mostrarNotificacion("Seleccione una nueva ubicación de origen", "info");
            seleccionando = "origen";
            if (estadoSeleccion) {
              estadoSeleccion.textContent = 'Selecciona el nuevo punto de origen en el mapa';
              estadoSeleccion.className = 'mb-4 p-3 bg-blue-50 rounded-lg text-blue-700 text-center font-medium';
            }
          }
        });

        destinoMarker.on('click', function() {
          if (!mapaOcupado) {
            mostrarNotificacion("Seleccione una nueva ubicación de destino", "info");
            seleccionando = "destino";
            if (estadoSeleccion) {
              estadoSeleccion.textContent = 'Selecciona el nuevo punto de destino en el mapa';
              estadoSeleccion.className = 'mb-4 p-3 bg-green-50 rounded-lg text-green-700 text-center font-medium';
            }
          }
        });

        seleccionando = "completo"; // Estado inicial después de cargar
      })
      .catch(err => {
        console.error("❌ Error al obtener dirección", err);
        mostrarNotificacion("No se pudo cargar la dirección", "error");
      });

    // Función para actualizar la ruta entre los puntos
    function actualizarRuta() {
      if (!origenMarker || !destinoMarker) return;

      fetch("https://api.openrouteservice.org/v2/directions/driving-car/geojson", {
        method: "POST",
        mode: "cors",
        headers: {
          "Content-Type": "application/json",
          "Authorization": apiKey
        },
        body: JSON.stringify({
          coordinates: [
            [origenMarker.getLatLng().lng, origenMarker.getLatLng().lat],
            [destinoMarker.getLatLng().lng, destinoMarker.getLatLng().lat]
          ]
        })
      })
        .then(res => res.json())
        .then(data => {
          if (rutaLayer) map.removeLayer(rutaLayer);
          rutaLayer = L.geoJSON(data, {
            style: {
              color: '#0077b6',
              weight: 5,
              opacity: 0.8
            }
          }).addTo(map);
          rutaActual = data.features[0].geometry;
          map.fitBounds(rutaLayer.getBounds(), { padding: [30, 30] });
          mostrarNotificacion("Ruta actualizada correctamente", "success");
        })
        .catch(err => {
          console.error("Error al trazar la ruta:", err);
          mostrarNotificacion("No se pudo trazar la nueva ruta", "error");
        });
    }

    // Evento de clic en el mapa
    map.on("click", async function(e) {
      // Si el mapa está procesando otra acción, ignorar
      if (mapaOcupado) return;

      // Activar bloqueo temporal
      mapaOcupado = true;
      setTimeout(() => { mapaOcupado = false; }, 800); // Bloquear por 800ms

      const lat = parseFloat(e.latlng.lat.toFixed(6));
      const lng = parseFloat(e.latlng.lng.toFixed(6));

      if (seleccionando === "origen") {
        if (origenMarker) map.removeLayer(origenMarker);
        origenMarker = L.marker([lat, lng]).addTo(map).bindPopup("Origen").openPopup();
        document.getElementById("coordenadasOrigen").value = `${lat}, ${lng}`;

        // Autocompletar nombre del origen
        const nombreLugar = await reverseGeocode(lat, lng);
        if (nombreLugar) {
          document.getElementById("nombreOrigen").value = nombreLugar;
        }

        // Configurar evento para el marcador
        origenMarker.on('click', function() {
          if (!mapaOcupado) {
            seleccionando = "origen";
            mostrarNotificacion("Seleccione una nueva ubicación de origen", "info");
            if (estadoSeleccion) {
              estadoSeleccion.textContent = 'Selecciona el nuevo punto de origen en el mapa';
              estadoSeleccion.className = 'mb-4 p-3 bg-blue-50 rounded-lg text-blue-700 text-center font-medium';
            }
          }
        });

        if (destinoMarker) {
          actualizarRuta();
          seleccionando = "completo";
          if (estadoSeleccion) {
            estadoSeleccion.textContent = 'Ruta actualizada. Puede seguir modificando los puntos';
            estadoSeleccion.className = 'mb-4 p-3 bg-green-50 rounded-lg text-green-700 text-center font-medium';
          }
        } else {
          seleccionando = "destino";
          mostrarNotificacion("Ahora selecciona el destino en el mapa", "info");
          if (estadoSeleccion) {
            estadoSeleccion.textContent = 'Ahora selecciona el punto de destino en el mapa';
            estadoSeleccion.className = 'mb-4 p-3 bg-green-50 rounded-lg text-green-700 text-center font-medium';
          }
        }
      } else if (seleccionando === "destino") {
        if (destinoMarker) map.removeLayer(destinoMarker);
        destinoMarker = L.marker([lat, lng]).addTo(map).bindPopup("Destino").openPopup();
        document.getElementById("coordenadasDestino").value = `${lat}, ${lng}`;

        // Autocompletar nombre del destino
        const nombreLugar = await reverseGeocode(lat, lng);
        if (nombreLugar) {
          document.getElementById("nombreDestino").value = nombreLugar;
        }

        // Configurar evento para el marcador
        destinoMarker.on('click', function() {
          if (!mapaOcupado) {
            seleccionando = "destino";
            mostrarNotificacion("Seleccione una nueva ubicación de destino", "info");
            if (estadoSeleccion) {
              estadoSeleccion.textContent = 'Selecciona el nuevo punto de destino en el mapa';
              estadoSeleccion.className = 'mb-4 p-3 bg-green-50 rounded-lg text-green-700 text-center font-medium';
            }
          }
        });

        if (origenMarker) {
          actualizarRuta();
          seleccionando = "completo";
          if (estadoSeleccion) {
            estadoSeleccion.textContent = 'Ruta actualizada. Puede seguir modificando los puntos';
            estadoSeleccion.className = 'mb-4 p-3 bg-green-50 rounded-lg text-green-700 text-center font-medium';
          }
        } else {
          seleccionando = "origen";
          mostrarNotificacion("Ahora selecciona el origen en el mapa", "info");
          if (estadoSeleccion) {
            estadoSeleccion.textContent = 'Ahora selecciona el punto de origen en el mapa';
            estadoSeleccion.className = 'mb-4 p-3 bg-blue-50 rounded-lg text-blue-700 text-center font-medium';
          }
        }
      } else if (seleccionando === "completo") {
        // Si ya está completo, permitir seleccionar cualquiera
        mostrarNotificacion("Seleccione qué punto desea modificar (origen o destino)", "info");
        if (estadoSeleccion) {
          estadoSeleccion.textContent = 'Haga clic en un marcador para modificarlo o seleccione un nuevo punto';
          estadoSeleccion.className = 'mb-4 p-3 bg-blue-50 rounded-lg text-blue-700 text-center font-medium';
        }
      }
    });

    // Evento para actualizar la dirección
    document.getElementById("btn-actualizar-direccion")?.addEventListener("click", async () => {
      const nombreOrigen = document.getElementById("nombreOrigen").value.trim();
      const nombreDestino = document.getElementById("nombreDestino").value.trim();

      // Validación de campos
      if (!nombreOrigen || !nombreDestino) {
        mostrarNotificacion("Debe completar los nombres de origen y destino", "error");
        return;
      }

      if (!origenMarker || !destinoMarker) {
        mostrarNotificacion("Debe seleccionar los puntos de origen y destino en el mapa", "error");
        return;
      }

      const coordOrigen = origenMarker.getLatLng();
      const coordDestino = destinoMarker.getLatLng();

      const body = {
        nombreOrigen,
        nombreDestino,
        coordenadasOrigen: [coordOrigen.lat, coordOrigen.lng],
        coordenadasDestino: [coordDestino.lat, coordDestino.lng],
        rutaGeoJSON: rutaActual || null
      };

      try {
        const res = await fetch(buildUrl(`/ubicaciones/${id}`), {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(body)
        });

        if (res.ok) {
          document.getElementById("formulario-edicion").classList.add("hidden");
          document.getElementById("contenedor-exito").classList.remove("hidden");

          document.getElementById("origen-exito").innerHTML = `Recogida en <span class="text-blue-600">${nombreOrigen}</span>`;
          document.getElementById("destino-exito").innerHTML = `Entrega en <span class="text-blue-600">${nombreDestino}</span>`;

          document.getElementById("btn-direcciones-guardadas")?.addEventListener("click", () => {
            cargarVista("direcciones_guardadas");
            history.pushState({}, "", "direcciones_guardadas");
          });
        } else {
          const data = await res.json();
          mostrarNotificacion(data.mensaje || "Error al actualizar la dirección", "error");
        }
      } catch (err) {
        console.error("Error al conectar con el servidor", err);
        mostrarNotificacion("Fallo al conectar con el servidor", "error");
      }
    });
  }
})();

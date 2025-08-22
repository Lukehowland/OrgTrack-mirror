(async function () {
  const idEnvio = localStorage.getItem("envioEnSeguimiento");
  const token = localStorage.getItem("token");

  if (!idEnvio || !token) {
    alert("No se encontró el envío o el token");
    return;
  }

  if (!document.querySelector('link[href*="leaflet"]')) {
    const leafletCss = document.createElement("link");
    leafletCss.rel = "stylesheet";
    leafletCss.href = "https://unpkg.com/leaflet/dist/leaflet.css";
    document.head.appendChild(leafletCss);
  }

  const leafletScript = document.createElement("script");
  leafletScript.src = "https://unpkg.com/leaflet/dist/leaflet.js";
  leafletScript.onload = cargarDatosEnvio;
  document.head.appendChild(leafletScript);

  async function cargarDatosEnvio() {
    try {
      const res = await fetch(buildUrl(`/envios/${idEnvio}`), {
        headers: { Authorization: `Bearer ${token}` }
      });

      const envio = await res.json();
      if (!res.ok) throw new Error(envio.error || "Error al obtener envío");

      const contenedor = document.querySelector(".contenedor-particiones-inner");
      contenedor.innerHTML = "";

      document.querySelector("h1").textContent = `Seguimiento del envío`;

      envio.particiones.forEach((particion, index) => {
        const div = document.createElement("div");
        div.className = "w-full max-w-7xl bg-white p-6 mb-6 rounded-[15px] shadow-lg flex";

        const html = `
        <div class="w-1/2 pr-4">
          <h2 class="text-xl font-semibold mb-4">Partición ${index + 1} - Estado: ${particion.estado}</h2>
         <div class="mb-4">
        <h3 class="text-lg font-semibold text-gray-800 mb-1">Transportista</h3>
        <p class="text-gray-700">Nombre: ${particion.transportista?.nombre || "—"} ${particion.transportista?.apellido || ""}</p>
        <p class="text-gray-700">Teléfono: <span>${particion.transportista?.telefono ?? "—"}</span></p>
        <p class="text-gray-700">CI: <span>${particion.transportista?.ci ?? "—"}</span></p>
      </div>

          <div class="mb-4">  
            <h3 class="text-lg font-semibold text-gray-800 mb-1">Vehículo</h3>
            <p class="text-gray-700">Placa: ${particion.vehiculo?.placa || "—"}</p>
            <p class="text-gray-700">Tipo: ${particion.vehiculo?.tipo || "—"}</p>
          </div>
          <div class="mb-4">
            <h3 class="font-semibold text-lg">Transporte</h3>
            <p class="text-gray-700">Tipo de transporte: ${particion.tipoTransporte?.nombre || "—"}</p>
            <p class="text-gray-700">Descripción: ${particion.tipoTransporte?.descripcion || "—"}</p>
          </div>
          <div class="mb-6">
            <div class="flex items-center mb-2">
              <div class="h-2 w-2 bg-green-500 rounded-full mr-2"></div>
              <p class="text-sm">Recogida: ${formatearFecha(particion.recogidaEntrega?.fecha_recogida)} - ${formatearHora(particion.recogidaEntrega?.hora_recogida)}</p>
            </div>
            <div class="bg-gray-100 p-3 rounded-lg mb-4">
              <p class="font-semibold">Origen: ${envio.nombre_origen || "—"}</p>
              <p>Recogida de: ${resumenCargas(particion)}</p>
              <p>${particion.recogidaEntrega?.instrucciones_recogida || "Sin instrucciones"}</p>
            </div>
            <div class="flex items-center mb-2">
              <div class="h-2 w-2 bg-gray-500 rounded-full mr-2"></div>
              <p class="text-sm">Entrega: ${formatearFecha(particion.recogidaEntrega?.fecha_recogida)} - ${formatearHora(particion.recogidaEntrega?.hora_entrega)}</p>
            </div>
            <div class="bg-gray-100 p-3 rounded-lg mb-4">
              <p class="font-semibold">Destino: ${envio.nombre_destino || "—"}</p>
              <p>Entrega de: ${resumenCargas(particion)}</p>
              <p>${particion.recogidaEntrega?.instrucciones_entrega || "Sin instrucciones"}</p>
            </div>
          </div>
        </div>
        <div class="w-1/2">
          <div id="map-${index}" class="w-full h-full min-h-full rounded-[15px] overflow-hidden z-0"></div>
        </div>`;

        div.innerHTML = html;
        contenedor.appendChild(div);

        setTimeout(() => inicializarMapa(`map-${index}`, envio, particion), 300);
      });
    } catch (err) {
      console.error("❌ Error:", err);
      alert("Ocurrió un error al cargar el seguimiento");
    }
  }

  function resumenCargas(particion) {
    return (particion.cargas || []).map(c => `${c.tipo} - ${c.variedad} (${c.peso} kg)`).join(" | ");
  }

  function formatearFecha(fechaIso) {
    return fechaIso ? new Date(fechaIso).toLocaleDateString() : "—";
  }

  function formatearHora(horaIso) {
    if (!horaIso) return "—";
    const date = new Date(horaIso);
    const horas = String(date.getUTCHours()).padStart(2, '0');
    const minutos = String(date.getUTCMinutes()).padStart(2, '0');
    return `${horas}:${minutos}`;
  }

function inicializarMapa(id, envio, particion) {
    const contenedorMapa = document.getElementById(id);
    if (!contenedorMapa) return;

    const map = L.map(id).setView(envio.coordenadas_origen, 15);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    const origen = envio.coordenadas_origen;
    const destino = envio.coordenadas_destino;
    const rutaGeoJSON = envio.rutaGeoJSON;

    const iconoOrigen = L.icon({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        shadowSize: [41, 41],
        shadowAnchor: [12, 41]
    });

    const iconoDestino = L.icon({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        shadowSize: [41, 41],
        shadowAnchor: [12, 41]
    });

    const iconoCamion = L.icon({
        iconUrl: './imagenes/camion_ligero.png',
        iconSize: [40, 40],
        iconAnchor: [20, 20]
    });

    L.marker(origen, { icon: iconoOrigen }).addTo(map).bindPopup("Origen").openPopup();
    L.marker(destino, { icon: iconoDestino }).addTo(map).bindPopup("Destino");

    if (rutaGeoJSON && rutaGeoJSON.coordinates) {
        const coordenadasRuta = rutaGeoJSON.coordinates.map(coord => [coord[1], coord[0]]);
        const rutaLayer = L.polyline(coordenadasRuta, {
            color: "#0077b6",
            weight: 5,
            opacity: 0.8
        }).addTo(map);

        map.fitBounds(rutaLayer.getBounds(), { padding: [30, 30] });

        if (particion.estado === "En curso") {
            const camionMarker = L.marker(coordenadasRuta[0], {
                icon: iconoCamion
            }).addTo(map);

            let index = 0;
            let step = 0.005;
            let velocidad = 10;

            function moverCamion() {
                if (index < coordenadasRuta.length - 1) {
                    const [startLat, startLon] = coordenadasRuta[index];
                    const [endLat, endLon] = coordenadasRuta[index + 1];

                    let t = 0;

                    function interpolar() {
                        const lat = startLat + (endLat - startLat) * t;
                        const lon = startLon + (endLon - startLon) * t;
                        camionMarker.setLatLng([lat, lon]);

                        t += step;

                        if (t < 1) {
                            requestAnimationFrame(interpolar);
                        } else {
                            index++;
                            setTimeout(moverCamion, velocidad);
                        }
                    }

                    interpolar();
                }
            }

            setTimeout(moverCamion, 500);
        }
    }

    setTimeout(() => map.invalidateSize(), 500);
}

})();

(function () {
    const tablaParticiones = document.getElementById('tabla-particiones');
    const btnVolver = document.getElementById("btn-volver");

    if (!tablaParticiones) {
      console.warn("⚠️ No se encontró la tabla de particiones");
      return;
    }

    const idEnvio = localStorage.getItem('idEnvioSeleccionado');
    if (!idEnvio) {
      console.error('❌ No se encontró idEnvioSeleccionado en localStorage');
      return;
    }

    // Configurar el botón de volver atrás
    if (btnVolver) {
      btnVolver.addEventListener("click", function() {
        // Asegurarse de que el ID del cliente persistente siga disponible
        cargarVista("documentos_envio");
      });
    }

    async function cargarParticiones() {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error('Token no disponible');

        const res = await fetch(buildUrl(`/envios/documento/${encodeURIComponent(idEnvio)}`), {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`);

        const data = await res.json();
        renderizarParticiones(data.particiones || []);

      } catch (error) {
        console.error('❌ Error al cargar particiones:', error);
        tablaParticiones.innerHTML = `
          <tr>
            <td colspan="5" class="text-center py-10 text-red-600 font-semibold">
              No se pudieron cargar las particiones.
            </td>
          </tr>
        `;
      }
    }

    function renderizarParticiones(lista) {
      tablaParticiones.innerHTML = '';

      if (lista.length === 0) {
        tablaParticiones.innerHTML = `
          <tr>
            <td colspan="5" class="text-center py-10 text-gray-500 font-semibold">
              No hay particiones registradas para este envío.
            </td>
          </tr>
        `;
        return;
      }

      lista.forEach(particion => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-blue-50 transition-all duration-300";

        tr.innerHTML = `
          <td class="px-6 py-4 font-semibold text-gray-900 whitespace-nowrap">#${particion.id_asignacion}</td>
          <td class="px-6 py-4">${generarBadgeEstado(particion.estado)}</td>
          <td class="px-6 py-4">${particion.transportista?.nombre || "—"} ${particion.transportista?.apellido || ""}</td>
          <td class="px-6 py-4">${particion.vehiculo?.placa || "—"}</td>
          <td class="px-6 py-4 text-center">
            <button onclick="verDocumentoParticion(${particion.id_asignacion})" class="btn-ver-doc">
              Ver Documento
            </button>
          </td>
        `;

        tablaParticiones.appendChild(tr);
      });
    }

    function generarBadgeEstado(estado) {
      if (!estado) return "";

      const est = estado.toLowerCase();
      if (est.includes('entregado')) return `<span class="badge green">${estado}</span>`;
      if (est.includes('curso')) return `<span class="badge yellow">${estado}</span>`;
      if (est.includes('pendiente')) return `<span class="badge red">${estado}</span>`;

      return `<span class="badge gray">${estado}</span>`;
    }

    window.verDocumentoParticion = function (idAsignacion) {
      console.log(`📄 Ver documento de asignación ID: ${idAsignacion}`);
      localStorage.setItem('idAsignacionSeleccionada', idAsignacion);
      cargarVista('documentos_final');
    };

    cargarParticiones();
  })();

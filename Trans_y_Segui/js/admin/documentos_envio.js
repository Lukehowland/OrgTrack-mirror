(function () {
    // Intentar obtener el ID del cliente de la clave temporal o de la clave persistente
    let idCliente = localStorage.getItem("idClienteHistorial");

    // Si no está en la clave temporal, intentar obtenerlo de la clave persistente
    if (!idCliente) {
      idCliente = localStorage.getItem("idClienteHistorialPersistente");
      if (!idCliente) {
        console.error("❌ ID de cliente no encontrado en localStorage");
        return;
      }
    } else {
      // Si se encontró en la clave temporal, guardarlo en la clave persistente antes de eliminarlo
      localStorage.setItem("idClienteHistorialPersistente", idCliente);
      localStorage.removeItem("idClienteHistorial");
    }

    const contenedorHistorial = document.getElementById("contenedor-historial");
    const template = document.getElementById("template-envio");
    const nombreCliente = document.querySelector("#nombre-cliente span");
    const inputBuscar = document.getElementById("input-buscar-envio");
    const btnVolver = document.getElementById("btn-volver");

    // Configurar el botón de volver atrás
    if (btnVolver) {
      btnVolver.addEventListener("click", function() {
        cargarVista("documentos");
      });
    }

    let envios = [];

    async function cargarHistorial() {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(buildUrl(`/envios/admin/historial/${idCliente}`), {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!res.ok) throw new Error("Error al obtener historial");

        const data = await res.json();

        // Filtrar solo envíos entregados
        envios = data.filter(envio => envio.estado?.toLowerCase() === "entregado");

        if (data.length > 0) {
          const nombre = data[0].cliente?.nombre || "";
          const apellido = data[0].cliente?.apellido || "";
          nombreCliente.textContent = `${nombre} ${apellido}`;
        } else {
          nombreCliente.textContent = "—";
        }

        renderizarEnvios(envios);

      } catch (err) {
        console.error("Error al cargar historial", err);
        contenedorHistorial.innerHTML = `<p class="text-red-600 text-center mt-6">Error al cargar historial de envíos.</p>`;
      }
    }

            function renderizarEnvios(lista) {
          contenedorHistorial.innerHTML = '';

          if (lista.length === 0) {
            contenedorHistorial.innerHTML = `
              <div class="text-center text-gray-500 mt-20">
                <p class="text-lg font-semibold">No tienes envíos completados.</p>
              </div>
            `;
            return;
          }

          lista.forEach((envio, index) => {
            const clone = template.content.cloneNode(true);

            clone.querySelector(".id-envio").textContent = envio.id_envio || "--";
            clone.querySelector(".estado-envio").textContent = envio.estado || "—";
            clone.querySelector(".origen").textContent = envio.origen || "--";
            clone.querySelector(".destino").textContent = envio.destino || "--";

            const fechaRecogida = envio.fecha_creacion
              ? new Date(envio.fecha_creacion).toLocaleDateString()
              : "--";

            clone.querySelector(".recogida-fecha").textContent = fechaRecogida;
            clone.querySelector(".entrega-fecha").textContent = "--";

            // Asignar evento al card principal
            const card = clone.querySelector(".card-envio");
            if (card) {
              card.style.animationDelay = `${index * 0.05}s`;
              card.addEventListener("click", () => {
                localStorage.setItem('idEnvioSeleccionado', envio.id_envio);
                cargarVista('documentos_particion');
              });
            }

            // Asignar evento al card de PDF
            const cardPdf = clone.querySelector(".card-pdf");
            if (cardPdf) {
              cardPdf.style.animationDelay = `${index * 0.05}s`;
              cardPdf.addEventListener("click", () => {
                localStorage.setItem('idEnvioSeleccionado', envio.id_envio);
                cargarVista('documentos_completos');
              });
            }

            contenedorHistorial.appendChild(clone);
          });
        }

    inputBuscar.addEventListener('input', () => {
      const texto = inputBuscar.value.toLowerCase();
      const filtrados = envios.filter(e =>
        e.id_envio.toString().includes(texto)
      );
      renderizarEnvios(filtrados);
    });

    cargarHistorial();
  })();

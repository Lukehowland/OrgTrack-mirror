(function () {
    const idCliente = localStorage.getItem("idClienteHistorial");

    if (!idCliente) {
      console.error("ID de cliente no encontrado en localStorage");
      return;
    }

    localStorage.removeItem("idClienteHistorial");

    const contenedorHistorial = document.getElementById("contenedor-historial");
    const template = document.getElementById("template-envio");
    const nombreCliente = document.querySelector("#nombre-cliente span");

    if (!contenedorHistorial || !template || !nombreCliente) {
      console.warn("Elementos necesarios no encontrados en el DOM.");
      return;
    }

    contenedorHistorial.innerHTML = "";
    nombreCliente.textContent = "";

    async function cargarHistorial() {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(buildUrl(`/envios/admin/historial/${idCliente}`), {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (!res.ok) throw new Error("No se pudo obtener historial");

        const data = await res.json();

        if (data.length > 0) {
          const nombre = data[0].cliente?.nombre || "";
          const apellido = data[0].cliente?.apellido || "";
          nombreCliente.textContent = `${nombre} ${apellido}`;
        } else {
          nombreCliente.textContent = "—";
        }

        data.forEach(envio => {
          const clone = template.content.cloneNode(true);

          clone.querySelector(".id-envio").textContent = envio.id_envio;
          clone.querySelector(".estado-envio").textContent = envio.estado;

          const fecha = envio.fecha_creacion
            ? new Date(envio.fecha_creacion).toLocaleDateString()
            : "--";

          clone.querySelector(".recogida-fecha").textContent = fecha;
          clone.querySelector(".recogida-hora").textContent = "--";
          clone.querySelector(".entrega-fecha").textContent = "--";
          clone.querySelector(".entrega-hora").textContent = "--";

          clone.querySelector(".origen").textContent = envio.origen || "--";
          clone.querySelector(".destino").textContent = envio.destino || "--";

          clone.querySelector(".card-envio").addEventListener("click", () => {
            cargarVista(`reutilizar_envio?id_envio=${envio.id_envio}`);
          });

          contenedorHistorial.appendChild(clone);
        });

      } catch (err) {
        console.error("Error al cargar historial", err);
        contenedorHistorial.innerHTML = `<p class="text-red-600">Error al cargar historial de envíos</p>`;
      }
    }

    cargarHistorial();
  })();

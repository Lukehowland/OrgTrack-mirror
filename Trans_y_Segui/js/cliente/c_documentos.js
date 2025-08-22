/* =========================================================
   LISTA DE MIS ENVÍOS ENTREGADOS
   ======================================================= */
(() => {
    const inputBuscar   = document.getElementById('input-buscar-envio');
    const contenedor    = document.getElementById('contenedor-historial');
    const tpl           = document.getElementById('template-envio');
    const token         = localStorage.getItem('token');

    if (!inputBuscar || !contenedor || !tpl || !token) return;

    let envios = [];

    /* ---- fetch ----------------------------------------------------------------- */
    (async () => {
        try {
            const res  = await fetch(buildUrl('/envios/mis-envios'), {
                headers:{Authorization:`Bearer ${token}`}
            });
            const data = await res.json();
            envios     = data.filter(e => e.estado?.toLowerCase() === 'entregado');
            render(envios);
        } catch(err){
            console.error(err);
            contenedor.innerHTML =
                `<p class="text-center text-red-500 mt-20">No se pudieron cargar los envíos.</p>`;
        }
    })();

    /* ---- render ---------------------------------------------------------------- */
    function render(lista){
        contenedor.innerHTML = '';
        if(!lista.length){
            contenedor.innerHTML =
                `<p class="text-center text-gray-500 mt-20">No tienes envíos completados.</p>`;
            return;
        }
        lista.forEach((envio, index) => {
            const clone = tpl.content.cloneNode(true);

            clone.querySelector(".id-envio").textContent = envio.id || "--";
            clone.querySelector(".estado-envio").textContent = envio.estado || "—";
            clone.querySelector(".origen").textContent        = envio.nombre_origen   || "--";
            clone.querySelector(".destino").textContent       = envio.nombre_destino  || "--";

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
                    localStorage.setItem('idEnvioSeleccionado', envio.id);
                    cargarVista('documentos_particiones');
                });
            }

            // Asignar evento al card de PDF
            const cardPdf = clone.querySelector(".card-pdf");
            if (cardPdf) {
                cardPdf.style.animationDelay = `${index * 0.05}s`;
                cardPdf.addEventListener("click", () => {
                    localStorage.setItem('idEnvioSeleccionado', envio.id);
                    cargarVista('documentos_completos');
                });
            }

            contenedor.appendChild(clone);
        });
    }

    /* ---- filtro --------------------------------------------------------------- */
    inputBuscar.addEventListener('input',()=>{
        const t = inputBuscar.value.toLowerCase();
        render(envios.filter(e=>e.id.toString().includes(t)));
    });
})();

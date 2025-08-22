document.addEventListener("DOMContentLoaded", async () => {
    const contenedorParticion = document.getElementById("contenedor-particion");
    const modalFirma = document.getElementById("modalFirma");
    const cerrarModal = document.getElementById("cerrarModal");
    const urlParams = new URLSearchParams(window.location.search);
    const idAsignacion = urlParams.get("id_asignacion");
    const token = localStorage.getItem("token");

    if (!idAsignacion) {
        contenedorParticion.innerHTML = `<p class="text-white font-semibold text-center">No se encontró el ID de la asignación.</p>`;
        return;
    }

    try {
        // 1️⃣ Obtener detalles de la partición
        const response = await fetch(`https://api-4g7v.onrender.com/api/envios/particiones-en-curso`, {
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        const particiones = await response.json();

        if (response.ok) {
            const particion = particiones.find(p => p.id_asignacion === parseInt(idAsignacion));

            if (!particion) {
                contenedorParticion.innerHTML = `<p class="text-red-500 font-semibold">No se encontró la partición solicitada.</p>`;
                return;
            }

            // Crear el card de partición
            const cargasHTML = particion.cargas.map(carga => `
                <div class="border-b border-gray-200 py-2">
                    <p><strong>Tipo:</strong> ${carga.tipo}</p>
                    <p><strong>Variedad:</strong> ${carga.variedad}</p>
                    <p><strong>Cantidad:</strong> ${carga.cantidad}</p>
                    <p><strong>Empaquetado:</strong> ${carga.empaquetado}</p>
                    <p><strong>Peso:</strong> ${carga.peso} kg</p>
                </div>
            `).join("");

        contenedorParticion.innerHTML = `
        <div class="bg-white shadow-xl rounded-lg overflow-x-auto p-4 text-sm sm:text-base space-y-0">
            <div class="text-center mb-2">
            <h1 class="text-xl font-bold text-gray-800">Ortrack</h1>
            <p class="italic text-gray-600">"Documento de Envío"</p>
            </div>

            <!-- Estado y Fecha -->
            <table class="w-full border border-black text-center border-collapse table-fixed">
            <tbody>
                <tr class="font-semibold">
                <td class="border border-black px-2 py-1 w-1/2">Estado</td>
                <td class="border border-black px-2 py-1 w-1/2">Fecha de Asignación</td>
                </tr>
                <tr>
                <td class="border border-black px-2 py-1 align-top whitespace-normal">${particion.estado}</td>
                <td class="border border-black px-2 py-1 align-top whitespace-normal">${new Date(particion.fecha_asignacion).toLocaleDateString()}</td>
                </tr>
            </tbody>
            </table>

            <!-- Ubicaciones -->
            <table class="w-full border border-black text-center border-collapse table-fixed">
            <tbody>
                <tr class="font-semibold">
                <td class="border border-black px-2 py-1 w-1/2">Punto de recogida</td>
                <td class="border border-black px-2 py-1 w-1/2">Punto de entrega</td>
                </tr>
                <tr>
                <td class="border border-black px-2 py-1 align-top whitespace-normal">${particion.nombre_origen}</td>
                <td class="border border-black px-2 py-1 align-top whitespace-normal">${particion.nombre_destino}</td>
                </tr>
            </tbody>
            </table>

        <!-- Detalles de Bloque de Envío -->
        <table class="w-full border border-black text-center border-collapse">
        <tbody>
            <tr>
            <td colspan="3" class="border border-black px-2 py-1 font-semibold">Detalles de Bloque de Envío</td>
            </tr>
            <tr class="font-semibold">
            <td class="border border-black px-2 py-1">Día</td>
            <td class="border border-black px-2 py-1">Hora de Recogida</td>
            <td class="border border-black px-2 py-1">Hora de Entrega</td>
            </tr>
            <tr>
            <td class="border border-black px-2 py-1">
                ${new Date(particion.fecha_inicio).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" })}
            </td>
            <td class="border border-black px-2 py-1">
                ${particion.recogidaEntrega.hora_recogida ? particion.recogidaEntrega.hora_recogida.slice(11, 16) : 'Sin rellenar'}
            </td>
            <td class="border border-black px-2 py-1">
                ${particion.recogidaEntrega.hora_entrega ? particion.recogidaEntrega.hora_entrega.slice(11, 16) : 'Sin rellenar'}
            </td>
            </tr>
        </tbody>

            <!-- Instrucciones -->
            <table class="w-full border border-black text-center border-collapse table-fixed">
            <tbody>
                <tr class="font-semibold">
                <td class="border border-black px-2 py-1 w-1/2">Instrucciones en punto de recogida</td>
                <td class="border border-black px-2 py-1 w-1/2">Instrucciones en punto de entrega</td>
                </tr>
                <tr>
                <td class="border border-black px-2 py-1 align-top whitespace-normal">
                    ${particion.recogidaEntrega.instrucciones_recogida?.trim() ? particion.recogidaEntrega.instrucciones_recogida : 'Sin instrucciones'}
                </td>
                <td class="border border-black px-2 py-1 align-top whitespace-normal">
                    ${particion.recogidaEntrega.instrucciones_entrega?.trim() ? particion.recogidaEntrega.instrucciones_entrega : 'Sin instrucciones'}
                </td>
                </tr>
            </tbody>
            </table>

            <!-- Vehículo -->
            <table class="w-full border border-black text-center border-collapse">
            <tbody>
                <tr>
                <td colspan="2" class="border border-black px-2 py-1 font-semibold">Vehículo</td>
                </tr>
                <tr class="font-semibold">
                <td class="border border-black px-2 py-1">Tipo</td>
                <td class="border border-black px-2 py-1">Placa</td>
                </tr>
                <tr>
                <td class="border border-black px-2 py-1">${particion.vehiculo.tipo}</td>
                <td class="border border-black px-2 py-1">${particion.vehiculo.placa}</td>
                </tr>
            </tbody>
            </table>

            <!-- Transporte -->
            <table class="w-full border border-black text-center border-collapse table-fixed">
            <tbody>
                <tr>
                <td colspan="2" class="border border-black px-2 py-1 font-semibold">Transporte</td>
                </tr>
                <tr class="font-semibold">
                <td class="border border-black px-2 py-1 w-1/2">Tipo</td>
                <td class="border border-black px-2 py-1 w-1/2">Descripción</td>
                </tr>
                <tr>
                <td class="border border-black px-2 py-1 align-top whitespace-normal">${particion.tipoTransporte.nombre}</td>
                <td class="border border-black px-2 py-1 align-top whitespace-normal">${particion.tipoTransporte.descripcion}</td>
                </tr>
            </tbody>
            </table>

          <!-- Detalles de Cargamento -->
        <div class="overflow-x-auto">
        <table class="min-w-full border border-black text-center border-collapse text-xs sm:text-sm">
            <thead>
            <tr>
                <th colspan="5" class="border border-black px-2 py-1 font-semibold">Detalles de Cargamento</th>
            </tr>
            <tr class="font-semibold">
                <th class="border border-black px-2 py-1 whitespace-nowrap">Tipo</th>
                <th class="border border-black px-2 py-1 whitespace-nowrap">Variedad</th>
                <th class="border border-black px-2 py-1 whitespace-nowrap">Empaquetado</th>
                <th class="border border-black px-2 py-1 whitespace-nowrap">Cantidad</th>
                <th class="border border-black px-2 py-1 whitespace-nowrap">Peso Kg</th>
            </tr>
            </thead>
            <tbody>
            ${particion.cargas.map(c => `
                <tr>
                <td class="border border-black px-2 py-1 whitespace-nowrap">${c.tipo}</td>
                <td class="border border-black px-2 py-1 whitespace-nowrap">${c.variedad}</td>
                <td class="border border-black px-2 py-1 whitespace-nowrap">${c.empaquetado}</td>
                <td class="border border-black px-2 py-1 whitespace-nowrap">${c.cantidad}</td>
                <td class="border border-black px-2 py-1 whitespace-nowrap">${c.peso}</td>
                </tr>
            `).join("")}
            </tbody>
        </table>
        </div>

           <!-- Botón separado -->
            <div class="mt-6 pt-4 border-t border-gray-300">
            <button id="abrirModal" class="bg-[#0140CD] text-white font-semibold py-2 px-4 rounded-lg w-full hover:bg-blue-700 transition">
                Firmar Cliente
            </button>
            </div>
        </div>
        `;

            // 2️⃣ Manejar el modal de firma
            const abrirModalBtn = document.getElementById("abrirModal");
            abrirModalBtn.addEventListener("click", () => {
                modalFirma.classList.remove("hidden");
                ajustarTamañoCanvas();
            });

            cerrarModal.addEventListener("click", () => {
                modalFirma.classList.add("hidden");
                limpiarCanvas();
            });

            // 3️⃣ Inicializar el pad de firma
            const canvas = document.getElementById("canvas");
            const ctx = canvas.getContext("2d");
            let dibujando = false;

            function obtenerCoordenadas(event) {
                const rect = canvas.getBoundingClientRect();
                let x, y;

                if (event.touches && event.touches.length > 0) {
                    const touch = event.touches[0];
                    x = (touch.clientX - rect.left) * (canvas.width / rect.width);
                    y = (touch.clientY - rect.top) * (canvas.height / rect.height);
                } else {
                    x = (event.clientX - rect.left) * (canvas.width / rect.width);
                    y = (event.clientY - rect.top) * (canvas.height / rect.height);
                }

                return { x, y };
            }

            function ajustarTamañoCanvas() {
                const rect = modalFirma.querySelector(".firma-container")?.getBoundingClientRect() || modalFirma.getBoundingClientRect();
                canvas.width = rect.width - 40; // Ajuste para margen interno
                canvas.height = 300;
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.lineWidth = 4; // 🔄 Aumentado para trazos más gruesos
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.strokeStyle = "#000000";
            }

            function limpiarCanvas() {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }

            // Eventos para escritorio
            canvas.addEventListener("mousedown", (e) => {
                dibujando = true;
                const { x, y } = obtenerCoordenadas(e);
                ctx.beginPath();
                ctx.moveTo(x, y);
            });

            canvas.addEventListener("mousemove", (e) => {
                if (dibujando) {
                    const { x, y } = obtenerCoordenadas(e);
                    ctx.lineTo(x, y);
                    ctx.stroke();
                }
            });

            canvas.addEventListener("mouseup", () => dibujando = false);
            canvas.addEventListener("mouseleave", () => dibujando = false);

            // Eventos para móviles
            canvas.addEventListener("touchstart", (e) => {
                const { x, y } = obtenerCoordenadas(e);
                dibujando = true;
                ctx.beginPath();
                ctx.moveTo(x, y);
                e.preventDefault(); // Evitar scroll en móviles
            });

            canvas.addEventListener("touchmove", (e) => {
                if (dibujando) {
                    const { x, y } = obtenerCoordenadas(e);
                    ctx.lineTo(x, y);
                    ctx.stroke();
                }
                e.preventDefault(); // Evitar scroll en móviles
            });

            canvas.addEventListener("touchend", () => dibujando = false);
            canvas.addEventListener("touchcancel", () => dibujando = false);

            // Botones de acción
            document.getElementById("limpiarBtn").addEventListener("click", limpiarCanvas);

            document.getElementById("guardarBtn").addEventListener("click", async () => {
                const dataURL = canvas.toDataURL("image/png");

                try {
                    const response = await fetch(`https://api-4g7v.onrender.com/api/envios/firma/${idAsignacion}`, {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${token}`,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({ imagenFirma: dataURL })
                    });

                    const resultado = await response.json();
                    if (response.ok) {
                        alert("✅ Firma guardada correctamente.");
                        modalFirma.classList.add("hidden");
                        limpiarCanvas();
                        window.location.href = "documentos_firma.html";
                    } else {
                        alert(`Error al guardar firma: ${resultado.error || "Inténtalo de nuevo."}`);
                    }
                } catch (error) {
                    console.error("Error al guardar firma:", error);
                    alert("Error al conectar con el servidor.");
                }
            });

        } else {
            contenedorParticion.innerHTML = `<p class="text-red-500 font-semibold">No se pudieron cargar las particiones.</p>`;
        }
    } catch (error) {
        console.error("❌ Error al cargar las particiones:", error);
        contenedorParticion.innerHTML = `<p class="text-red-500 font-semibold">Error al conectar con el servidor.</p>`;
    }
});

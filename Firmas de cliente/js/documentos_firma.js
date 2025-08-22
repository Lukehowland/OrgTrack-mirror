document.addEventListener("DOMContentLoaded", async () => {
    const contenedorEnvios = document.getElementById("contenedor-envios");

    if (!contenedorEnvios) {
        console.error("No se encontró el contenedor 'contenedor-envios' en el DOM.");
        return;
    }

    const token = localStorage.getItem("token");

    try {
        const response = await fetch("https://api-4g7v.onrender.com/api/envios/particiones-en-curso", {
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        const particiones = await response.json();

        if (response.ok) {
            if (particiones.length === 0) {
                contenedorEnvios.innerHTML = `<p class="text-white font-semibold text-center">No tienes particiones en curso.</p>`;
            } else {
                particiones.forEach(particion => {
                    const card = document.createElement("div");
                    card.className = `
                        bg-white rounded-2xl shadow-md p-4 space-y-3
                        cursor-pointer hover:bg-gray-100 transition-all duration-200
                        border-l-4 border-gray-400
                        text-sm sm:text-base
                    `;

                    card.addEventListener("click", () => {
                        const idAsignacion = particion.id_asignacion;
                        window.location.href = `firma_cliente.html?id_asignacion=${idAsignacion}`;
                    });

                    card.innerHTML = `
                        <div class="flex justify-between items-center">
                            <h2 class="text-base sm:text-lg font-semibold text-blue-800">Partición #${particion.id_asignacion}</h2>
                            <span class="text-xs sm:text-sm font-semibold text-white bg-blue-600 px-2 py-1 rounded">${particion.estado}</span>
                        </div>

                        <div class="flex items-center gap-3 text-gray-700">
                            <i data-lucide="map-pin" class="min-w-[20px] min-h-[20px] w-5 h-5 text-blue-500"></i>
                            <p class="flex-1"><span class="font-medium">Origen:</span> ${particion.nombre_origen || "No definido"}</p>
                        </div>

                        <div class="flex items-center gap-3 text-gray-700">
                            <i data-lucide="map-pin" class="min-w-[20px] min-h-[20px] w-5 h-5 text-blue-500"></i>
                            <p class="flex-1"><span class="font-medium">Destino:</span> ${particion.nombre_destino || "No definido"}</p>
                        </div>

                        <div class="flex items-center gap-3 text-gray-700">
                            <i data-lucide="truck" class="min-w-[20px] min-h-[20px] w-5 h-5 text-yellow-600"></i>
                            <p class="flex-1"><span class="font-medium">Transporte:</span> ${particion.tipoTransporte.nombre} - ${particion.tipoTransporte.descripcion}</p>
                        </div>

                        <div class="flex items-center gap-3 text-gray-700">
                            <i data-lucide="truck" class="min-w-[20px] min-h-[20px] w-5 h-5 text-yellow-600"></i>
                            <p class="flex-1"><span class="font-medium">Vehículo:</span> ${particion.vehiculo.placa} (${particion.vehiculo.tipo})</p>
                        </div>
                    `;

                    contenedorEnvios.appendChild(card);
                });

                lucide.createIcons();
            }
        } else {
            contenedorEnvios.innerHTML = `<p class="text-red-500 font-semibold">${particiones.error || "No se pudieron cargar las particiones en curso."}</p>`;
        }
    } catch (error) {
        console.error("Error al cargar las particiones en curso:", error);
        contenedorEnvios.innerHTML = `<p class="text-red-500 font-semibold">Error al conectar con el servidor.</p>`;
    }
});

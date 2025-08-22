/* =========================================================
   PARTICIONES DE UN ENVÍO ENTREGADO
   ======================================================= */
(() => {
    const tabla = document.getElementById('tabla-particiones');
    const btnVolver = document.getElementById("btn-volver");
    const idEnvio = localStorage.getItem('idEnvioSeleccionado');
    const token   = localStorage.getItem('token');
    if(!tabla || !idEnvio || !token) return;

    // Configurar el botón de volver atrás
    if (btnVolver) {
      btnVolver.addEventListener("click", function() {
        cargarVista("documentos");
      });
    }

    (async ()=>{
        try{
            const r   = await fetch(
                buildUrl(`/envios/documento/${idEnvio}`),
                {headers:{Authorization:`Bearer ${token}`}}
            );
            const d   = await r.json();
            render(d.particiones || []);
        }catch(err){
            console.error(err);
            tabla.innerHTML =
                `<tr><td colspan="5" class="py-10 text-center text-red-600">
          No se pudieron cargar las particiones
        </td></tr>`;
        }
    })();

    function render(list){
        if(!list.length){
            tabla.innerHTML =
                `<tr><td colspan="5" class="py-10 text-center text-gray-500">
          No hay particiones para este envío
        </td></tr>`;
            return;
        }
        tabla.innerHTML = '';
        list.forEach(p=>{
            const tr   = document.createElement('tr');
            tr.className = "hover:bg-blue-50 transition";
            tr.innerHTML = `
        <td class="px-6 py-4 font-semibold">#${p.id_asignacion}</td>
        <td class="px-6 py-4">${badge(p.estado)}</td>
        <td class="px-6 py-4">${p.transportista?.nombre || '—'} ${p.transportista?.apellido || ''}</td>
        <td class="px-6 py-4">${p.vehiculo?.placa || '—'}</td>
        <td class="px-6 py-4 text-center">
          <button class="text-primary underline"
                  onclick="verDoc(${p.id_asignacion})">
            Ver documento
          </button>
        </td>`;
            tabla.appendChild(tr);
        });
    }

    function badge(e=''){
        const est = e.toLowerCase();
        if(est.includes('entregado'))
            return `<span class="badge green">${e}</span>`;
        if(est.includes('curso'))
            return `<span class="badge yellow">${e}</span>`;
        return `<span class="badge gray">${e}</span>`;
    }

    window.verDoc = id=>{
        localStorage.setItem('idAsignacionSeleccionada', id);
        cargarVista('documentos_final');        // ← tu router SPA
    };
})();

(function () {
  const token = localStorage.getItem("token");

  async function obtenerEnvios() {
    try {
      const res = await fetch(buildUrl('/envios/mis-envios'), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!res.ok) {
        throw new Error("No se pudo obtener los envíos");
      }

      const envios = await res.json();
      return envios;
    } catch (err) {
      console.error("❌ Error al obtener los envíos:", err);
      return [];
    }
  }

  function generarCards(envios, tipo) {
    const container = document.getElementById('cards-container');
    if (!container) return;

    container.innerHTML = '';

    const filtrados = envios.filter(envio => {
      if (tipo === 'anteriores') return envio.estado === 'Entregado';
      if (tipo === 'curso') return envio.estado === 'En curso';
      if (tipo === 'pendientes') return envio.estado === 'Pendiente' || envio.estado === 'Asignado';
      return true;
    });

    if (filtrados.length === 0) {
      container.innerHTML = '<p class="text-gray-500 text-center py-4">No hay envíos para mostrar</p>';
      return;
    }

    filtrados.forEach(envio => {
      const card = document.createElement('div');
      card.className = 'bg-white rounded-lg shadow-md p-4 border border-gray-200';

      const fecha = envio.fecha_recogida ? new Date(envio.fecha_recogida).toLocaleDateString() : '—';
      const horaRecogida = (envio.hora_recogida && envio.hora_recogida !== '00:00:00.000Z') 
        ? envio.hora_recogida.substring(0, 5) 
        : '—';
      const horaEntrega = (envio.hora_entrega && envio.hora_entrega !== '00:00:00.000Z') 
        ? envio.hora_entrega.substring(0, 5) 
        : '—';

      const nombreOrigen = envio.nombre_origen || 'Origen desconocido';
      const nombreDestino = envio.nombre_destino || 'Destino desconocido';

      card.innerHTML = `
        <div class="flex justify-between items-start mb-2">
          <span class="font-bold text-primary">ID: ${envio.id}</span>
          <span class="${
            envio.estado === 'Pendiente' ? 'bg-yellow-100 text-yellow-800' :
            envio.estado === 'Asignado' ? 'bg-purple-100 text-purple-800' :
            envio.estado === 'En curso' ? 'bg-blue-100 text-blue-800' :
            envio.estado === 'Entregado' ? 'bg-green-100 text-green-800' :
            'bg-gray-100 text-gray-800'
          } text-xs px-2 py-1 rounded">${envio.estado}</span>
        </div>

        <div class="grid grid-cols-2 gap-2 mb-2">
          <div>
            <div class="text-sm font-medium">Recogida</div>
            <div class="text-sm text-gray-800">${fecha}</div>
            <div class="text-sm text-gray-600">${horaRecogida}</div>
          </div>
          <div>
            <div class="text-sm font-medium">Entrega</div>
            <div class="text-sm text-gray-800">${fecha}</div>
            <div class="text-sm text-gray-600">${horaEntrega}</div>
          </div>
        </div>

        <div class="flex space-x-4 mt-2">
          <div class="text-sm text-gray-600"><strong>Origen:</strong> ${nombreOrigen}</div>
          <div class="text-sm text-gray-600"><strong>Destino:</strong> ${nombreDestino}</div>
        </div>
      `;

      card.addEventListener('click', () => {
        localStorage.setItem('envioEnSeguimiento', envio.id); 
        cargarVista('seguimiento_envio');
      });

      container.appendChild(card);
    });
  }

  function resaltarBotonActivo(idActivo) {
    const botones = ['envios-curso', 'envios-anteriores', 'envios-pendientes'];

    botones.forEach(id => {
      const btn = document.getElementById(id);
      if (!btn) return;

      if (id === idActivo) {
        btn.classList.add('border-blue-600', 'text-blue-600');
        btn.classList.remove('border-transparent', 'text-gray-500', 'hover:text-gray-700');
      } else {
        btn.classList.remove('border-blue-600', 'text-blue-600');
        btn.classList.add('border-transparent', 'text-gray-500', 'hover:text-gray-700');
      }
    });
  }

  async function inicializar(tipoPorDefecto = 'curso') {
    const envios = await obtenerEnvios();

    document.getElementById('envios-curso')?.addEventListener('click', () => {
      generarCards(envios, 'curso');
      resaltarBotonActivo('envios-curso');
    });

    document.getElementById('envios-anteriores')?.addEventListener('click', () => {
      generarCards(envios, 'anteriores');
      resaltarBotonActivo('envios-anteriores');
    });

    document.getElementById('envios-pendientes')?.addEventListener('click', () => {
      generarCards(envios, 'pendientes');
      resaltarBotonActivo('envios-pendientes');
    });

    generarCards(envios, tipoPorDefecto);
    resaltarBotonActivo('envios-curso');
  }

  inicializar();
})();

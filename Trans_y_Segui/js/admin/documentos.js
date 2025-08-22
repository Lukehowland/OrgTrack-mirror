(function () {
    const inputBuscar = document.getElementById('input-buscar-cliente');
    const contenedorClientes = document.getElementById('contenedor-clientes');
    const templateCliente = document.getElementById('template-cliente');

    if (!inputBuscar || !contenedorClientes || !templateCliente) {
      console.warn("⚠️ Elementos del DOM no encontrados en la vista actual");
      return;
    }

    let clientes = [];

    function mostrarClientes(lista) {
      contenedorClientes.innerHTML = '';
      lista.forEach(cliente => {
        const clone = templateCliente.content.cloneNode(true);

        const nombreCompleto = `${cliente.nombre} ${cliente.apellido}`;
        clone.querySelector('.nombre-cliente').textContent = nombreCompleto;
        clone.querySelector('.correo-cliente').textContent = cliente.correo;

        const btnVerHistorial = clone.querySelector('.btn-ver-historial');
        if (btnVerHistorial) {
          btnVerHistorial.addEventListener('click', () => {
            localStorage.setItem('idClienteHistorial', cliente.id);
            cargarVista("documentos_envio");
          });
        }

        contenedorClientes.appendChild(clone);
      });
    }

    async function obtenerClientesDesdeAPI() {
      try {
        const token = localStorage.getItem('token');

        if (!token) {
          contenedorClientes.innerHTML = '<p class="text-red-600 text-sm">Token no disponible</p>';
          return;
        }

        const res = await fetch(buildUrl('/usuarios/clientes'), {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (!res.ok) {
          throw new Error(`Error ${res.status}: ${res.statusText}`);
        }

        clientes = await res.json();
        mostrarClientes(clientes);
      } catch (err) {
        console.error('❌ Error al obtener clientes:', err);
        contenedorClientes.innerHTML = '<p class="text-red-600 text-sm">No se pudieron cargar los clientes.</p>';
      }
    }

    inputBuscar.addEventListener('input', () => {
      const texto = inputBuscar.value.toLowerCase();
      const filtrados = clientes.filter(c =>
        `${c.nombre} ${c.apellido}`.toLowerCase().includes(texto) ||
        c.correo.toLowerCase().includes(texto)
      );
      mostrarClientes(filtrados);
    });

    obtenerClientesDesdeAPI();
  })();

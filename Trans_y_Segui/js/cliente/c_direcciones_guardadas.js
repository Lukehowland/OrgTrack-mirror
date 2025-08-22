(function () {
  // Crear contenedor de notificaciones si no existe
  if (!document.getElementById('notification-container')) {
    const notifContainer = document.createElement('div');
    notifContainer.id = 'notification-container';
    notifContainer.className = 'fixed top-4 right-4 z-50 space-y-4 max-w-xs w-full';
    document.body.appendChild(notifContainer);

    // Añadir estilos CSS para la animación de actualización de notificaciones
    const styleElement = document.createElement('style');
    styleElement.textContent = `
      @keyframes notification-pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.03); }
        100% { transform: scale(1); }
      }
      .refresh-pulse {
        animation: notification-pulse 0.3s ease;
        box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.5);
      }
    `;
    document.head.appendChild(styleElement);
  }

  const container = document.getElementById('contenedor-direcciones');
  const template = document.getElementById('template-direccion');
  const boton = document.getElementById('btn-nueva-direccion');
  const sidebar = document.querySelector('.sidebar');
  const wrapper = document.getElementById('direccion-wrapper');
  let modalConfirmacion = document.getElementById('modal-confirmacion');
  let modalContent = document.getElementById('modal-content');
  let btnCancelar = document.getElementById('btn-cancelar');
  let btnConfirmar = document.getElementById('btn-confirmar');

  if (!container || !template || !wrapper || !sidebar) return;

  /* ──────────────────────────────────────────────
     1) Sistema de notificaciones
  ────────────────────────────────────────────── */
  const notificacionesActivas = new Map();

  // Registrar qué mensajes de error se están mostrando actualmente
  const erroresActivos = new Set();

  function mostrarNotificacion(mensaje, tipo = 'info', duracion = 5000, html = false) {
    console.log('Mostrando notificación:', mensaje, tipo);

    // Crear un identificador para el mensaje para detectar duplicados
    const mensajeHash = `${tipo}-${mensaje}`;

    // Para errores, verificar si ya existe en el Set de errores activos
    if (tipo === 'error') {
      if (erroresActivos.has(mensaje)) {
        console.log('Error duplicado evitado:', mensaje);
        return;
      }

      // Registrar este error como activo
      erroresActivos.add(mensaje);

      // Programar la eliminación del error del Set después de la duración
      setTimeout(() => {
        erroresActivos.delete(mensaje);
      }, duracion + 500); // Añadir un pequeño margen
    }

    // Limpiar notificaciones que ya no existen en el DOM
    const idsParaEliminar = [];
    for (const [id, notif] of notificacionesActivas.entries()) {
      if (!document.body.contains(notif)) {
        idsParaEliminar.push(id);
      }
    }

    // Eliminar las entradas inválidas
    idsParaEliminar.forEach(id => notificacionesActivas.delete(id));

    // Verificar si ya existe una notificación similar activa
    for (const [id, existingNotif] of notificacionesActivas.entries()) {
      // Comprobamos si hay una notificación con el mismo tipo y mensaje
      const existingText = html
        ? existingNotif.querySelector('p')?.innerHTML
        : existingNotif.querySelector('p')?.textContent;

      if (existingText === mensaje && id.startsWith(tipo)) {
        console.log('Notificación duplicada evitada:', mensaje);
        // Si encontramos un duplicado, renovamos su tiempo de duración
        // Primero cancelamos cualquier timeout existente
        if (existingNotif.timeoutId) {
          clearTimeout(existingNotif.timeoutId);
        }

        // Establecemos un nuevo timeout
        existingNotif.timeoutId = setTimeout(() => {
          removerNotificacion(existingNotif, id);
          // Si es un error, también lo eliminamos del Set
          if (tipo === 'error') {
            erroresActivos.delete(mensaje);
          }
        }, duracion);

        // Hacer un pequeño efecto para mostrar que se renovó
        existingNotif.classList.add('refresh-pulse');
        setTimeout(() => {
          existingNotif.classList.remove('refresh-pulse');
        }, 300);

        return id; // Devolvemos el ID existente
      }
    }

    // Crear ID único para esta notificación
    const ahora = Date.now();
    const notifId = `${tipo}-${ahora}`;

    // Si es una notificación de eliminación exitosa, usamos duración más larga
    if (tipo === 'success' && mensaje.includes('eliminada')) {
      duracion = 8000; // Duración más larga para notificaciones de eliminación
    }

    const container = document.getElementById('notification-container');
    if (!container) {
      console.error('No se encontró el contenedor de notificaciones');
      return;
    }

    const notif = document.createElement('div');
    notif.className = `notification p-3 rounded-lg shadow-md transform transition-all duration-300 flex items-center gap-3 ${
        tipo === 'error' ? 'bg-red-50 text-red-700 border-l-4 border-red-500' :
            tipo === 'success' ? 'bg-green-50 text-green-700 border-l-4 border-green-500' :
                'bg-blue-50 text-blue-700 border-l-4 border-blue-500'
    }`;

    // Aplicar clase adicional para notificaciones de eliminación exitosa
    if (tipo === 'success' && mensaje.includes('eliminada')) {
      notif.classList.add('success-delete');
    }

    const icon = document.createElement('span');
    icon.className = 'material-symbols-rounded';
    icon.textContent = tipo === 'error' ? 'error' :
        tipo === 'success' ? 'check_circle' : 'info';

    const texto = document.createElement('p');
    texto.className = 'flex-1';

    if (html) {
      texto.innerHTML = mensaje;
    } else {
      texto.textContent = mensaje;
    }

    const closeBtn = document.createElement('button');
    closeBtn.className = 'text-gray-400 hover:text-gray-600';
    closeBtn.innerHTML = '&times;';
    closeBtn.onclick = () => {
      removerNotificacion(notif, notifId);
    };

    notif.appendChild(icon);
    notif.appendChild(texto);
    notif.appendChild(closeBtn);

    // Registrar notificación activa
    notificacionesActivas.set(notifId, notif);

    // Añadir a container
    container.appendChild(notif);

    // Animación de entrada
    notif.classList.add('opacity-0', 'scale-95');
    setTimeout(() => notif.classList.remove('opacity-0', 'scale-95'), 10);

    // Animación de salida después de la duración
    notif.timeoutId = setTimeout(() => {
      removerNotificacion(notif, notifId);
    }, duracion);

    return notifId; // Devolver ID para poder eliminar la notificación después
  }

  function removerNotificacion(notif, notifId) {
    if (!notif || notif.classList.contains('removing')) return;

    // Limpiar cualquier timeout pendiente
    if (notif.timeoutId) {
      clearTimeout(notif.timeoutId);
      notif.timeoutId = null;
    }

    notif.classList.add('removing', 'opacity-0', 'scale-95');

    setTimeout(() => {
      // Verificar que el elemento aún exista en el DOM antes de intentar eliminarlo
      if (document.body.contains(notif)) {
        // Eliminar el mensaje de error del Set de errores activos si es una notificación de error
        if (notifId.startsWith('error-')) {
          const texto = notif.querySelector('p')?.textContent;
          if (texto && erroresActivos.has(texto)) {
            erroresActivos.delete(texto);
          }
        }

        notif.remove();
      }

      // Siempre eliminar del Map para evitar memory leaks
      notificacionesActivas.delete(notifId);
    }, 300);
  }

  /* ──────────────────────────────────────────────
     2) Gestión del modal de confirmación
  ────────────────────────────────────────────── */
  // Crear modal de confirmación si no existe
  if (!modalConfirmacion) {
    const modalHTML = `
      <div id="modal-confirmacion" class="fixed inset-0 bg-gray-900 bg-opacity-60 backdrop-blur-sm z-40 flex items-center justify-center hidden transition-opacity duration-300">
        <div class="bg-white rounded-lg shadow-2xl p-6 max-w-md w-full mx-4 transform transition-all duration-300 scale-95 opacity-0" id="modal-content">
          <div class="text-center mb-6">
            <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-50 text-red-500 mb-4">
              <span class="material-symbols-rounded text-4xl">delete</span>
            </div>
            <h3 class="text-xl font-bold text-gray-800">Confirmar eliminación</h3>
            <div class="mt-4 p-3 bg-gray-50 rounded-lg border-l-4 border-blue-500 text-left max-h-28 overflow-y-auto">
              <p class="font-medium text-gray-700 break-words">
                <span class="text-sm text-gray-500">La información aparecerá aquí</span>
              </p>
            </div>
            <p class="text-gray-600 mt-4">
              ¿Estás seguro de que quieres eliminar esta dirección? Esta acción no se puede deshacer.
            </p>
          </div>
          <div class="flex justify-center gap-4 mt-6">
            <button id="btn-cancelar" class="px-5 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors font-medium flex items-center gap-2">
              <span class="material-symbols-rounded text-sm">close</span>
              Cancelar
            </button>
            <button id="btn-confirmar" class="px-5 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium shadow-sm flex items-center gap-2">
              <span class="material-symbols-rounded text-sm">delete</span>
              Eliminar
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    modalConfirmacion = document.getElementById('modal-confirmacion');
    modalContent = document.getElementById('modal-content');
    btnCancelar = document.getElementById('btn-cancelar');
    btnConfirmar = document.getElementById('btn-confirmar');
  }

  let direccionActual = null;

  function mostrarModal(direccion, callback) {
    // Guardar la dirección actual para referencia en el mensaje
    direccionActual = direccion;

    // Recrear el contenido del modal para mejorar la presentación con nombres largos
    const modalContenido = modalContent.querySelector('.text-center');
    if (modalContenido && direccion.nombreOrigen && direccion.nombreDestino) {
      // Limitar la longitud del mensaje
      const nombreOrigenCorto = direccion.nombreOrigen.length > 20
        ? direccion.nombreOrigen.substring(0, 20) + "..."
        : direccion.nombreOrigen;

      const nombreDestinoCorto = direccion.nombreDestino.length > 20
        ? direccion.nombreDestino.substring(0, 20) + "..."
        : direccion.nombreDestino;

      // Reemplazar el contenido completo para mejorar la presentación
      modalContenido.innerHTML = `
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-50 text-red-500 mb-4">
          <span class="material-symbols-rounded text-4xl">delete</span>
        </div>
        <h3 class="text-xl font-bold text-gray-800">Confirmar eliminación</h3>
        <div class="mt-4 p-3 bg-gray-50 rounded-lg border-l-4 border-blue-500">
          <p class="font-medium text-gray-700">Origen: <span class="text-blue-600">${direccion.nombreOrigen}</span></p>
          <p class="font-medium text-gray-700">Destino: <span class="text-blue-600">${direccion.nombreDestino}</span></p>
        </div>
        <p class="text-gray-600 mt-4">
          ¿Estás seguro de que quieres eliminar esta dirección? Esta acción no se puede deshacer.
        </p>
      `;
    }

    // Mostrar el modal
    modalConfirmacion.classList.remove('hidden');
    document.body.classList.add('overflow-hidden'); // Prevenir scroll

    // Animar la entrada
    setTimeout(() => {
      modalContent.classList.remove('scale-95', 'opacity-0');
    }, 10);

    // Configurar botones
    const cancelarClick = () => {
      cerrarModal();
      mostrarNotificacion('Eliminación cancelada', 'info');
    };

    const confirmarClick = async () => {
      cerrarModal();
      await callback();
    };

    // Asegurar que los listeners no se dupliquen
    btnCancelar.removeEventListener('click', cancelarClick);
    btnConfirmar.removeEventListener('click', confirmarClick);

    // Agregar nuevos listeners
    btnCancelar.addEventListener('click', cancelarClick);
    btnConfirmar.addEventListener('click', confirmarClick);

    // Cerrar modal al hacer clic fuera del contenido
    const outsideClickHandler = (e) => {
      if (e.target === modalConfirmacion) {
        cerrarModal();
        mostrarNotificacion('Eliminación cancelada', 'info');
        modalConfirmacion.removeEventListener('click', outsideClickHandler);
      }
    };

    modalConfirmacion.addEventListener('click', outsideClickHandler);

    // Cerrar modal con la tecla ESC
    const escKeyHandler = (e) => {
      if (e.key === 'Escape') {
        cerrarModal();
        mostrarNotificacion('Eliminación cancelada', 'info');
        document.removeEventListener('keydown', escKeyHandler);
      }
    };

    document.addEventListener('keydown', escKeyHandler);
  }

  function cerrarModal() {
    // Animar la salida
    modalContent.classList.add('scale-95', 'opacity-0');

    // Permitir scroll nuevamente
    document.body.classList.remove('overflow-hidden');

    // Ocultar el modal después de la animación
    setTimeout(() => {
      modalConfirmacion.classList.add('hidden');
    }, 300);
  }

  /* ──────────────────────────────────────────────
     3) Ajuste de layout y carga de datos
  ────────────────────────────────────────────── */
  const ajustarLayout = () => {
    const collapsed = sidebar.classList.contains('collapsed');
    wrapper.classList.remove('ml-[270px]', 'ml-[85px]');
    wrapper.classList.add(collapsed ? 'ml-[85px]' : 'ml-[270px]');
  };

  ajustarLayout();

  const observer = new MutationObserver(ajustarLayout);
  observer.observe(sidebar, { attributes: true, attributeFilter: ['class'] });
  const token = localStorage.getItem("token");

  // Añadir estado de carga
  container.innerHTML = `
    <div class="flex justify-center items-center py-10">
      <div class="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      <span class="ml-3 text-gray-600">Cargando direcciones...</span>
    </div>
  `;

  fetch(buildUrl("/ubicaciones"), {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`
    }
  })
    .then(res => {
      if (!res.ok) {
        throw new Error(`Error HTTP: ${res.status}`);
      }
      return res.json();
    })
    .then(data => {
      console.log("Datos obtenidos de la API:", data);

      if (!Array.isArray(data)) {
        throw new Error("Respuesta no válida. El backend no devolvió un array.");
      }

      container.innerHTML = '';

      // Mapa global para registrar direcciones en proceso de eliminación o ya eliminadas
      const direccionesEnProceso = new Map();

      if (data.length === 0) {
        container.innerHTML = `
          <div class="py-12 text-center flex flex-col items-center">
            <span class="material-symbols-rounded text-4xl text-gray-400 mb-4">location_off</span>
            <p class="text-gray-500 mb-2">No hay direcciones guardadas</p>
            <p class="text-gray-400 text-sm mb-6">Agrega una nueva dirección para empezar</p>
            <button id="btn-nueva-direccion-empty" class="bg-primary text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors">
              + Nueva dirección
            </button>
          </div>
        `;

        // Agregar listener al botón de estado vacío
        document.getElementById('btn-nueva-direccion-empty')?.addEventListener('click', () => {
          cargarVista("nueva_direccion");
        });

        return;
      }

      data.forEach(direccion => {
        const clone = template.content.cloneNode(true);
        const span = clone.querySelector('span');
        const botonEditar = clone.querySelector('button');
        const botonEliminar = clone.querySelector('.btn-eliminar');

        span.textContent = `${direccion.nombreOrigen} → ${direccion.nombreDestino}`;

        botonEditar.addEventListener('click', () => {
          const id = direccion._id;
          cargarVista(`editar_direccion?id=${id}`);
        });

        botonEliminar?.addEventListener('click', () => {
          // Verificar si la dirección ya está siendo procesada o fue eliminada
          if (direccionesEnProceso.has(direccion._id)) {
            const estado = direccionesEnProceso.get(direccion._id);

            if (estado === 'ELIMINADA') {
              // No mostrar notificación, solo eliminar silenciosamente la fila
              console.log("Dirección ya eliminada. Eliminando fila de la interfaz.");

              // Eliminar la fila del DOM ya que sabemos que fue eliminada
              const fila = botonEliminar.closest('.flex.justify-between');
              if (fila) {
                fila.style.transition = 'all 0.3s ease';
                fila.style.opacity = '0';
                setTimeout(() => {
                  if (document.body.contains(fila)) {
                    fila.remove();
                  }

                  // Si no quedan direcciones, mostrar el estado vacío
                  if (container && container.children.length === 0) {
                    container.innerHTML = `
                      <div class="py-12 text-center flex flex-col items-center">
                        <span class="material-symbols-rounded text-4xl text-gray-400 mb-4">location_off</span>
                        <p class="text-gray-500 mb-2">No hay direcciones guardadas</p>
                        <p class="text-gray-400 text-sm mb-6">Agrega una nueva dirección para empezar</p>
                        <button id="btn-nueva-direccion-empty" class="bg-primary text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors">
                          + Nueva dirección
                        </button>
                      </div>
                    `;
                    document.getElementById('btn-nueva-direccion-empty')?.addEventListener('click', () => {
                      cargarVista("nueva_direccion");
                    });
                  }
                }, 300);
              }
              return;
            } else {
              mostrarNotificacion("Esta dirección ya se está procesando", "info");
            }
            return;
          }

          // Mostrar modal de confirmación con la dirección actual
          mostrarModal(direccion, async () => {
            // Marcar esta dirección como en proceso
            direccionesEnProceso.set(direccion._id, true);

            // Desactivar el botón de eliminar para evitar clics múltiples
            const filaActual = botonEliminar.closest('.flex.justify-between');
            if (filaActual) {
              const btnEliminar = filaActual.querySelector('.btn-eliminar');
              if (btnEliminar) {
                btnEliminar.disabled = true;
                btnEliminar.classList.add('opacity-50', 'cursor-not-allowed');
              }
            }

            try {
              // Verificar si el ID es válido antes de hacer la petición
              if (!direccion._id || typeof direccion._id !== 'string' || direccion._id.trim() === '') {
                mostrarNotificacion("Error: ID de dirección inválido", "error");
                direccionesEnProceso.delete(direccion._id);
                return;
              }

              console.log(`Eliminando dirección con ID: ${direccion._id}`);

              const res = await fetch(buildUrl(`/ubicaciones/${direccion._id}`), {
                method: "DELETE",
                headers: {
                  "Authorization": `Bearer ${token}`
                }
              });

              let respData;
              try {
                respData = await res.json();
              } catch (e) {
                console.error("Error al parsear la respuesta JSON:", e);
                respData = { error: "Error al procesar la respuesta del servidor" };
              }

              if (res.ok) {
                // Marcar como ELIMINADA (no solo en proceso)
                direccionesEnProceso.set(direccion._id, 'ELIMINADA');

                // Mostrar notificación de éxito
                mostrarNotificacion("Dirección eliminada correctamente", "success", 5000);

                // Animación de salida para la fila eliminada
                const filaEliminada = botonEliminar.closest('.flex.justify-between');
                if (filaEliminada) {
                  // Aplicar estilo de eliminado
                  filaEliminada.style.transition = 'all 0.5s ease';
                  filaEliminada.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                  filaEliminada.style.opacity = '0.7';
                  filaEliminada.style.transform = 'translateX(10px)';

                  // Definir una función para eliminar la fila de manera segura
                  const eliminarFila = () => {
                    // Verificar que el elemento siga existiendo antes de manipularlo
                    if (!document.body.contains(filaEliminada)) {
                      // No eliminamos del mapa para mantener el registro de que está eliminada
                      return;
                    }

                    filaEliminada.style.height = `${filaEliminada.offsetHeight}px`;
                    filaEliminada.style.overflow = 'hidden';

                    setTimeout(() => {
                      // Verificar nuevamente que el elemento siga existiendo
                      if (!document.body.contains(filaEliminada)) {
                        direccionesEnProceso.delete(direccion._id);
                        return;
                      }

                      filaEliminada.style.height = '0';
                      filaEliminada.style.padding = '0';
                      filaEliminada.style.margin = '0';
                      filaEliminada.style.opacity = '0';

                      setTimeout(() => {
                        // Verificar una última vez antes de eliminar
                        if (!document.body.contains(filaEliminada)) {
                          direccionesEnProceso.delete(direccion._id);
                          return;
                        }

                        filaEliminada.remove();
                        // NO eliminamos del mapa para mantener el registro de que ya fue eliminada
                        // direccionesEnProceso mantiene el estado 'ELIMINADA'

                        // Si no quedan direcciones, mostrar el estado vacío
                        if (container && container.children.length === 0) {
                          container.innerHTML = `
                            <div class="py-12 text-center flex flex-col items-center">
                              <span class="material-symbols-rounded text-4xl text-gray-400 mb-4">location_off</span>
                              <p class="text-gray-500 mb-2">No hay direcciones guardadas</p>
                              <p class="text-gray-400 text-sm mb-6">Agrega una nueva dirección para empezar</p>
                              <button id="btn-nueva-direccion-empty" class="bg-primary text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors">
                                + Nueva dirección
                              </button>
                            </div>
                          `;

                          // Agregar listener al botón de estado vacío
                          document.getElementById('btn-nueva-direccion-empty')?.addEventListener('click', () => {
                            cargarVista("nueva_direccion");
                          });
                        }
                      }, 300);
                    }, 50);
                  };

                  // Ejecutar la animación después de un pequeño retraso
                  setTimeout(eliminarFila, 300);
                } else {
                  // Si no encontramos la fila pero la eliminación fue exitosa,
                  // mantenemos el registro de que está eliminada
                  direccionesEnProceso.set(direccion._id, 'ELIMINADA');
                }
              } else {
                // Manejo específico de errores del servidor
                if (res.status === 400 && respData.error?.includes("en uso")) {
                  mostrarNotificacion("No se puede eliminar esta dirección porque está siendo utilizada en un envío activo.", "error");
                  // No marcar como eliminada, permitir intentar de nuevo
                  direccionesEnProceso.delete(direccion._id);
                } else if (res.status === 404) {
                  // En caso de 404, no mostrar alerta, solo eliminar silenciosamente la fila
                  // Mantener como eliminada para evitar intentos repetidos
                  direccionesEnProceso.set(direccion._id, 'ELIMINADA');
                  console.log("Dirección no encontrada (404). Eliminando de la interfaz silenciosamente.");

                  // Eliminar la fila de la interfaz sin mostrar notificación
                  const filaEliminada = botonEliminar.closest('.flex.justify-between');
                  if (filaEliminada) {
                    filaEliminada.style.transition = 'all 0.5s ease';
                    filaEliminada.style.opacity = '0';
                    setTimeout(() => {
                      if (document.body.contains(filaEliminada)) {
                        filaEliminada.remove();
                      }

                      // Si no quedan direcciones, mostrar el estado vacío
                      if (container && container.children.length === 0) {
                        container.innerHTML = `
                          <div class="py-12 text-center flex flex-col items-center">
                            <span class="material-symbols-rounded text-4xl text-gray-400 mb-4">location_off</span>
                            <p class="text-gray-500 mb-2">No hay direcciones guardadas</p>
                            <p class="text-gray-400 text-sm mb-6">Agrega una nueva dirección para empezar</p>
                            <button id="btn-nueva-direccion-empty" class="bg-primary text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors">
                              + Nueva dirección
                            </button>
                          </div>
                        `;

                        document.getElementById('btn-nueva-direccion-empty')?.addEventListener('click', () => {
                          cargarVista("nueva_direccion");
                        });
                      }
                    }, 500);
                  }
                } else if (res.status >= 500) {
                  mostrarNotificacion("Error del servidor. Inténtalo de nuevo más tarde.", "error");
                } else {
                  mostrarNotificacion(respData.error || "Error al eliminar la dirección", "error");
                }

                // Liberar la dirección del mapa de procesamiento en caso de error
                direccionesEnProceso.delete(direccion._id);
              }
            } catch (err) {
              console.error("Error al eliminar dirección:", err);
              // Liberar la dirección del mapa de procesamiento en caso de error
              direccionesEnProceso.delete(direccion._id);

              // Evitar mostrar notificaciones duplicadas de error
              mostrarNotificacion("Fallo al conectar con el servidor. Verifica tu conexión a internet.", "error");
            }
          });
        });

        container.appendChild(clone);
      });

      // Agregar animación de entrada a las filas
      const filas = container.querySelectorAll('.flex.justify-between');
      filas.forEach((fila, index) => {
        fila.style.opacity = '0';
        fila.style.transform = 'translateY(20px)';
        fila.style.transition = 'opacity 0.3s ease, transform 0.3s ease';

        setTimeout(() => {
          fila.style.opacity = '1';
          fila.style.transform = 'translateY(0)';
        }, 50 * index); // Efecto escalonado
      });
    })
    .catch(err => {
      console.error("❌ Error al obtener las direcciones:", err);
      container.innerHTML = `
        <div class="py-10 text-center flex flex-col items-center">
          <span class="material-symbols-rounded text-5xl text-red-400 mb-4">error</span>
          <p class="text-gray-700 font-medium mb-2">No se pudieron cargar las direcciones</p>
          <p class="text-gray-500 text-sm mb-6">${err.message || 'Error de conexión con el servidor'}</p>
          <button id="btn-reintentar" class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors">
            Reintentar
          </button>
        </div>
      `;

      // Agregar listener al botón de reintentar
      document.getElementById('btn-reintentar')?.addEventListener('click', () => {
        cargarVista("direcciones_guardadas");
      });
    });

  if (boton) {
    boton.addEventListener('click', () => {
      cargarVista("nueva_direccion");
    });
  }
})();

(function () {
    // ================== SISTEMA DE LIMPIEZA DE RECURSOS ==================
    let recursosActivos = {
        observer: null,
        timeouts: new Set(),
        intervals: new Set(),
        abortController: null,
        inicializado: false
    };

    // Función para limpiar todos los recursos cuando se sale de la vista
    function limpiarRecursos() {
        console.log('🧹 Limpiando recursos de clientes_y_envios.js...');

        // Desconectar MutationObserver
        if (recursosActivos.observer) {
            recursosActivos.observer.disconnect();
            recursosActivos.observer = null;
            console.log('✅ MutationObserver desconectado');
        }

        // Cancelar todos los timeouts
        recursosActivos.timeouts.forEach(timeoutId => {
            clearTimeout(timeoutId);
        });
        recursosActivos.timeouts.clear();
        console.log(`✅ ${recursosActivos.timeouts.size} timeouts cancelados`);

        // Cancelar todos los intervals
        recursosActivos.intervals.forEach(intervalId => {
            clearInterval(intervalId);
        });
        recursosActivos.intervals.clear();
        console.log(`✅ ${recursosActivos.intervals.size} intervals cancelados`);

        // Cancelar peticiones fetch pendientes
        if (recursosActivos.abortController) {
            recursosActivos.abortController.abort();
            recursosActivos.abortController = null;
            console.log('✅ Peticiones fetch canceladas');
        }

        recursosActivos.inicializado = false;
        console.log('🧹 Limpieza de recursos completada');
    }

    // Funciones auxiliares para manejar timeouts e intervals
    function crearTimeout(callback, delay) {
        const timeoutId = setTimeout(() => {
            recursosActivos.timeouts.delete(timeoutId);
            callback();
        }, delay);
        recursosActivos.timeouts.add(timeoutId);
        return timeoutId;
    }

    function crearInterval(callback, delay) {
        const intervalId = setInterval(callback, delay);
        recursosActivos.intervals.add(intervalId);
        return intervalId;
    }

    function cancelarTimeout(timeoutId) {
        if (recursosActivos.timeouts.has(timeoutId)) {
            clearTimeout(timeoutId);
            recursosActivos.timeouts.delete(timeoutId);
        }
    }

    function cancelarInterval(intervalId) {
        if (recursosActivos.intervals.has(intervalId)) {
            clearInterval(intervalId);
            recursosActivos.intervals.delete(intervalId);
        }
    }

    // ================== DETECCIÓN INMEDIATA DE VISTA INCORRECTA ==================
    function verificarVistaCorrecta() {
        const viewWrapper = document.getElementById('view-wrapper');
        if (!viewWrapper) return true;

        const contenido = viewWrapper.innerHTML;

        // Si NO contiene elementos específicos de clientes_y_envios, NO es la vista correcta
        const esVistaClientesEnvios = contenido.includes('input-buscar-cliente') ||
            contenido.includes('Clientes y Envíos') ||
            contenido.includes('contenedor-clientes');

        if (!esVistaClientesEnvios) {
            console.log('🚫 Vista incorrecta detectada. Este script no debe ejecutarse aquí.');
            limpiarRecursos();
            return false;
        }

        return true;
    }

    // Verificar INMEDIATAMENTE si estamos en la vista correcta
    if (!verificarVistaCorrecta()) {
        console.log('🛑 Abortando ejecución de clientes_y_envios.js - vista incorrecta');
        return; // Salir completamente del script
    }

    // Detectar cuando se sale de la vista actual
    const detectarCambioVista = () => {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'childList') {
                    // Verificar si seguimos en la vista correcta
                    if (!verificarVistaCorrecta()) {
                        console.log('🔄 Cambio de vista detectado, limpiando recursos...');
                        limpiarRecursos();
                        observer.disconnect(); // Desconectar este observer también
                    }
                }
            });
        });

        const viewWrapper = document.getElementById('view-wrapper');
        if (viewWrapper) {
            observer.observe(viewWrapper, { childList: true, subtree: true });
        }
    };

    // Inicializar detector de cambio de vista INMEDIATAMENTE
    detectarCambioVista();

    // ================== CÓDIGO ORIGINAL (modificado para quitar botón registrar) ==================
    // Declaramos variables para los elementos DOM
    let inputBuscar, contenedorClientes, templateCliente,
        progressContainer, progressBar, contadorClientes, mensajeInicial;

    // Función para buscar un elemento en todo el DOM, incluyendo shadow DOM
    function buscarElementoProfundo(id) {
        // Función recursiva para buscar en el árbol DOM
        function buscarEnNodo(nodo) {
            // Verificar si el nodo actual tiene el ID buscado
            if (nodo.id === id) {
                return nodo;
            }

            // Buscar en shadow DOM si existe
            if (nodo.shadowRoot) {
                const enShadow = buscarEnNodo(nodo.shadowRoot);
                if (enShadow) return enShadow;
            }

            // Buscar en los hijos
            for (const hijo of nodo.children || []) {
                const encontrado = buscarEnNodo(hijo);
                if (encontrado) return encontrado;
            }

            return null;
        }

        return buscarEnNodo(document.body);
    }

    // Función para obtener un elemento del DOM con múltiples fallbacks
    function obtenerElemento(id) {
        // Intenta primero con getElementById (más rápido)
        let elemento = document.getElementById(id);

        // Si no lo encuentra, intenta con querySelector
        if (!elemento) {
            elemento = document.querySelector(`#${id}`);
            if (elemento) {
                console.log(`⚠️ Elemento '${id}' encontrado con querySelector pero no con getElementById`);
            }
        }

        // Si aún no lo encuentra, busca en todo el DOM incluyendo shadow DOM
        if (!elemento) {
            elemento = buscarElementoProfundo(id);
            if (elemento) {
                console.log(`⚠️ Elemento '${id}' encontrado con búsqueda profunda`);
            }
        }

        // Si aún no lo encuentra, busca en iframes
        if (!elemento) {
            try {
                const iframes = document.querySelectorAll('iframe');
                for (const iframe of iframes) {
                    try {
                        const doc = iframe.contentDocument || iframe.contentWindow.document;
                        elemento = doc.getElementById(id);
                        if (elemento) {
                            console.log(`⚠️ Elemento '${id}' encontrado dentro de un iframe`);
                            break;
                        }
                    } catch (e) {
                        // Error de seguridad al acceder al iframe (origen cruzado)
                        console.log(`No se pudo acceder al contenido del iframe: ${e.message}`);
                    }
                }
            } catch (e) {
                console.error(`Error al buscar en iframes: ${e.message}`);
            }
        }

        return elemento;
    }

    // Función para crear elementos faltantes como último recurso
    function crearElementoFaltante(id, tipo = 'div') {
        console.warn(`🔧 Creando elemento faltante: ${id}`);
        const elemento = document.createElement(tipo);
        elemento.id = id;

        // Buscar o crear la estructura de contenedores adecuada
        let viewWrapper = document.getElementById('view-wrapper');
        if (!viewWrapper) {
            console.warn("Creando view-wrapper porque no existe");
            viewWrapper = document.createElement('div');
            viewWrapper.id = 'view-wrapper';
            viewWrapper.className = 'transition-all duration-300 ml-[270px] px-4';
            document.getElementById('main-content')?.appendChild(viewWrapper) || document.body.appendChild(viewWrapper);
        }

        // Buscar o crear el contenedor de clientes
        let clientesWrapper = document.getElementById('clientes-wrapper');
        if (!clientesWrapper) {
            console.warn("Creando clientes-wrapper porque no existe");
            clientesWrapper = document.createElement('div');
            clientesWrapper.id = 'clientes-wrapper';
            clientesWrapper.className = 'transition-all duration-300 ml-[120px] pr-6';
            viewWrapper.appendChild(clientesWrapper);
        }

        // Buscar o crear el contenedor de la tarjeta
        let cardContainer = clientesWrapper.querySelector('.w-full.max-w-7xl.mx-auto.bg-white');
        if (!cardContainer) {
            console.warn("Creando card container porque no existe");
            cardContainer = document.createElement('div');
            cardContainer.className = 'w-full max-w-7xl mx-auto bg-white p-8 pb-8 mb-10 rounded-xl shadow-lg max-h-[85vh] flex flex-col overflow-hidden';
            clientesWrapper.appendChild(cardContainer);
        }

        // Configuraciones específicas según el tipo de elemento
        if (id === 'template-cliente') {
            elemento.innerHTML = `
                <div class="bg-gray-50 hover:bg-blue-50 rounded-lg p-5 transition-all duration-200 border border-gray-200 hover:border-blue-300 hover:shadow-md group">
                    <div class="flex justify-between items-center">
                        <div class="flex items-center space-x-3">
                            <div class="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                                <span class="iniciales-cliente">CL</span>
                            </div>
                            <div>
                                <span class="block text-base font-semibold nombre-cliente text-gray-800 group-hover:text-blue-700 transition-colors">Nombre del cliente</span>
                                <span class="block text-sm correo-cliente text-gray-500">correo@ejemplo.com</span>
                            </div>
                        </div>
                        <div class="flex space-x-3">
                            <button class="btn-nuevo-envio flex items-center bg-gradient-to-r from-emerald-500 to-emerald-600 text-white px-5 py-2.5 rounded-lg text-[14px] font-medium hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 shadow-sm hover:shadow-md">
                                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
                                </svg>
                                Nuevo envío
                            </button>
                        </div>
                    </div>
                </div>
            `;
            // Añadir al final del documento para que esté disponible pero no visible
            document.body.appendChild(elemento);
            console.log("Template cliente creado y añadido al body");
        } else if (id === 'contenedor-clientes') {
            // Aplicar las clases correctas del contenedor original
            elemento.className = "flex-1 overflow-y-auto pr-2 space-y-2";
            elemento.innerHTML = `
                <div id="mensaje-inicial" class="flex flex-col items-center justify-center h-64 text-gray-500">
                    <svg class="w-16 h-16 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
                    </svg>
                    <p class="text-lg font-medium">Cargando lista de clientes</p>
                    <p class="text-sm">Un momento por favor...</p>
                </div>
            `;
            // Añadir al contenedor de la tarjeta
            cardContainer.appendChild(elemento);
            console.log("Contenedor clientes creado y añadido al card container");
        }

        return elemento;
    }

    // Función para inicializar los elementos DOM
    function inicializarElementosDOM() {
        console.log("🔍 Iniciando búsqueda de elementos DOM...");

        // Obtener todos los elementos necesarios usando la función con fallback
        inputBuscar = obtenerElemento('input-buscar-cliente');
        contenedorClientes = obtenerElemento('contenedor-clientes');
        templateCliente = obtenerElemento('template-cliente');
        progressContainer = obtenerElemento('progress-container');
        progressBar = obtenerElemento('progress-bar');
        contadorClientes = obtenerElemento('contador-clientes');
        mensajeInicial = obtenerElemento('mensaje-inicial');

        // Verificar elementos críticos y registrar cuáles faltan específicamente
        const elementosFaltantes = [];

        if (!inputBuscar) elementosFaltantes.push('input-buscar-cliente');
        if (!contenedorClientes) elementosFaltantes.push('contenedor-clientes');
        if (!templateCliente) elementosFaltantes.push('template-cliente');

        // Si faltan elementos críticos, registrar el error detallado
        if (elementosFaltantes.length > 0) {
            console.warn(`⚠️ Elementos del DOM no encontrados: ${elementosFaltantes.join(', ')}`);

            // Información de depuración adicional
            const viewWrapper = document.getElementById('view-wrapper');
            const viewWrapperHTML = viewWrapper?.innerHTML || 'No disponible';

            console.log('Estado del DOM:', {
                'mainContent existe': !!document.getElementById('view-wrapper'),
                'Contenido HTML cargado': viewWrapperHTML.length > 0,
                'Elementos totales en el documento': document.getElementsByTagName('*').length,
                'Elementos con ID en el documento': document.querySelectorAll('[id]').length
            });

            // Listar todos los elementos con ID para depuración
            console.log('Elementos con ID disponibles:');
            document.querySelectorAll('[id]').forEach(el => {
                console.log(`- ${el.id}`);
            });

            // Verificar si el HTML contiene los elementos que buscamos
            if (viewWrapperHTML.includes('contenedor-clientes')) {
                console.log('⚠️ El HTML contiene "contenedor-clientes" pero no se puede acceder al elemento');
            }
            if (viewWrapperHTML.includes('template-cliente')) {
                console.log('⚠️ El HTML contiene "template-cliente" pero no se puede acceder al elemento');
            }

            // Último recurso: crear los elementos faltantes
            let elementosCreados = false;

            if (!contenedorClientes) {
                contenedorClientes = crearElementoFaltante('contenedor-clientes');
                elementosCreados = true;
            }

            if (!templateCliente) {
                templateCliente = crearElementoFaltante('template-cliente', 'template');
                elementosCreados = true;
            }

            if (elementosCreados) {
                console.warn("⚠️ Se han creado elementos faltantes como último recurso");
                return true; // Continuar con la ejecución
            }

            return false;
        }

        console.log("✅ Todos los elementos DOM encontrados correctamente");
        return true;
    }

    let clientes = [];

    // Función para obtener las iniciales de un nombre
    function obtenerIniciales(nombre, apellido) {
        const inicial1 = nombre ? nombre.charAt(0).toUpperCase() : '';
        const inicial2 = apellido ? apellido.charAt(0).toUpperCase() : '';
        return inicial1 + inicial2 || 'CL';
    }

    // Función para actualizar el contador de clientes
    function actualizarContador(cantidad) {
        if (contadorClientes) {
            contadorClientes.textContent = `${cantidad} cliente${cantidad !== 1 ? 's' : ''}`;
        }
    }

    // Función para mostrar/ocultar el progress bar
    function mostrarProgressBar(mostrar) {
        if (progressContainer) {
            progressContainer.classList.toggle('hidden', !mostrar);
        }
    }

    // Función para animar el progress bar (MODIFICADA para usar el sistema de recursos)
    function animarProgressBar() {
        if (!progressBar) return;

        let width = 0;
        const interval = crearInterval(() => {
            if (width >= 90) {
                cancelarInterval(interval);
            } else {
                width += Math.random() * 15;
                progressBar.style.width = Math.min(width, 90) + '%';
            }
        }, 200);

        return interval;
    }

    // Función para completar el progress bar (MODIFICADA para usar el sistema de recursos)
    function completarProgressBar() {
        if (progressBar) {
            progressBar.style.width = '100%';
            crearTimeout(() => {
                mostrarProgressBar(false);
            }, 500);
        }
    }

    function mostrarClientes(lista) {
        // Ocultar mensaje inicial
        if (mensajeInicial) {
            mensajeInicial.style.display = 'none';
        }

        contenedorClientes.innerHTML = '';

        if (lista.length === 0) {
            contenedorClientes.innerHTML = `
          <div class="flex flex-col items-center justify-center h-64 text-gray-500">
            <svg class="w-16 h-16 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
            </svg>
            <p class="text-lg font-medium">No se encontraron clientes</p>
            <p class="text-sm">Intenta con otros términos de búsqueda</p>
          </div>
        `;
            actualizarContador(0);
            return;
        }

        lista.forEach(cliente => {
            const clone = templateCliente.content.cloneNode(true);

            const nombreCompleto = `${cliente.nombre} ${cliente.apellido}`;
            const iniciales = obtenerIniciales(cliente.nombre, cliente.apellido);

            // Actualizar contenido del cliente
            clone.querySelector('.nombre-cliente').textContent = nombreCompleto;
            clone.querySelector('.correo-cliente').textContent = cliente.correo;
            clone.querySelector('.iniciales-cliente').textContent = iniciales;

            // Event listener para nuevo envío
            clone.querySelector('.btn-nuevo-envio').addEventListener('click', () => {
                cargarVista(`crear_envio_cliente?id=${cliente.id}`);
            });

            contenedorClientes.appendChild(clone);
        });

        actualizarContador(lista.length);
    }

    async function obtenerClientesDesdeAPI() {
        try {
            // Crear AbortController para cancelar petición si es necesario
            recursosActivos.abortController = new AbortController();

            // Mostrar progress bar y animación
            mostrarProgressBar(true);
            const progressInterval = animarProgressBar();

            const token = localStorage.getItem('token');

            if (!token) {
                cancelarInterval(progressInterval);
                mostrarProgressBar(false);
                if (mensajeInicial) mensajeInicial.style.display = 'none';
                contenedorClientes.innerHTML = `
            <div class="flex flex-col items-center justify-center h-64 text-red-500">
              <svg class="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.734 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
              </svg>
              <p class="text-lg font-medium">Token no disponible</p>
              <p class="text-sm">Por favor, inicia sesión nuevamente</p>
            </div>
          `;
                return;
            }

            const res = await fetch(buildUrl('/usuarios/clientes'), {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                signal: recursosActivos.abortController.signal // Agregar signal para cancelar
            });

            if (!res.ok) {
                throw new Error(`Error ${res.status}: ${res.statusText}`);
            }

            clientes = await res.json();

            // Completar progress bar antes de mostrar clientes
            cancelarInterval(progressInterval);
            completarProgressBar();

            // Pequeño delay para una mejor experiencia visual (MODIFICADO para usar sistema de recursos)
            crearTimeout(() => {
                mostrarClientes(clientes);
            }, 300);

        } catch (err) {
            // Ignorar errores de cancelación
            if (err.name === 'AbortError') {
                console.log('🚫 Petición de clientes cancelada');
                return;
            }

            console.error('Error al obtener clientes:', err);
            mostrarProgressBar(false);
            if (mensajeInicial) mensajeInicial.style.display = 'none';

            contenedorClientes.innerHTML = `
          <div class="flex flex-col items-center justify-center h-64 text-red-500">
            <svg class="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <p class="text-lg font-medium">Error al cargar clientes</p>
            <p class="text-sm">Por favor, intenta nuevamente más tarde</p>
            <button onclick="location.reload()" class="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors">
              Reintentar
            </button>
          </div>
        `;
            actualizarContador(0);
        }
    }

    // Función para configurar event listeners
    function configurarEventListeners() {
        // Event listener para búsqueda con debounce (MODIFICADO para usar sistema de recursos)
        let searchTimeout;
        inputBuscar.addEventListener('input', () => {
            if (searchTimeout) {
                cancelarTimeout(searchTimeout);
            }
            searchTimeout = crearTimeout(() => {
                const texto = inputBuscar.value.toLowerCase().trim();

                if (texto === '') {
                    mostrarClientes(clientes);
                    return;
                }

                const filtrados = clientes.filter(c => {
                    const nombreCompleto = `${c.nombre} ${c.apellido}`.toLowerCase();
                    const correo = c.correo.toLowerCase();
                    return nombreCompleto.includes(texto) || correo.includes(texto);
                });

                mostrarClientes(filtrados);
            }, 300);
        });
    }

    // Configurar un MutationObserver para detectar cambios en el DOM (MODIFICADO para usar sistema de recursos)
    let observerConfigured = false;

    function configurarObservador() {
        if (observerConfigured) return;

        const viewWrapper = document.getElementById('view-wrapper');
        if (!viewWrapper) {
            console.warn("No se encontró el contenedor principal 'view-wrapper'");
            return;
        }

        recursosActivos.observer = new MutationObserver((mutations) => {
            // Si ya se inicializó correctamente, desconectar el observer
            if (inicializarElementosDOM()) {
                console.log("✅ Elementos DOM detectados por MutationObserver");
                if (recursosActivos.observer) {
                    recursosActivos.observer.disconnect();
                    recursosActivos.observer = null;
                }
                configurarEventListeners();
                obtenerClientesDesdeAPI();
            }
        });

        // Observar cambios en el árbol DOM
        recursosActivos.observer.observe(viewWrapper, {
            childList: true,
            subtree: true
        });

        observerConfigured = true;
        console.log("🔍 MutationObserver configurado para detectar cambios en el DOM");
    }

    // Función para verificar si el documento está listo
    function documentoListo() {
        return document.readyState === 'complete' || document.readyState === 'interactive';
    }

    // Función para intentar inicializar la aplicación con reintentos (MODIFICADA para usar sistema de recursos)
    function intentarInicializar(intentos = 0, maxIntentos = 30) {
        if (intentos >= maxIntentos) {
            console.error("Máximo número de intentos alcanzado. No se pudieron encontrar los elementos DOM.");
            console.error("Estado final del documento:", document.readyState);

            // Información de diagnóstico final
            const viewWrapper = document.getElementById('view-wrapper');
            console.error("Contenido final del view-wrapper:", viewWrapper?.innerHTML.substring(0, 200) + "...");

            // Limpiar recursos
            limpiarRecursos();
            return;
        }

        // Verificar si el documento está listo antes de buscar elementos
        if (!documentoListo() && intentos < 5) {
            console.log(`⏳ Documento no está listo (${document.readyState}). Esperando...`);
            crearTimeout(() => {
                intentarInicializar(intentos + 1, maxIntentos);
            }, 300);
            return;
        }

        // Verificar si los elementos DOM están disponibles
        if (inicializarElementosDOM()) {
            console.log("✅ Elementos DOM encontrados correctamente");
            recursosActivos.inicializado = true;
            // Desconectar el observer si existe
            if (recursosActivos.observer) {
                recursosActivos.observer.disconnect();
                recursosActivos.observer = null;
            }
            configurarEventListeners();
            obtenerClientesDesdeAPI();
        } else {
            // Configurar el observer si no está configurado
            if (!observerConfigured) {
                configurarObservador();
            }

            // Si no están disponibles, reintentamos después de un tiempo
            console.log(`⏳ Intento ${intentos + 1}/${maxIntentos}: Esperando elementos DOM... (Estado: ${document.readyState})`);

            // Incrementamos el tiempo de espera con un mínimo de 200ms y un máximo de 1000ms
            const delay = Math.min(200 + (intentos * 100), 1000);

            crearTimeout(() => {
                intentarInicializar(intentos + 1, maxIntentos);
            }, delay);
        }
    }

    // Iniciar el proceso de inicialización con un retraso inicial mayor (MODIFICADO para usar sistema de recursos)
    console.log("🚀 Iniciando proceso de carga de clientes_y_envios.js");
    crearTimeout(() => {
        console.log("⏱️ Comenzando inicialización después del retraso inicial");
        intentarInicializar();
    }, 500);
})();
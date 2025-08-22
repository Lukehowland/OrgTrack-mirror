(function () {
    const idAsignacion = localStorage.getItem('idAsignacionSeleccionada');

    if (!idAsignacion) {
        console.error('❌ No se encontró idAsignacionSeleccionada en localStorage');
        return;
    }

    localStorage.removeItem('idAsignacionSeleccionada');

    // Configurar el botón de volver atrás
    const btnVolver = document.getElementById("btn-volver");
    if (btnVolver) {
      btnVolver.addEventListener("click", function() {
        cargarVista("documentos_particiones");
      });
    }

    async function cargarDocumento() {
        try {
            const token = localStorage.getItem("token");
            if (!token) throw new Error('Token no disponible');

            const res = await fetch(buildUrl(`/envios/documento-particion/${idAsignacion}`), {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`);

            const data = await res.json();
            rellenarDatos(data);

        } catch (error) {
            console.error('❌ Error al cargar documento de partición:', error);
        }
    }

    function rellenarDatos(datos) {
        const tablas = document.querySelectorAll('table');

        // === Tabla cliente ===
        tablas[0].querySelectorAll('td')[0].textContent = datos.nombre_cliente || "Sin rellenar";
        tablas[0].querySelectorAll('td')[1].textContent = datos.fecha_creacion
            ? new Date(datos.fecha_creacion).toLocaleDateString()
            : "Sin rellenar";
        tablas[0].querySelectorAll('td')[2].textContent = datos.nombre_origen || "Sin rellenar";
        tablas[0].querySelectorAll('td')[3].textContent = datos.nombre_destino || "Sin rellenar";

        // === Tabla Detalles de Bloque de Envío ===
        const recogidaEntrega = datos.particion.recogidaEntrega || {};

        tablas[1].querySelectorAll('td')[0].textContent = recogidaEntrega.fecha_recogida
            ? new Date(recogidaEntrega.fecha_recogida).toLocaleDateString()
            : "Sin rellenar";
        tablas[1].querySelectorAll('td')[1].textContent = recogidaEntrega.hora_recogida
            ? new Date(recogidaEntrega.hora_recogida).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})
            : "Sin rellenar";
        tablas[1].querySelectorAll('td')[2].textContent = recogidaEntrega.hora_entrega
            ? new Date(recogidaEntrega.hora_entrega).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})
            : "Sin rellenar";

        // === Tabla Instrucciones ===
        tablas[2].querySelectorAll('td')[0].textContent = recogidaEntrega.instrucciones_recogida || "Sin rellenar";
        tablas[2].querySelectorAll('td')[1].textContent = recogidaEntrega.instrucciones_entrega || "Sin rellenar";

        // === Tabla Transportista ===
        const transportista = datos.particion.transportista || {};
        tablas[3].querySelectorAll('td')[0].textContent = `${transportista.nombre || "Sin rellenar"} ${transportista.apellido || ""}`;
        tablas[3].querySelectorAll('td')[1].textContent = transportista.telefono || "Sin rellenar";
        tablas[3].querySelectorAll('td')[2].textContent = transportista.ci || "Sin rellenar";

        // === Tabla Vehículo ===
        const vehiculo = datos.particion.vehiculo || {};
        tablas[4].querySelectorAll('td')[0].textContent = vehiculo.tipo || "Sin rellenar";
        tablas[4].querySelectorAll('td')[1].textContent = vehiculo.placa || "Sin rellenar";

        // === Tabla Transporte ===
        const transporte = datos.particion.tipo_transporte || {};
        tablas[5].querySelectorAll('td')[0].textContent = transporte.nombre || "Sin rellenar";
        tablas[5].querySelectorAll('td')[1].textContent = transporte.descripcion || "Sin rellenar";

        // === Tabla Detalles de Cargamento ===
        const tablaCargas = tablas[6];
        const cargas = datos.particion.cargas || [];

        const filas = tablaCargas.querySelectorAll('tr');
        filas.forEach((fila, index) => {
            if (index > 1) fila.remove();
        });

        cargas.forEach(carga => {
            const fila = document.createElement('tr');
            fila.innerHTML = `
          <td class="border border-black p-2">${carga.tipo || "Sin rellenar"}</td>
          <td class="border border-black p-2">${carga.variedad || "Sin rellenar"}</td>
          <td class="border border-black p-2">${carga.empaquetado || "Sin rellenar"}</td>
          <td class="border border-black p-2">${carga.cantidad ?? "0"}</td>
          <td class="border border-black p-2">${carga.peso ?? "0"} kg</td>
        `;
            tablaCargas.appendChild(fila);
        });

        // === Firma ===
        const firmaData = datos.particion.firma || null;
        if (firmaData) {
            const contenedorFirma = document.querySelector('.flex.flex-col.items-center');
            const imgFirma = document.createElement('img');
            imgFirma.src = firmaData;
            imgFirma.alt = "Firma del Cliente";
            imgFirma.classList.add('h-24', 'mt-4', 'mb-2');

            contenedorFirma.insertBefore(imgFirma, contenedorFirma.firstChild);
        }
    }
    cargarDocumento();



    setTimeout(() => {
        const { jsPDF } = window.jspdf;

        const btnPDF = document.getElementById('btnDescargarPDF');
        if (btnPDF) {
            btnPDF.addEventListener('click', async () => {
                const doc = new jsPDF({
                    orientation: 'portrait',
                    unit: 'pt',
                    format: 'a4'
                });


                const pageWidth = doc.internal.pageSize.getWidth();
                const marginH = 40;
                let posY = 80;

                // === Extraer datos de la página HTML actual ===
                const tablas = document.querySelectorAll('table');

                const datosCliente = {
                    nombre: tablas[0].querySelectorAll('td')[0]?.textContent || "Sin rellenar",
                    fecha: tablas[0].querySelectorAll('td')[1]?.textContent || "Sin rellenar",
                    origen: tablas[0].querySelectorAll('td')[2]?.textContent || "Sin rellenar",
                    destino: tablas[0].querySelectorAll('td')[3]?.textContent || "Sin rellenar"
                };

                const datosBloque = {
                    dia: tablas[1].querySelectorAll('td')[0]?.textContent || "Sin rellenar",
                    horaRecogida: tablas[1].querySelectorAll('td')[1]?.textContent || "Sin rellenar",
                    horaEntrega: tablas[1].querySelectorAll('td')[2]?.textContent || "Sin rellenar",
                    instruccionesRecogida: tablas[2].querySelectorAll('td')[0]?.textContent || "Sin rellenar",
                    instruccionesEntrega: tablas[2].querySelectorAll('td')[1]?.textContent || "Sin rellenar"
                };

                const datosTransportista = {
                    nombre: tablas[3].querySelectorAll('td')[0]?.textContent || "Sin rellenar",
                    telefono: tablas[3].querySelectorAll('td')[1]?.textContent || "Sin rellenar",
                    ci: tablas[3].querySelectorAll('td')[2]?.textContent || "Sin rellenar"
                };

                const datosVehiculo = {
                    tipo: tablas[4].querySelectorAll('td')[0]?.textContent || "Sin rellenar",
                    placa: tablas[4].querySelectorAll('td')[1]?.textContent || "Sin rellenar"
                };

                const datosTransporte = {
                    tipo: tablas[5].querySelectorAll('td')[0]?.textContent || "Sin rellenar",
                    descripcion: tablas[5].querySelectorAll('td')[1]?.textContent || "Sin rellenar"
                };

                const datosCargamento = [];
                tablas[6].querySelectorAll('tr').forEach((fila, index) => {
                    if (index > 1) {
                        const celdas = fila.querySelectorAll('td');
                        datosCargamento.push([
                            celdas[0]?.textContent || "Sin rellenar",
                            celdas[1]?.textContent || "Sin rellenar",
                            celdas[2]?.textContent || "Sin rellenar",
                            celdas[3]?.textContent || "0",
                            celdas[4]?.textContent || "0 kg"
                        ]);
                    }
                });

                const imgFirma = document.querySelector('.flex.flex-col.items-center img');
                const firmaDataUrl = imgFirma ? imgFirma.src : null;

                // === Estilos Base ===
                const baseStyles = {
                    styles: {
                        halign: 'center',
                        valign: 'middle',
                        fontStyle: 'normal',
                        textColor: [0, 0, 0],
                        lineColor: [0, 0, 0],
                        lineWidth: 0.2,
                        overflow: 'linebreak',
                        minCellHeight: 22
                    },
                    headStyles: {
                        fillColor: [255, 255, 255],
                        textColor: [0, 0, 0],
                        fontStyle: 'bold',
                        lineColor: [0, 0, 0],
                        lineWidth: 0.2,
                        minCellHeight: 22
                    },
                    theme: 'grid',
                    margin: { left: marginH, right: marginH },
                    tableWidth: pageWidth - marginH * 2
                };

                const options2col = {
                    ...baseStyles,
                    columnStyles: {
                        0: { cellWidth: (pageWidth - marginH * 2) / 2 },
                        1: { cellWidth: (pageWidth - marginH * 2) / 2 }
                    }
                };

                const options3col = {
                    ...baseStyles,
                    columnStyles: {
                        0: { cellWidth: (pageWidth - marginH * 2) / 3 },
                        1: { cellWidth: (pageWidth - marginH * 2) / 3 },
                        2: { cellWidth: (pageWidth - marginH * 2) / 3 }
                    }
                };

                const options5col = {
                    ...baseStyles,
                    columnStyles: {
                        0: { cellWidth: (pageWidth - marginH * 2) / 5 },
                        1: { cellWidth: (pageWidth - marginH * 2) / 5 },
                        2: { cellWidth: (pageWidth - marginH * 2) / 5 },
                        3: { cellWidth: (pageWidth - marginH * 2) / 5 },
                        4: { cellWidth: (pageWidth - marginH * 2) / 5 }
                    }
                };


                function agregarTabla({ head, body }, opcionesTabla, separado = false) {
                    doc.autoTable({
                        startY: separado ? posY + 20 : posY,
                        head,
                        body,
                        ...opcionesTabla
                    });
                    posY = doc.lastAutoTable.finalY;
                }

                // === Título ===
                doc.setFontSize(18);
                doc.setFont('helvetica', 'bold');
                doc.text('Ortrack', pageWidth / 2, 40, { align: 'center' });

                doc.setFontSize(11);
                doc.setFont('helvetica', 'italic');
                doc.text('"Documento de Envío"', pageWidth / 2, 60, { align: 'center' });

                // --- Tabla Cliente: Nombre de cliente y Fecha
                agregarTabla({
                    head: [['Nombre de cliente', 'Fecha']],
                    body: [
                        [datosCliente.nombre, datosCliente.fecha]
                    ]
                }, options2col);

                // --- Tabla Recogida/Entrega: Punto de recogida y Punto de Entrega
                agregarTabla({
                    head: [['Punto de recogida', 'Punto de Entrega']],
                    body: [
                        [datosCliente.origen, datosCliente.destino]
                    ]
                }, options2col);


                // --- Detalles de Bloque de Envío
                agregarTabla({ head: [['Detalles de Bloque de Envío']], body: [] }, baseStyles);
                agregarTabla({
                    head: [['Día', 'Hora de Recogida', 'Hora de Entrega']],
                    body: [[datosBloque.dia, datosBloque.horaRecogida, datosBloque.horaEntrega]]
                }, options3col);
                agregarTabla({
                    head: [['Instrucciones en punto de recogida', 'Instrucciones en punto de entrega']],
                    body: [[datosBloque.instruccionesRecogida, datosBloque.instruccionesEntrega]]
                }, options2col);

                // --- Transportista
                agregarTabla({ head: [['Transportista']], body: [] }, baseStyles);
                agregarTabla({
                    head: [['Nombre y Apellido', 'Teléfono', 'CI']],
                    body: [[datosTransportista.nombre, datosTransportista.telefono, datosTransportista.ci]]
                }, options3col);

                // --- Vehículo
                agregarTabla({ head: [['Vehículo']], body: [] }, baseStyles);
                agregarTabla({
                    head: [['Tipo', 'Placa']],
                    body: [[datosVehiculo.tipo, datosVehiculo.placa]]
                }, options2col);

                // --- Transporte
                agregarTabla({ head: [['Transporte']], body: [] }, baseStyles);
                agregarTabla({
                    head: [['Tipo', 'Descripción']],
                    body: [[datosTransporte.tipo, datosTransporte.descripcion]]
                }, options2col);

                // --- Detalles de Cargamento
                agregarTabla({ head: [['Detalles de Cargamento']], body: [] }, baseStyles);
                agregarTabla({
                    head: [['Tipo', 'Variedad', 'Empaquetado', 'Cantidad', 'Peso Kg']],
                    body: datosCargamento
                }, options5col);


                if (firmaDataUrl && firmaDataUrl.startsWith('data:image/png;base64,') && firmaDataUrl.length > 100) {
                    posY += 30;
                    try {
                        const firmaWidth = 150;
                        const firmaHeight = 60;
                        const firmaX = (pageWidth - firmaWidth) / 2;

                        doc.addImage(firmaDataUrl, 'PNG', firmaX, posY, firmaWidth, firmaHeight);

                        posY += firmaHeight + 10;

                        const lineaWidth = 250;
                        const lineaX1 = (pageWidth - lineaWidth) / 2;
                        const lineaX2 = lineaX1 + lineaWidth;

                        doc.setDrawColor(0, 0, 0);
                        doc.setLineWidth(2);
                        doc.line(lineaX1, posY, lineaX2, posY);

                        posY += 20; // Espacio después de la línea

                        // Texto "Firma del Cliente"
                        doc.setFontSize(12);
                        doc.setFont('helvetica', 'bold');
                        doc.text('Firma del Cliente', pageWidth / 2, posY, { align: 'center' });

                        posY += 30;

                    } catch (error) {
                        console.error('⚠️ Error al agregar la firma:', error);
                    }
                } else {
                    console.warn('⚠️ Firma no válida o demasiado corta. No se insertó imagen.');
                }
                doc.save('documento_cliente.pdf');
            });
        }
    }, 300);

    // ==== PDF y descarga de TODAS las particiones concatenadas ====
    setTimeout(() => {
        const { jsPDF } = window.jspdf;
        const btnTodos = document.getElementById('btnDescargarTodos');
        if (!btnTodos) return;

        btnTodos.addEventListener('click', async () => {
            const idEnvio = localStorage.getItem('idEnvioSeleccionado');
            const token   = localStorage.getItem('token');
            if (!idEnvio || !token) return alert('Selecciona un envío válido.');

            // 1) Traer todas las particiones de este envío
            const respLista = await fetch(
                buildUrl(`/envios/documento/${idEnvio}`),
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (!respLista.ok) {
                alert('No pudimos obtener las particiones.');
                return;
            }
            const { particiones = [] } = await respLista.json();
            if (!particiones.length) {
                alert('Este envío no tiene particiones.');
                return;
            }

            // 2) Crear un único PDF y recorrer particiones
            const doc = new jsPDF({ unit: 'pt', format: 'a4' });
            for (let i = 0; i < particiones.length; i++) {
                const idPart = particiones[i].id_asignacion;
                // 2.a) Traer datos de la partición
                const r = await fetch(
                    buildUrl(`/envios/documento-particion/${idPart}`),
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                if (!r.ok) continue; // si falla, saltar

                const data = await r.json();

                // 2.b) Pinta en el PDF exactamente COMO YA LO HACES
                //     simplemente repite aquí tu bloque de autoTable:
                //     título, cliente, recogida/entrega, instrucciones, transportista,
                //     vehículo, transporte, cargamento, firma…
                //
                //     Para no duplicar todo el código en este ejemplo,
                //     solo muestro un par de llamadas de ejemplo:

                let y = 80;
                const W = doc.internal.pageSize.getWidth();
                const M = 40;
                const base = {
                    styles: { halign:'center', lineColor:[0,0,0], lineWidth:.2, minCellHeight:22 },
                    headStyles: { fillColor:[255,255,255], textColor:[0,0,0], fontStyle:'bold' },
                    theme:'grid', margin:{ left:M, right:M }, tableWidth:W - 2*M
                };
                const col2 = { ...base, columnStyles:{ 0:{cellWidth:(W-2*M)/2}, 1:{cellWidth:(W-2*M)/2} } };
                const add = (head, body, opts) => {
                    doc.autoTable({ startY:y, head, body, ...opts });
                    y = doc.lastAutoTable.finalY;
                };

                // encabezado de sección
                doc.setFont('helvetica','bold').setFontSize(16);
                doc.text(`Partición #${idPart}`, W/2, 30, { align:'center' });
                doc.setFont('helvetica','italic').setFontSize(10);
                doc.text('"Documento de Envío"', W/2, 45, { align:'center' });

                // datos de cliente
                add(
                    [['Nombre de cliente','Fecha']],
                    [[ data.nombre_cliente, data.fecha_creacion
                        ? new Date(data.fecha_creacion).toLocaleDateString()
                        : '—'
                    ]],
                    col2
                );
                // punto de recogida / entrega
                add(
                    [['Punto de recogida','Punto de Entrega']],
                    [[ data.nombre_origen || '—', data.nombre_destino || '—' ]],
                    col2
                );

                // … aquí pega íntegro tu resto de bloques add(…) tal cual los tienes …

                // 2.c) Si no es la última, nueva página
                if (i < particiones.length - 1) doc.addPage();
            }

            // 3) Guardar PDF completo
            doc.save(`envio_${idEnvio}_completo.pdf`);
        });
    }, 300);

})();

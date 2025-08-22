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
        cargarVista("documentos_particion");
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
        // Formatear correctamente las horas sin crear un objeto Date
        tablas[1].querySelectorAll('td')[1].textContent = recogidaEntrega.hora_recogida
            ? recogidaEntrega.hora_recogida.slice(11, 16) // Solo toma "HH:mm"
            : "Sin rellenar";

        tablas[1].querySelectorAll('td')[2].textContent = recogidaEntrega.hora_entrega
            ? recogidaEntrega.hora_entrega.slice(11, 16) // Solo toma "HH:mm"
            : "Sin rellenar";

        // === Tabla Instrucciones ===
        tablas[2].querySelectorAll('td')[0].textContent = recogidaEntrega.instrucciones_recogida || "Sin instrucciones";
        tablas[2].querySelectorAll('td')[1].textContent = recogidaEntrega.instrucciones_entrega || "Sin instrucciones";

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

        // === Firma del Cliente ===
        const firmaData = datos.particion.firma || null;
        if (firmaData) {
            const contenedorFirma = document.querySelector('.firma-cliente');
            if (contenedorFirma) {
                const imgFirma = document.createElement('img');
                imgFirma.src = firmaData;
                imgFirma.alt = "Firma del Cliente";
                imgFirma.classList.add('h-24', 'mt-4', 'mb-2');
                contenedorFirma.insertBefore(imgFirma, contenedorFirma.firstChild);
            }
        }



        // === Firma del Transportista ===
        const firmaTransportista = datos.particion.firma_transportista || null;
        if (firmaTransportista) {
            const contenedorFirmaTransportista = document.querySelector('.firma-transportista');
            if (contenedorFirmaTransportista) {
                const imgFirmaTransportista = document.createElement('img');
                imgFirmaTransportista.src = firmaTransportista;
                imgFirmaTransportista.alt = "Firma del Transportista";
                imgFirmaTransportista.classList.add('h-24', 'mt-4', 'mb-2');
                contenedorFirmaTransportista.insertBefore(imgFirmaTransportista, contenedorFirmaTransportista.firstChild);
            }
        }

        // === Checklist Condiciones de Transporte ===
        const checklistCondiciones = datos.particion.checklistCondiciones || {};
        const tablaChecklist = document.getElementById('tabla-checklist');

        if (tablaChecklist) {
            const filas = tablaChecklist.querySelectorAll('tr');

            // Asocia cada valor directamente en orden:
            const condiciones = [
                checklistCondiciones.vehiculo_limpio,
                checklistCondiciones.carga_segura,
                checklistCondiciones.temperatura_controlada,
                checklistCondiciones.documentos_presentes,
                checklistCondiciones.gps_operativo,
                checklistCondiciones.ruta_conocida,
                checklistCondiciones.comunicacion_funcional,
                checklistCondiciones.estado_general_aceptable
            ];

            for (let i = 2; i < filas.length - 1; i++) {
                const celdas = filas[i].querySelectorAll('td');
                const valor = condiciones[i - 2];

                if (condiciones[i - 2] === true) {
                    celdas[1].textContent = ' ✔ ';
                } else if (condiciones[i - 2] === false) {
                    celdas[2].textContent = ' ✖ ';
                }
            }

            const filaObs = filas[filas.length - 1];
            if (filaObs) {
                const celdaObs = filaObs.querySelector('td');
                if (celdaObs) {
                    celdaObs.innerHTML = `<span class="font-semibold">Observación:</span> ${checklistCondiciones.observaciones || 'Sin observaciones'}`;
                }
            }
        }

        // === Checklist de Incidentes de Transporte ===
        const checklistIncidentes = datos.particion.checklistIncidentes || {};
        const tablaIncidentes = document.getElementById('tabla-incidentes-transporte');

        if (tablaIncidentes) {
            const filasIncidentes = tablaIncidentes.querySelectorAll('tr');

            // Asocia cada valor directamente en orden:
            const incidentes = [
                checklistIncidentes.retraso,
                checklistIncidentes.problema_mecanico,
                checklistIncidentes.accidente,
                checklistIncidentes.perdida_carga,
                checklistIncidentes.condiciones_climaticas_adversas,
                checklistIncidentes.ruta_alternativa_usada,
                checklistIncidentes.contacto_cliente_dificultoso,
                checklistIncidentes.parada_imprevista,
                checklistIncidentes.problemas_documentacion,
                checklistIncidentes.otros_incidentes
            ];

            for (let i = 2; i < filasIncidentes.length - 1; i++) {
                const celdas = filasIncidentes[i].querySelectorAll('td');
                const valor = incidentes[i - 2];

                if (valor === true) {
                    celdas[1].textContent = '✔';
                } else if (valor === false) {
                    celdas[2].textContent = '✖';
                }
            }

            const filaObsIncidentes = filasIncidentes[filasIncidentes.length - 1];
            if (filaObsIncidentes) {
                const celdaObsIncidentes = filaObsIncidentes.querySelector('td');
                if (celdaObsIncidentes) {
                    celdaObsIncidentes.innerHTML = `<span class="font-semibold">Observación:</span> ${checklistIncidentes.descripcion_incidente || 'Sin observaciones'}`;
                }
            }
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

                const firmaClienteImg = document.querySelector('.firma-cliente img');
                const firmaCliente = firmaClienteImg ? firmaClienteImg.src : null;

                const firmaTransportistaImg = document.querySelector('.firma-transportista img');
                const firmaTransportista = firmaTransportistaImg ? firmaTransportistaImg.src : null;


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

                const optionsChecklist = {
                    ...baseStyles,
                    columnStyles: {
                        0: { halign: 'left', cellWidth: (pageWidth - marginH * 2) * 0.7 },
                        1: { halign: 'center', cellWidth: (pageWidth - marginH * 2) * 0.15 },
                        2: { halign: 'center', cellWidth: (pageWidth - marginH * 2) * 0.15 }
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

                posY = doc.lastAutoTable.finalY;
                posY += 20;


                if ((firmaCliente && firmaCliente.startsWith('data:image/png')) || (firmaTransportista && firmaTransportista.startsWith('data:image/png'))) {
                    const firmaWidth = 120;
                    const firmaHeight = 90;
                    const espacioEntreFirmas = 150;
                    const firmaTotalWidth = firmaWidth * 2 + espacioEntreFirmas;
                    const firmaStartX = (pageWidth - firmaTotalWidth) / 2;

                    try {

                        posY += 10;
                        // Firma del transportista (izquierda)
                        if (firmaTransportista && firmaTransportista.startsWith('data:image/png')) {
                            doc.addImage(firmaTransportista, 'PNG', firmaStartX, posY, firmaWidth, firmaHeight);
                        }

                        // Firma del cliente (derecha)
                        if (firmaCliente && firmaCliente.startsWith('data:image/png')) {
                            doc.addImage(firmaCliente, 'PNG', firmaStartX + firmaWidth + espacioEntreFirmas, posY, firmaWidth, firmaHeight);
                        }

                        posY += firmaHeight + 10;

                        // Líneas debajo de cada firma
                        const lineaExtra = 40; // alarga la línea 40 puntos hacia cada lado

                        // Líneas debajo de cada firma (más largas)
                        doc.setLineWidth(1.5);
                        doc.setDrawColor(0, 0, 0);
                        doc.line(firmaStartX - lineaExtra / 2, posY, firmaStartX + firmaWidth + lineaExtra / 2, posY); // Transportista
                        doc.line(
                            firmaStartX + firmaWidth + espacioEntreFirmas - lineaExtra / 2,
                            posY,
                            firmaStartX + firmaWidth * 2 + espacioEntreFirmas + lineaExtra / 2,
                            posY
                        ); // Cliente

                        posY += 18;

                        // Textos debajo
                        doc.setFontSize(12);
                        doc.setFont('helvetica', 'bold');
                        doc.text('Firma del Transportista', firmaStartX + firmaWidth / 2, posY, { align: 'center' });
                        doc.text('Firma del Cliente', firmaStartX + firmaWidth * 1.5 + espacioEntreFirmas, posY, { align: 'center' });

                        posY += 30;

                    } catch (err) {
                        console.error('❌ Error al insertar firmas:', err);
                    }
                } else {
                    console.warn('⚠️ Firma no válida o demasiado corta. No se insertó imagen.');
                }

                // === Nueva Página Checklist
                doc.addPage();

                // === Título ===
                doc.setFontSize(18);
                doc.setFont('helvetica', 'bold');
                doc.text('Ortrack', pageWidth / 2, 40, { align: 'center' });

                doc.setFontSize(11);
                doc.setFont('helvetica', 'italic');
                doc.text('"Registro de Condiciones y Incidentes de Transporte"', pageWidth / 2, 60, { align: 'center' });

                posY = 80;

                // === Registro de Condiciones de Transporte ===
                agregarTabla({
                    head: [['Registro de condiciones de transporte']],
                    body: []
                }, baseStyles, true);

                // Sacar dinámicamente desde el checklist visual
                const tablaChecklist = document.getElementById('tabla-checklist');
                const filasChecklist = tablaChecklist.querySelectorAll('tr');

                const checklistBody = [];

                // Recorremos cada fila del checklist
                filasChecklist.forEach((fila, index) => {
                    if (index > 1) {
                        const celdas = fila.querySelectorAll('td');

                        if (celdas.length === 3) {
                            const pregunta = celdas[0]?.innerText.trim() || '';
                            const siTexto = celdas[1]?.innerText.trim();
                            const noTexto = celdas[2]?.innerText.trim();

                            const siMarcado = siTexto !== '';
                            const noMarcado = noTexto !== '';

                            checklistBody.push([
                                pregunta,
                                siMarcado ? 'Si' : '',
                                noMarcado ? 'No' : ''
                            ]);
                        }

                        // Detectar la fila de observación (colspan 3)
                        if (celdas.length === 1 && celdas[0].getAttribute("colspan") === "3") {
                            const observacionTexto = celdas[0].innerText.trim() || 'Ninguna observación';
                            checklistBody.push([{ content: `${observacionTexto}`, colSpan: 3, styles: { halign: 'left' } }]);
                        }
                    }
                });

                // Añadir la tabla completa al PDF
                agregarTabla({
                    head: [['Condiciones de Transporte', 'Sí', 'No']],
                    body: checklistBody
                }, optionsChecklist);



                // === Registro de Incidentes de Transporte ===
                agregarTabla({
                    head: [['Registro de incidentes de transporte']],
                    body: []
                }, baseStyles, true);

                // Sacar dinámicamente desde el checklist visual de incidentes
                const tablaIncidentes = document.getElementById('tabla-incidentes-transporte');
                const filasIncidentes = tablaIncidentes.querySelectorAll('tr');

                const incidentesBody = [];

                // Recorremos cada fila del checklist de incidentes
                filasIncidentes.forEach((fila, index) => {
                    if (index > 1) {
                        const celdas = fila.querySelectorAll('td');

                        if (celdas.length === 3) {
                            const pregunta = celdas[0]?.innerText.trim() || '';
                            const siTexto = celdas[1]?.innerText.trim();
                            const noTexto = celdas[2]?.innerText.trim();

                            const siMarcado = siTexto !== '';
                            const noMarcado = noTexto !== '';

                            incidentesBody.push([
                                pregunta,
                                siMarcado ? 'Si' : '',
                                noMarcado ? 'No' : ''
                            ]);
                        }

                        // Detectar la fila de observación (colspan 3)
                        if (celdas.length === 1 && celdas[0].getAttribute("colspan") === "3") {
                            const observacionTexto = celdas[0].innerText.trim() || 'Ninguna observación';
                            incidentesBody.push([{ content: `${observacionTexto}`, colSpan: 3, styles: { halign: 'left' } }]);
                        }
                    }
                });

                // Añadir la tabla completa al PDF
                agregarTabla({
                    head: [['Incidentes de Transporte', 'Sí', 'No']],
                    body: incidentesBody
                }, optionsChecklist);



                doc.save('documento_cliente.pdf');
            });
        }
    }, 300);

})();

(function () {
    const idEnvio = localStorage.getItem('idEnvioSeleccionado');

    if (!idEnvio) {
        console.error('❌ No se encontró idEnvioSeleccionado en localStorage');
        return;
    }

    localStorage.removeItem('idEnvioSeleccionado');

    // Configurar el botón de volver atrás
    const btnVolver = document.getElementById("btn-volver");
    if (btnVolver) {
      btnVolver.addEventListener("click", function() {
        // Asegurarse de que el ID del cliente persistente siga disponible
        cargarVista("documentos_envio");
      });
    }

    async function cargarDocumentoCompleto() {
        try {
            const token = localStorage.getItem("token");
            if (!token) throw new Error('Token no disponible');

            const res = await fetch(buildUrl(`/envios/documento/${idEnvio}`), {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`);

            const data = await res.json();
            rellenarDatos(data);

        } catch (error) {
            console.error('❌ Error al cargar documento completo:', error);
        }
    }

    function rellenarDatos(datos) {
        const contenedorPrincipal = document.querySelector('.contenedor-principal');
        const templateParticion = document.getElementById('template-particion').content;

        datos.particiones.forEach((particion) => {
            // Clonar la estructura del template
            const particionClonada = templateParticion.cloneNode(true);

            // === Datos del cliente ===
            particionClonada.querySelector('.cliente-nombre').textContent = datos.nombre_cliente || "Sin rellenar";
            particionClonada.querySelector('.cliente-fecha').textContent = datos.fecha_creacion
                ? new Date(datos.fecha_creacion).toLocaleDateString()
                : "Sin rellenar";
            particionClonada.querySelector('.cliente-origen').textContent = datos.nombre_origen || "Sin rellenar";
            particionClonada.querySelector('.cliente-destino').textContent = datos.nombre_destino || "Sin rellenar";

            // === Detalles de Bloque de Envío ===
            const recogidaEntrega = particion.recogidaEntrega || {};
            particionClonada.querySelector('.detalle-dia').textContent = recogidaEntrega.fecha_recogida
                ? new Date(recogidaEntrega.fecha_recogida).toLocaleDateString("es-ES", {
                    day: "2-digit", month: "2-digit", year: "numeric"
                })
                : "Sin rellenar";
            particionClonada.querySelector('.detalle-hora-recogida').textContent = recogidaEntrega.hora_recogida
                ? recogidaEntrega.hora_recogida.slice(11, 16)
                : "Sin rellenar";
            particionClonada.querySelector('.detalle-hora-entrega').textContent = recogidaEntrega.hora_entrega
                ? recogidaEntrega.hora_entrega.slice(11, 16)
                : "Sin rellenar";

            // Instrucciones (completas)
            particionClonada.querySelector('.instrucciones-recogida').textContent = recogidaEntrega.instrucciones_recogida || "Sin instrucciones";
            particionClonada.querySelector('.instrucciones-entrega').textContent = recogidaEntrega.instrucciones_entrega || "Sin instrucciones";

            // === Transportista ===
            const transportista = particion.transportista || {};
            particionClonada.querySelector('.transportista-nombre').textContent = `${transportista.nombre || "Sin rellenar"} ${transportista.apellido || ""}`;
            particionClonada.querySelector('.transportista-telefono').textContent = transportista.telefono || "Sin rellenar";
            particionClonada.querySelector('.transportista-ci').textContent = transportista.ci || "Sin rellenar";

            // === Vehículo ===
            const vehiculo = particion.vehiculo || {};
            particionClonada.querySelector('.vehiculo-tipo').textContent = vehiculo.tipo || "Sin rellenar";
            particionClonada.querySelector('.vehiculo-placa').textContent = vehiculo.placa || "Sin rellenar";

            // === Transporte ===
            const transporte = particion.tipo_transporte || {};
            particionClonada.querySelector('.transporte-tipo').textContent = transporte.nombre || "Sin rellenar";
            particionClonada.querySelector('.transporte-descripcion').textContent = transporte.descripcion || "Sin rellenar";

            // === Detalles de Cargamento ===
            const tablaCargamento = particionClonada.querySelector('.tabla-cargamento tbody');
            particion.cargas.forEach(carga => {
                const fila = document.createElement('tr');
                fila.innerHTML = `
                <td class="border border-black p-2">${carga.tipo || "Sin rellenar"}</td>
                <td class="border border-black p-2">${carga.variedad || "Sin rellenar"}</td>
                <td class="border border-black p-2">${carga.empaquetado || "Sin rellenar"}</td>
                <td class="border border-black p-2">${carga.cantidad || "0"}</td>
                <td class="border border-black p-2">${carga.peso || "0"} kg</td>
            `;
                tablaCargamento.appendChild(fila);
            });

            // === Firmas ===
            const firmaCliente = particion.firma || null;
            const firmaTransportista = particion.firmaTransportista || null;

            if (firmaCliente) {
                const firmaClienteImg = particionClonada.querySelector('.firma-cliente img');
                if (firmaClienteImg) {
                    firmaClienteImg.src = firmaCliente;
                }
            }

            if (firmaTransportista) {
                const firmaTransportistaImg = particionClonada.querySelector('.firma-transportista img');
                if (firmaTransportistaImg) {
                    firmaTransportistaImg.src = firmaTransportista;
                }
            }



            // === Checklist de Condiciones ===
            const checklistCondiciones = particion.checklistCondiciones || {};
            const filasChecklist = particionClonada.querySelectorAll('.fila-condicion');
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
            filasChecklist.forEach((fila, i) => {
                const celdas = fila.querySelectorAll('td');
                const valor = condiciones[i];
                if (valor === true) celdas[1].textContent = '✔';
                else if (valor === false) celdas[2].textContent = '✖';
            });

            const observacionCondiciones = checklistCondiciones.observaciones || 'Sin observaciones';
            particionClonada.querySelector('.observacion-checklist').textContent = observacionCondiciones;

            // === Checklist de Incidentes ===
            const checklistIncidentes = particion.checklistIncidentes || {};
            const filasIncidentes = particionClonada.querySelectorAll('.fila-incidente');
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
            filasIncidentes.forEach((fila, i) => {
                const celdas = fila.querySelectorAll('td');
                const valor = incidentes[i];
                if (valor === true) celdas[1].textContent = '✔';
                else if (valor === false) celdas[2].textContent = '✖';
            });

            const observacionIncidentes = checklistIncidentes.descripcion_incidente || 'Sin observaciones';
            particionClonada.querySelector('.observacion-incidente').textContent = observacionIncidentes;

            // Añadir la partición clonada al contenedor principal
            contenedorPrincipal.appendChild(particionClonada);
        });
    }
    cargarDocumentoCompleto();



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

                // === Procesar cada partición ===
                const particiones = document.querySelectorAll('.contenedor-particion');
                particiones.forEach((particion, index) => {
                    if (index > 0) doc.addPage();

                    // === Título del Documento ===
                    doc.setFontSize(18);
                    doc.setFont('helvetica', 'bold');
                    doc.text('Ortrack', pageWidth / 2, 40, { align: 'center' });

                    doc.setFontSize(11);
                    doc.setFont('helvetica', 'italic');
                    doc.text('"Documento de Envío"', pageWidth / 2, 60, { align: 'center' });

                    // === Encabezado de Partición (Solo Número) ===
                    doc.setFontSize(18);
                    doc.setFont('helvetica', 'bold');
                    doc.text(`# ${index + 1}`, pageWidth - 60, 40, { align: 'right' });

                    posY = 80;

                    // === Datos del Cliente ===
                    const datosCliente = {
                        nombre: particion.querySelector('.cliente-nombre')?.textContent || "Sin rellenar",
                        fecha: particion.querySelector('.cliente-fecha')?.textContent || "Sin rellenar",
                        origen: particion.querySelector('.cliente-origen')?.textContent || "Sin rellenar",
                        destino: particion.querySelector('.cliente-destino')?.textContent || "Sin rellenar"
                    };

                    // === Detalles de Bloque de Envío ===
                    const detallesBloque = {
                        dia: particion.querySelector('.detalle-dia')?.textContent || "Sin rellenar",
                        horaRecogida: particion.querySelector('.detalle-hora-recogida')?.textContent || "Sin rellenar",
                        horaEntrega: particion.querySelector('.detalle-hora-entrega')?.textContent || "Sin rellenar",
                        instruccionesRecogida: particion.querySelector('.instrucciones-recogida')?.textContent || "Sin instrucciones",
                        instruccionesEntrega: particion.querySelector('.instrucciones-entrega')?.textContent || "Sin instrucciones"
                    };

                    // === Transportista (Título y Detalles) ===
                    const transportista = {
                        nombre: particion.querySelector('.transportista-nombre')?.textContent || "Sin rellenar",
                        telefono: particion.querySelector('.transportista-telefono')?.textContent || "Sin rellenar",
                        ci: particion.querySelector('.transportista-ci')?.textContent || "Sin rellenar"
                    };

                    // === Vehículo (Título y Detalles) ===
                    const vehiculo = {
                        tipo: particion.querySelector('.vehiculo-tipo')?.textContent || "Sin rellenar",
                        placa: particion.querySelector('.vehiculo-placa')?.textContent || "Sin rellenar"
                    };

                    // === Transporte (Título y Detalles) ===
                    const transporte = {
                        tipo: particion.querySelector('.transporte-tipo')?.textContent || "Sin rellenar",
                        descripcion: particion.querySelector('.transporte-descripcion')?.textContent || "Sin rellenar"
                    };

                    // === Detalles de Cargamento ===
                    const filasCargamento = particion.querySelectorAll('.tabla-cargamento tbody tr');
                    const datosCargamento = [];

                    filasCargamento.forEach(fila => {
                        const celdas = fila.querySelectorAll('td');
                        if (celdas.length === 5) {
                            datosCargamento.push([
                                celdas[0]?.textContent || "Sin rellenar",
                                celdas[1]?.textContent || "Sin rellenar",
                                celdas[2]?.textContent || "Sin rellenar",
                                celdas[3]?.textContent || "0",
                                celdas[4]?.textContent || "0 kg"
                            ]);
                        }
                    });

                    agregarTabla({
                        head: [['Nombre de cliente', 'Fecha']],
                        body: [[datosCliente.nombre, datosCliente.fecha]]
                    }, options2col);

                    agregarTabla({
                        head: [['Punto de recogida', 'Punto de Entrega']],
                        body: [[datosCliente.origen, datosCliente.destino]]
                    }, options2col);

                    // === Título de Detalles de Bloque de Envío ===
                    agregarTabla({
                        head: [['Detalles de Bloque de Envío']],
                        body: []
                    }, baseStyles, false);

                    // === Detalles de Cargamento ===
                    agregarTabla({
                        head: [['Día', 'Hora de Recogida', 'Hora de Entrega']],
                        body: [[detallesBloque.dia, detallesBloque.horaRecogida, detallesBloque.horaEntrega]]
                    }, options3col);

                    // === Detalles de Cargamento ===
                    agregarTabla({
                        head: [['Instrucciones en punto de recogida', 'Instrucciones en punto de entrega']],
                        body: [[detallesBloque.instruccionesRecogida, detallesBloque.instruccionesEntrega]]
                    }, options2col);

                    // === Transportista (Título) ===
                    agregarTabla({
                        head: [['Transportista']],
                        body: []
                    }, baseStyles, false);

                    // === Transportista (Detales) ===
                    agregarTabla({
                        head: [['Nombre y Apellido', 'Teléfono', 'CI']],
                        body: [[
                            transportista.nombre,
                            transportista.telefono,
                            transportista.ci
                        ]]
                    }, options3col);

                    // === Vehículo (Título) ===
                    agregarTabla({
                        head: [['Vehículo']],
                        body: []
                    }, baseStyles, false);

                    // === Vehículo (Detalles) ===
                    agregarTabla({
                        head: [['Tipo', 'Placa']],
                        body: [[
                            vehiculo.tipo,
                            vehiculo.placa
                        ]]
                    }, options2col);

                    // === Transporte (Título y Detalles) ===
                    agregarTabla({
                        head: [['Transporte']],
                        body: []
                    }, baseStyles, false);

                    agregarTabla({
                        head: [['Tipo', 'Descripción']],
                        body: [[
                            transporte.tipo,
                            transporte.descripcion
                        ]]
                    }, options2col);

                    // === Detalles de Carga ===
                    agregarTabla({
                        head: [['Detalles de Cargamento']],
                        body: []
                    }, baseStyles, false);

                    if (datosCargamento.length > 0) {
                        agregarTabla({
                            head: [['Tipo', 'Variedad', 'Empaquetado', 'Cantidad', 'Peso Kg']],
                            body: datosCargamento
                        }, options5col);
                    }

                    // === Firma del Cliente ===
                    const firmaClienteImg = particion.querySelector('.firma-cliente img');
                    const firmaTransportistaImg = particion.querySelector('.firma-transportista img');

                    const firmaCliente = firmaClienteImg ? firmaClienteImg.src : null;
                    const firmaTransportista = firmaTransportistaImg ? firmaTransportistaImg.src : null;

                    if (
                        (firmaCliente && firmaCliente.startsWith('data:image/png')) ||
                        (firmaTransportista && firmaTransportista.startsWith('data:image/png'))
                    ) {
                        posY += 20;

                        const firmaWidth = 150;
                        const firmaHeight = 60;
                        const espacioEntreFirmas = 40;
                        const firmaTotalWidth = firmaWidth * 2 + espacioEntreFirmas;
                        const firmaStartX = (pageWidth - firmaTotalWidth) / 2;

                        try {
                            if (firmaTransportista) {
                                doc.addImage(firmaTransportista, 'PNG', firmaStartX, posY, firmaWidth, firmaHeight);
                            }
                            if (firmaCliente) {
                                doc.addImage(firmaCliente, 'PNG', firmaStartX + firmaWidth + espacioEntreFirmas, posY, firmaWidth, firmaHeight);
                            }

                            posY += firmaHeight + 10;

                            // Líneas
                            doc.setLineWidth(1.5);
                            doc.setDrawColor(0, 0, 0);
                            doc.line(firmaStartX, posY, firmaStartX + firmaWidth, posY); // Transportista
                            doc.line(firmaStartX + firmaWidth + espacioEntreFirmas, posY, firmaStartX + firmaWidth * 2 + espacioEntreFirmas, posY); // Cliente

                            posY += 18;

                            // Texto debajo
                            doc.setFontSize(12);
                            doc.setFont('helvetica', 'bold');
                            doc.text('Firma del Transportista', firmaStartX + firmaWidth / 2, posY, { align: 'center' });
                            doc.text('Firma del Cliente', firmaStartX + firmaWidth * 1.5 + espacioEntreFirmas, posY, { align: 'center' });

                            posY += 30;
                        } catch (error) {
                            console.error('⚠️ Error al agregar firmas:', error);
                        }
                    }


                    // === Nueva Página para Checklists ===
                    doc.addPage();

                    // === Título del Documento ===
                    doc.setFontSize(18);
                    doc.setFont('helvetica', 'bold');
                    doc.text('Ortrack', pageWidth / 2, 40, { align: 'center' });

                    doc.setFontSize(11);
                    doc.setFont('helvetica', 'italic');
                    doc.text('"Registro de Condiciones y Incidentes de Transporte"', pageWidth / 2, 60, { align: 'center' });

                    // === Encabezado de Partición (Solo Número) ===
                    doc.setFontSize(18);
                    doc.setFont('helvetica', 'bold');
                    doc.text(`# ${index + 1}`, pageWidth - 60, 40, { align: 'right' });

                    posY = 80;

                    // === Registro de Condiciones de Transporte ===
                    const tablaChecklist = document.getElementById('tabla-checklist');
                    if (tablaChecklist) {
                        const filasChecklist = tablaChecklist.querySelectorAll('tbody tr');
                        const checklistBody = [];

                        // título principal dentro de la tabla
                        checklistBody.push([
                            { content: 'Registro de condiciones de transporte', colSpan: 3, styles: { fontStyle: 'bold', halign: 'center' } },
                        ]);

                        // título interno para "Condiciones de Transporte"
                        checklistBody.push([
                            { content: 'Condiciones de Transporte', styles: { fontStyle: 'bold', halign: 'center' } },
                            { content: 'Sí', styles: { fontStyle: 'bold' } },
                            { content: 'No', styles: { fontStyle: 'bold' } }
                        ]);

                        filasChecklist.forEach((fila) => {
                            const celdas = fila.querySelectorAll('td');
                            if (celdas.length === 3) {
                                const pregunta = celdas[0]?.textContent.trim() || '';
                                const siMarcado = celdas[1]?.textContent.trim() !== '';
                                const noMarcado = celdas[2]?.textContent.trim() !== '';

                                checklistBody.push([
                                    pregunta,
                                    siMarcado ? 'Si' : '',
                                    noMarcado ? 'No' : ''
                                ]);
                            }
                        });

                        const observacionChecklist = tablaChecklist.querySelector('.observacion-checklist')?.textContent.trim() || 'Ninguna observación';
                        checklistBody.push([{ content: `Observación: ${observacionChecklist}`, colSpan: 3 }]);

                        agregarTabla({
                            body: checklistBody
                        }, optionsChecklist);
                    }

                    // === Espacio entre tablas ===
                    posY += 20;

                    // === Registro de Incidentes de Transporte ===
                    const tablaIncidentes = document.getElementById('tabla-incidentes-transporte');
                    if (tablaIncidentes) {
                        const filasIncidentes = tablaIncidentes.querySelectorAll('tbody tr');
                        const incidentesBody = [];

                        // título principal dentro de la tabla
                        incidentesBody.push([
                            { content: 'Registro de incidentes de transporte', colSpan: 3, styles: { fontStyle: 'bold', halign: 'center' } },
                        ]);

                        // título interno para "Incidentes de Transporte"
                        incidentesBody.push([
                            { content: 'Incidentes de Transporte', styles: { fontStyle: 'bold', halign: 'center' } },
                            { content: 'Sí', styles: { fontStyle: 'bold' } },
                            { content: 'No', styles: { fontStyle: 'bold' } }
                        ]);

                        filasIncidentes.forEach((fila) => {
                            const celdas = fila.querySelectorAll('td');
                            if (celdas.length === 3) {
                                const pregunta = celdas[0]?.textContent.trim() || '';
                                const siMarcado = celdas[1]?.textContent.trim() !== '';
                                const noMarcado = celdas[2]?.textContent.trim() !== '';

                                incidentesBody.push([
                                    pregunta,
                                    siMarcado ? 'Si' : '',
                                    noMarcado ? 'No' : ''
                                ]);
                            }
                        });

                        const observacionIncidentes = tablaIncidentes.querySelector('.observacion-incidente')?.textContent.trim() || 'Ninguna observación';
                        incidentesBody.push([{ content: `Observación: ${observacionIncidentes}`, colSpan: 3 }]);

                        agregarTabla({
                            body: incidentesBody
                        }, optionsChecklist);
                    }

                });
                doc.save('documento_cliente.pdf');
            });
        }
    }, 300);

})();

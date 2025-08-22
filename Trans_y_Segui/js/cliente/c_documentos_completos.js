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
        cargarVista("documentos");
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

            // === Firma ===
            const firmaData = particion.firma || null;
            if (firmaData) {
                const contenedorFirma = particionClonada.querySelector('.seccion-firma');

                // Crear el elemento de imagen para la firma
                const imgFirma = document.createElement('img');
                imgFirma.src = firmaData;
                imgFirma.alt = "Firma del Cliente";
                imgFirma.classList.add('h-24', 'mb-4');  // Ajustar el margen inferior

                // Insertar la imagen ANTES de la línea de firma
                contenedorFirma.insertBefore(imgFirma, contenedorFirma.firstChild);
            }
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
                    const imgFirma = particion.querySelector('.seccion-firma img');
                    const firmaDataUrl = imgFirma ? imgFirma.src : null;

                    if (firmaDataUrl && firmaDataUrl.startsWith('data:image/png;base64,') && firmaDataUrl.length > 100) {
                        posY += 20;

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

                            posY += 20;

                            // Texto "Firma del Cliente"
                            doc.setFontSize(12);
                            doc.setFont('helvetica', 'bold');
                            doc.text('Firma del Cliente', pageWidth / 2, posY, { align: 'center' });

                            posY += 30;

                        } catch (error) {
                            console.error('⚠️ Error al agregar la firma:', error);
                        }
                    }
                });
                doc.save('documento_cliente.pdf');
            });
        }
    }, 300);

})();

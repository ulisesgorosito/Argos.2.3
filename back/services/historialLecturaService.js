import {
    deleteHistorialById,
    getHistorialesLectura,
    getHistorialLecturaById,
    getEstadisticasLectura,
    insertHistorial,
    updateHistorial
} from "../models/historialesLecturasModel.js";
import { deleteSeleccion, insertSeleccion } from "../models/seleccionesModel.js";

export async function obtenerEstadisticasLectura(idUsuario) {
    const rows = await getEstadisticasLectura(idUsuario);

    const estadisticas = {
        esteAnio: {
            anios: [],
            decadas: [],
            siglos: [],
            autores: [],
            librosReleidos: []
        },
        historico: {
            anios: [],
            decadas: [],
            siglos: [],
            autores: [],
            librosReleidos: []
        }
    };

    for (const row of rows) {
        const destino = row.alcance === "esteAnio"
            ? estadisticas.esteAnio
            : estadisticas.historico;

        switch (row.tipo) {
            case "anio":
                destino.anios.push({
                    anio: row.periodo,
                    cantidad: row.cantidad
                });
                break;

            case "decada":
                destino.decadas.push({
                    decada: row.periodo,
                    cantidad: row.cantidad
                });
                break;

            case "siglo":
                destino.siglos.push({
                    siglo: row.periodo,
                    cantidad: row.cantidad
                });
                break;

            case "autor":
                destino.autores.push({
                    autor: row.autor,
                    cantidad: row.cantidad
                });
                break;

            case "releido":
                destino.librosReleidos.push({
                    idRegistro: row.idRegistro,
                    titulo: row.titulo,
                    cantidadRelecturas: row.cantidadRelecturas
                });
                break;
        }
    }

    return estadisticas;
}

export async function nuevoHistorial(obj, idUsuario) {
    try {
        const { selecciones, ...historial } = obj;
        historial.id = crypto.randomUUID();
        historial.fechaFin = historial.fechaFin || null;
        const rows = await insertHistorial(historial, idUsuario);

        for (const seleccion of selecciones) {
            seleccion.idHistorialLectura = historial.id;
            await insertSeleccion(seleccion);
        }

        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function actualizarHistorial(obj, idHistorial, idUsuario, actualizarSeccion) {
    try {
        const { selecciones, id, ...historial } = obj;
        historial.fechaFin = historial.fechaFin || null;
        const rows = await updateHistorial(historial, idHistorial, idUsuario);

        if (actualizarSeccion) {
            await deleteSeleccion(idHistorial);

            for (const seleccion of selecciones || []) {
                seleccion.id = crypto.randomUUID();
                seleccion.idHistorialLectura = idHistorial;
                await insertSeleccion(seleccion);
            }
        }


        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function obtenerHistoriales(idUsuario, filtros, pagina, limite) {
    try {
        const { rows, total } = await getHistorialesLectura(idUsuario, filtros, pagina, limite);
        const historiales = [];

        for (const row of rows) {
            let historial = historiales.find(x => x.id === row.id);

            if (!historial) {
                historial = {
                    id: row.id,
                    fechaInicio: row.fechaInicio,
                    fechaFin: row.fechaFin,
                    idRegistro: row.idRegistro,
                    paginaActual: row.paginaActual,
                    leido: row.leido,
                    abandonado: row.abandonado,
                    porcentajeAvance: 0,
                    registro: {
                        titulo: row.titulo,
                        subtitulo: row.subtitulo,
                        anioPublicacionOriginal: row.fechaPublicacionOriginal
                            ? new Date(row.fechaPublicacionOriginal).getFullYear()
                            : null,
                        autorias: []
                    },
                    selecciones: [],
                    paginasTotales: row.paginas
                };

                historiales.push(historial);
            }

            if (row.nombre || row.apellido) {
                if (!historial.registro.autorias.some(
                    autoria => autoria.nombre === row.nombre && autoria.apellido === row.apellido
                )) {
                    historial.registro.autorias.push({
                        nombre: row.nombre,
                        apellido: row.apellido
                    });
                }
            }

            if (row.idSeleccion !== null && !historial.selecciones.some(
                seleccion => seleccion.id === row.idSeleccion
            )) {
                historial.selecciones.push({
                    id: row.idSeleccion,
                    primeraPagina: row.primeraPagina,
                    ultimaPagina: row.ultimaPagina
                });
            }
        }

        for (const historial of historiales) {
            let paginasLeidas = 0;

            if (historial.selecciones.length === 0) {
                paginasLeidas = Math.min(
                    historial.paginaActual || 0,
                    historial.paginasTotales
                );
            } else {
                historial.paginasTotales = 0;

                for (const seleccion of historial.selecciones) {
                    const paginasSeleccion = seleccion.ultimaPagina - seleccion.primeraPagina + 1;

                    const paginasLeidasSeleccion = Math.max(
                        0,
                        Math.min(
                            (historial.paginaActual || 0) - seleccion.primeraPagina + 1,
                            paginasSeleccion
                        )
                    );

                    historial.paginasTotales += paginasSeleccion;
                    paginasLeidas += paginasLeidasSeleccion;
                }
            }

            historial.porcentajeAvance = historial.paginasTotales > 0
                ? Math.round(paginasLeidas / historial.paginasTotales * 100)
                : 0;

            if (historial.porcentajeAvance === 100 && !historial.leido) {
                await updateHistorial({ leido: true }, historial.id, idUsuario);
                historial.leido = true;
            }

            delete historial.selecciones;
            delete historial.paginasTotales;
        }

        return {
            historiales,
            total,
            pagina,
            limite
        };
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function obtenerHistorial(idHistorial, idUsuario) {
    try {
        const rows = await getHistorialLecturaById(idHistorial, idUsuario);

        if (rows.length === 0) {
            return null;
        }

        return {
            id: rows[0].id,
            fechaInicio: rows[0].fechaInicio,
            fechaFin: rows[0].fechaFin,
            idRegistro: rows[0].idRegistro,
            paginaActual: rows[0].paginaActual,
            idUsuario: rows[0].idUsuario,
            leido: rows[0].leido,
            abandonado: rows[0].abandonado,
            selecciones: rows
                .filter(row => row.idSeleccion !== null)
                .map(row => ({
                    id: row.idSeleccion,
                    titulo: row.titulo,
                    primeraPagina: row.primeraPagina,
                    ultimaPagina: row.ultimaPagina
                }))
        };
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function borrarHistorial(idHistorial, idUsuario) {
    try {
        const rows = await deleteHistorialById(idHistorial, idUsuario);
        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}
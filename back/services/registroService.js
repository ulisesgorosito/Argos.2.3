import {
    deleteRegistroAutorias, deleteRegistroListas, deleteRegistroTemas, getRegistroById,
    getRegistros, insertRegistro, insertRegistroAutoria, insertRegistroLista,
    insertRegistroTema, updateRegistro, getRegistrosSimple, countRegistros,
    getRegistroInfoById
} from "../models/registrosModel.js";
import { randomUUID } from "crypto";

export async function nuevoRegistro(obj, idUsuario) {
    try {
        const idRegistro = randomUUID();
        obj.id = idRegistro;

        // 1. Insertar en registros
        const { idsAutoria, idsTema, idsListaLectura, ...registroData } = obj;

        for (const campo in registroData) {
            if (registroData[campo] === '') {
                registroData[campo] = null;
            }
        }

        const rows = await insertRegistro(registroData, idUsuario);

        // 2. Insertar autorías
        for (const idAutoria of idsAutoria || []) {
            await insertRegistroAutoria(idRegistro, idAutoria);
        }

        // 3. Insertar temas
        for (const idTema of idsTema || []) {
            await insertRegistroTema(idRegistro, idTema);
        }

        // 4. Insertar listas de lectura
        for (const idLista of idsListaLectura || []) {
            await insertRegistroLista(idRegistro, idLista);
        }

        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function actualizarRegistro(obj, idRegistro, idUsuario) {
    try {
        const { idsAutoria, idsTema, idsListaLectura, ...registroData } = obj;

        const rows = await updateRegistro(registroData, idRegistro, idUsuario);

        await deleteRegistroAutorias(idRegistro);
        await deleteRegistroTemas(idRegistro);
        await deleteRegistroListas(idRegistro);

        for (const idAutoria of obj.idsAutoria || []) {
            await insertRegistroAutoria(idRegistro, idAutoria);
        }

        for (const idTema of obj.idsTema || []) {
            await insertRegistroTema(idRegistro, idTema);
        }

        for (const idLista of obj.idsListaLectura || []) {
            await insertRegistroLista(idRegistro, idLista);
        }

        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function obtenerRegistros(
    idUsuario,
    searchTerm = "",
    pagina = 1,
    idsTemas = [],
    idsTiposRegistros = [],
    idsListas = []
) {
    const limite = 20;

    const rows = await getRegistros(
        idUsuario,
        searchTerm,
        pagina,
        limite,
        idsTemas,
        idsTiposRegistros,
        idsListas
    );

    const total = await countRegistros(
        idUsuario,
        searchTerm,
        idsTemas,
        idsTiposRegistros,
        idsListas
    );

    const registros = Object.values(
        rows.reduce((registrosAgrupados, registro) => {
            if (!registrosAgrupados[registro.id]) {
                registrosAgrupados[registro.id] = {
                    id: registro.id,
                    idTipoRegistro: registro.idTipoRegistro,
                    titulo: registro.titulo,
                    subtitulo: registro.subtitulo,
                    paginas: registro.paginas,
                    anioPublicacion: registro.anioPublicacion,
                    fechaEdicion: registro.fechaEdicion,
                    editorialRevista: registro.editorialRevista,
                    tipoRegistro: registro.tipoRegistro,
                    autorias: [],
                    temas: []
                };
            }

            if (
                registro.idAutoria &&
                !registrosAgrupados[registro.id].autorias.some(
                    autoria => autoria.id === registro.idAutoria
                )
            ) {
                registrosAgrupados[registro.id].autorias.push({
                    id: registro.idAutoria,
                    apellido: registro.autoria
                });
            }

            if (
                registro.idTema &&
                !registrosAgrupados[registro.id].temas.some(
                    tema => tema.id === registro.idTema
                )
            ) {
                registrosAgrupados[registro.id].temas.push({
                    id: registro.idTema,
                    nombre: registro.tema
                });
            }

            return registrosAgrupados;
        }, {})
    );

    return {
        totalPaginas: Math.ceil(total / limite),
        registros
    };
}

export async function obtenerRegistrosDropdown(idUsuario) {
    const rows = await getRegistrosSimple(idUsuario);

    const registros = Object.values(
        rows.reduce((registrosAgrupados, registro) => {
            if (!registrosAgrupados[registro.id]) {
                registrosAgrupados[registro.id] = {
                    id: registro.id,
                    titulo: registro.titulo,
                    subtitulo: registro.subtitulo,
                    autorias: [],
                };
            }

            if (
                registro.idAutoria &&
                !registrosAgrupados[registro.id].autorias.includes(registro.autoria)
            ) {
                registrosAgrupados[registro.id].autorias.push(registro.autoria);
            }

            return registrosAgrupados;
        }, {})
    ).map(registro => ({
        ...registro,
        autorias: registro.autorias.join(", ")
    }));

    return registros;
}


export async function obtenerRegistro(idRegistro, idUsuario) {
    const rows = await getRegistroById(idRegistro, idUsuario);

    if (rows.length === 0) {
        return null;
    }

    const registro = {
        id: rows[0].id,
        idTipoRegistro: rows[0].idTipoRegistro,
        idOrigen: rows[0].idOrigen,
        titulo: rows[0].titulo,
        subtitulo: rows[0].subtitulo,
        anioPublicacion: rows[0].anioPublicacion,
        fechaEdicion: rows[0].fechaEdicion,
        editorialRevista: rows[0].editorialRevista,
        paginas: rows[0].paginas,
        lugar: rows[0].lugar,
        volumen: rows[0].volumen,
        numero: rows[0].numero,
        edicion: rows[0].edicion,
        idioma: rows[0].idioma,
        url: rows[0].url,
        codigo: rows[0].codigo,
        observacion: rows[0].observacion,
        idUsuario: rows[0].idUsuario,
        autorias: [],
        temas: [],
        listas: []
    };

    for (const row of rows) {
        if (
            row.idAutoria &&
            !registro.autorias.some(autoria => autoria.id === row.idAutoria)
        ) {
            registro.autorias.push({
                id: row.idAutoria
            });
        }

        if (
            row.idTema &&
            !registro.temas.some(tema => tema.id === row.idTema)
        ) {
            registro.temas.push({
                id: row.idTema
            });
        }

        if (
            row.idLista &&
            !registro.listas.some(lista => lista.id === row.idLista)
        ) {
            registro.listas.push({
                id: row.idLista
            });
        }
    }

    return registro;
}

export async function obtenerRegistroInfo(idRegistro, idUsuario) {
    const rows = await getRegistroInfoById(idRegistro, idUsuario);

    if (rows.length === 0) {
        return null;
    }

    const registro = {
        id: rows[0].id,
        idTipoRegistro: rows[0].idTipoRegistro,
        titulo: rows[0].titulo,
        subtitulo: rows[0].subtitulo,
        paginas: rows[0].paginas,
        anioPublicacion: rows[0].anioPublicacion,
        fechaEdicion: rows[0].fechaEdicion,
        editorialRevista: rows[0].editorialRevista,
        autorias: [],
        temas: [],
        listas: [],
        historialLectura: []
    };

    for (const row of rows) {
        if (
            row.idAutoria &&
            !registro.autorias.some(autoria => autoria.id === row.idAutoria)
        ) {
            registro.autorias.push({
                id: row.idAutoria,
                nombre: row.nombreAutoria,
                apellido: row.apellidoAutoria
            });
        }

        if (
            row.idTema &&
            !registro.temas.some(tema => tema.id === row.idTema)
        ) {
            registro.temas.push({
                id: row.idTema,
                nombre: row.nombreTema
            });
        }

        if (
            row.idLista &&
            !registro.listas.some(lista => lista.id === row.idLista)
        ) {
            registro.listas.push({
                id: row.idLista,
                nombre: row.nombreLista
            });
        }

        if (
            row.idHistorial &&
            !registro.historialLectura.some(historial => historial.id === row.idHistorial)
        ) {
            registro.historialLectura.push({
                id: row.idHistorial,
                fechaInicio: row.fechaInicio,
                fechaFin: row.fechaFin,
                paginaActual: row.paginaActual,
                leido: row.leido,
                abandonado: row.abandonado,
                selecciones: []
            });
        }

        if (row.idSeleccion && row.idHistorial) {
            const historial = registro.historialLectura.find(
                historial => historial.id === row.idHistorial
            );

            if (
                historial &&
                !historial.selecciones.some(seleccion => seleccion.id === row.idSeleccion)
            ) {
                historial.selecciones.push({
                    id: row.idSeleccion,
                    titulo: row.tituloSeleccion,
                    primeraPagina: row.primeraPagina,
                    ultimaPagina: row.ultimaPagina
                });
            }
        }
    }

    // Autorías: por apellido y, como desempate, por nombre
    registro.autorias.sort((a, b) => {
        const apellido = (a.apellido || "").localeCompare(b.apellido || "", "es", { sensitivity: "base" });
        if (apellido !== 0) return apellido;
        return (a.nombre || "").localeCompare(b.nombre || "", "es", { sensitivity: "base" });
    });

    // Temas: alfabéticamente
    registro.temas.sort((a, b) =>
        (a.nombre || "").localeCompare(b.nombre || "", "es", { sensitivity: "base" })
    );

    // Listas: alfabéticamente
    registro.listas.sort((a, b) =>
        (a.nombre || "").localeCompare(b.nombre || "", "es", { sensitivity: "base" })
    );

    // Historial: más nuevo primero por fechaInicio
    registro.historialLectura.sort((a, b) => {
        const fa = a.fechaInicio ? new Date(a.fechaInicio).getTime() : 0;
        const fb = b.fechaInicio ? new Date(b.fechaInicio).getTime() : 0;
        return fb - fa;
    });

    // Selecciones de cada historial: por página inicial
    registro.historialLectura.forEach(historial => {
        historial.selecciones.sort(
            (a, b) => (a.primeraPagina ?? 0) - (b.primeraPagina ?? 0)
        );
    });

    return registro;
}
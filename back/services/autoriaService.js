import { getAutorias,countAutorias, getAutoriasDropdown, getAutoriaInfoById }
 from "../models/autoriasModel.js";

export async function obtenerAutorias(idUsuario, searchTerm = "", pagina = 1) {
    const limite = 20;
    const autorias = await getAutorias(idUsuario, searchTerm, pagina, limite);
    const total = await countAutorias(idUsuario, searchTerm);
    return { autorias, totalPaginas: Math.ceil(total / limite) };
}

export async function obtenerAutoriasDropdown(idUsuario) {
    const autorias = await getAutoriasDropdown(idUsuario);
    return autorias;
}

export async function obtenerAutoriaInfo(idAutoria, idUsuario) {
    const rows = await getAutoriaInfoById(idAutoria, idUsuario);

    if (rows.length === 0) {
        return null;
    }

    const autoria = {
        id: rows[0].id,
        nombre: rows[0].nombre,
        apellido: rows[0].apellido,
        fecha_nacimiento: rows[0].fecha_nacimiento,
        fecha_muerte: rows[0].fecha_muerte,
        registros: []
    };

    for (const row of rows) {
        if (
            row.idRegistro &&
            !autoria.registros.some(registro => registro.id === row.idRegistro)
        ) {
            autoria.registros.push({
                id: row.idRegistro,
                titulo: row.tituloRegistro,
                subtitulo: row.subtituloRegistro,
                anioPublicacion: row.anioPublicacion,
                fechaEdicion: row.fechaEdicion,
                editorialRevista: row.editorialRevista,
                idTipoRegistro: row.idTipoRegistro
            });
        }
    }

    return autoria;
}
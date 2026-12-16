import pool from './bd.js';

export async function getAutorias(idUsuario, searchTerm, pagina, limite) {
    try {
        const offset = (pagina - 1) * limite;

        const palabras = (searchTerm || "")
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        let wherePalabras = "";
        const params = [idUsuario];

        if (palabras.length > 0) {
            wherePalabras = " AND " + palabras
                .map(() => "(apellido LIKE ? OR nombre LIKE ?)")
                .join(" AND ");

            palabras.forEach((palabra) => {
                params.push(`%${palabra}%`, `%${palabra}%`);
            });
        }

        const query = `
            SELECT *
            FROM autorias
            WHERE idUsuario = ?
            ${wherePalabras}
            ORDER BY apellido
            LIMIT ? OFFSET ?
        `;

        params.push(limite, offset);

        const [rows] = await pool.query(query, params);

        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}
export async function countAutorias(idUsuario, searchTerm) {
    try {
        const query = `
            SELECT COUNT(*) AS total
            FROM autorias
            WHERE idUsuario = ?
            AND (
                apellido LIKE ?
                OR nombre LIKE ?
            )
        `;

        const [rows] = await pool.query(query, [
            idUsuario,
            `%${searchTerm}%`,
            `%${searchTerm}%`
        ]);

        return rows[0].total;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function getAutoriasDropdown(idUsuario) {
    try {
        const query = `SELECT id, nombre, apellido FROM autorias WHERE idUsuario = ?
        order by apellido, nombre`;
        const [rows] = await pool.query(query, [idUsuario]);
        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}


export async function getAutoriaById(idAutoria, idUsuario) {
    try {
        const query = "SELECT * FROM autorias WHERE id = ? AND idUsuario = ?";
        const [rows] = await pool.query(query, [idAutoria, idUsuario]);
        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}
export async function insertAutoria(obj, idUsuario) {
    try {
        obj.idUsuario = idUsuario;
        var query = "insert into autorias set ?"
        var [rows] = await pool.query(query, [obj])
        return rows;
    }
    catch (error) {
        console.log(error);
        throw error;
    }
}

export async function updateAutoria(obj, idAutoria, idUsuario) {
    try {
        var query = "UPDATE autorias SET ? WHERE id = ? AND idUsuario = ?";
        var [rows] = await pool.query(query, [obj, idAutoria, idUsuario]);
        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function deleteAutoriaById(idAutoria) {
    var query = "delete from autorias where id = ? "
    try {
        var [rows] = await pool.query(query, [idAutoria])
        return rows;
    }
    catch (error) {
        console.log(error);
        throw error;
    }
}

export async function getAutoriaInfoById(idAutoria, idUsuario) {
    try {
        const query = `
            SELECT
                a.id,
                a.nombre,
                a.apellido,
                a.fecha_nacimiento,
                a.fecha_muerte,

                r.id AS idRegistro,
                r.titulo AS tituloRegistro,
                r.subtitulo AS subtituloRegistro,
                r.anioPublicacion,
                r.fechaEdicion,
                r.editorialRevista,
                r.idTipoRegistro

            FROM autorias a

            LEFT JOIN registros_autorias ra
                ON ra.idAutoria = a.id

            LEFT JOIN registros r
                ON r.id = ra.idRegistro
                AND (r.idUsuario IS NULL OR r.idUsuario = ?)

            WHERE a.id = ?
            AND (a.idUsuario IS NULL OR a.idUsuario = ?)

            ORDER BY
                r.anioPublicacion IS NULL,
                r.anioPublicacion,
                r.titulo
        `;

        const [rows] = await pool.query(query, [
            idUsuario,
            idAutoria,
            idUsuario
        ]);

        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}
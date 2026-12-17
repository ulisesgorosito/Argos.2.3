import pool from './bd.js';


export async function getListas(idUsuario, searchTerm) {
    try {
        const palabras = (searchTerm || "")
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        let wherePalabras = "";
        const params = [idUsuario];

        if (palabras.length > 0) {
            wherePalabras = " AND " + palabras
                .map(() => "(l.descripcion LIKE ? OR l.nombre LIKE ?)")
                .join(" AND ");

            palabras.forEach((palabra) => {
                params.push(`%${palabra}%`, `%${palabra}%`);
            });
        }

        const query = `
            SELECT
                l.id,
                l.nombre,
                l.descripcion,
                l.favorita,
                COUNT(rl.id) AS cantidadRegistros
            FROM listas l
            LEFT JOIN registros_listas rl ON rl.idLista = l.id
            WHERE l.idUsuario = ? ${wherePalabras}
            GROUP BY l.id
            ORDER BY l.favorita DESC, l.nombre
        `;

        const [rows] = await pool.query(query, params);
        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function getRegistrosDeListasDashboard(idUsuario) {
    try {
        const query = `
            SELECT
                l.id AS idLista,
                l.nombre AS nombreLista,
                rl.id AS idRegistroLista,
                rl.orderInt,
                r.id AS idRegistro,
                r.titulo,
                autoria.autorias
            FROM listas l
            LEFT JOIN registros_listas rl
                ON rl.idLista = l.id
            LEFT JOIN registros r
                ON r.id = rl.idRegistro
            LEFT JOIN historiales_lectura hl
                ON r.id = hl.idRegistro    
            LEFT JOIN (
                SELECT
                    ra.idRegistro,
                    GROUP_CONCAT(
                        DISTINCT a.apellido
                        ORDER BY a.apellido
                        SEPARATOR ', '
                    ) AS autorias
                FROM registros_autorias ra
                INNER JOIN autorias a
                    ON a.id = ra.idAutoria
                GROUP BY ra.idRegistro
            ) autoria
                ON autoria.idRegistro = r.id
            WHERE l.idUsuario = ?
            ORDER BY l.favorita desc, rl.orderInt
        `;

        const [rows] = await pool.query(query, [idUsuario]);
        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function getRegistrosDeLista(idLista, idUsuario, searchTerm = "", idsTemas = []) {
    try {
        let condiciones = `
            WHERE rl.idLista = ?
            AND l.idUsuario = ?
        `;

        const parametros = [idLista, idUsuario];

        if (searchTerm.trim()) {
            condiciones += `
                AND (
                    r.titulo LIKE ?
                    OR EXISTS (
                        SELECT 1
                        FROM registros_autorias ra2
                        INNER JOIN autorias a2 ON a2.id = ra2.idAutoria
                        WHERE ra2.idRegistro = r.id
                        AND a2.apellido LIKE ?
                    )
                )
            `;

            parametros.push(`%${searchTerm.trim()}%`, `%${searchTerm.trim()}%`);
        }

        if (idsTemas.length > 0) {
            condiciones += `
                AND EXISTS (
                    SELECT 1
                    FROM registros_temas rt
                    WHERE rt.idRegistro = r.id
                    AND rt.idTema IN (${idsTemas.map(() => "?").join(",")})
                )
            `;

            parametros.push(...idsTemas);
        }

        const query = `
            SELECT
                rl.id AS idRegistroLista,
                r.id AS idRegistro,
                r.titulo,
                rl.orderInt,
                a.id AS idAutoria,
                a.apellido
            FROM registros_listas rl
            INNER JOIN registros r ON r.id = rl.idRegistro
            INNER JOIN listas l ON rl.idLista = l.id
            LEFT JOIN registros_autorias ra ON ra.idRegistro = r.id
            LEFT JOIN autorias a ON a.id = ra.idAutoria
            ${condiciones}
            ORDER BY rl.orderInt
        `;

        const [rows] = await pool.query(query, parametros);

        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function deleteLista(idLista, idUsuario) {
    try {
        const query = `
            DELETE FROM listas
            WHERE id = ?
            AND idUsuario = ?
        `;

        const [rows] = await pool.query(query, [idLista, idUsuario]);
        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function insertLista(obj, idUsuario) {
    try {
        obj.idUsuario = idUsuario;
        var query = "insert into listas set ?"
        var [rows] = await pool.query(query, [obj])
        return rows;
    }
    catch (error) {
        console.log(error);
        throw error;
    }
}

export async function updateLista(obj, idLista, idUsuario) {
    try {
        var query = "UPDATE listas SET ? WHERE id = ? AND idUsuario = ?";
        var [rows] = await pool.query(query, [obj, idLista, idUsuario]);
        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function sincronizarRegistrosLista(idLista, registros, idUsuario) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [lista] = await connection.query(
            `
                SELECT id
                FROM listas
                WHERE id = ?
                AND idUsuario = ?
            `,
            [idLista, idUsuario]
        );

        if (lista.length === 0) {
            throw new Error("Lista no encontrada");
        }

        const idsRegistrosLista = registros
            .filter(registro => registro.idRegistroLista)
            .map(registro => registro.idRegistroLista);

        if (idsRegistrosLista.length > 0) {
            await connection.query(
                `
                    DELETE FROM registros_listas
                    WHERE idLista = ?
                    AND id NOT IN (?)
                `,
                [idLista, idsRegistrosLista]
            );
        } else {
            await connection.query(
                `
                    DELETE FROM registros_listas
                    WHERE idLista = ?
                `,
                [idLista]
            );
        }

        for (let i = 0; i < registros.length; i++) {
            const registro = registros[i];

            if (registro.idRegistroLista) {
                await connection.query(
                    `
                        UPDATE registros_listas
                        SET orderInt = ?
                        WHERE id = ?
                        AND idLista = ?
                    `,
                    [
                        i,
                        registro.idRegistroLista,
                        idLista
                    ]
                );
            } else {
                await connection.query(
                    `
                        INSERT INTO registros_listas
                        (idRegistro, idLista, orderInt, fechaAgregado)
                        VALUES (?, ?, ?, NOW())
                    `,
                    [
                        registro.id,
                        idLista,
                        i
                    ]
                );
            }
        }

        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function getListasDropdown(idUsuario) {
    try {
        const query = `SELECT id, nombre FROM listas WHERE idUsuario = ?
        order by nombre`;
        const [rows] = await pool.query(query, [idUsuario]);
        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}
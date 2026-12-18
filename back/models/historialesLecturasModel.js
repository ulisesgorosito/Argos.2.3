import pool from './bd.js';



export async function getEstadisticasLectura(idUsuario) {
    try {
        const query = `
            WITH lecturas AS (
                SELECT
                    hl.id,
                    hl.idRegistro,
                    hl.fechaInicio,
                    r.anioPublicacion,
                    r.titulo
                FROM cuervo_biblioteca.historiales_lectura hl
                INNER JOIN cuervo_biblioteca.registros r
                    ON r.id = hl.idRegistro
                WHERE hl.idUsuario = ?
                    AND hl.leido = 1
                    AND r.anioPublicacion IS NOT NULL
            ),
            lecturas_este_anio AS (
                SELECT *
                FROM lecturas
                WHERE fechaInicio >= MAKEDATE(YEAR(CURRENT_DATE), 1)
                    AND fechaInicio < MAKEDATE(YEAR(CURRENT_DATE) + 1, 1)
            ),
            periodos AS (
                SELECT *
                FROM (
                    SELECT
                        'anio' AS tipo,
                        anioPublicacion AS periodo,
                        COUNT(DISTINCT idRegistro) AS cantidad
                    FROM lecturas
                    GROUP BY anioPublicacion
                    ORDER BY cantidad DESC
                    LIMIT 10
                ) anios

                UNION ALL

                SELECT *
                FROM (
                    SELECT
                        'decada' AS tipo,
                        FLOOR(anioPublicacion / 10) * 10 AS periodo,
                        COUNT(DISTINCT idRegistro) AS cantidad
                    FROM lecturas
                    GROUP BY FLOOR(anioPublicacion / 10) * 10
                    ORDER BY cantidad DESC
                    LIMIT 10
                ) decadas

                UNION ALL

                SELECT *
                FROM (
                    SELECT
                        'siglo' AS tipo,
                        CASE
                            WHEN anioPublicacion < 0 THEN -CEIL(ABS(anioPublicacion) / 100)
                            ELSE CEIL(anioPublicacion / 100)
                        END AS periodo,
                        COUNT(DISTINCT idRegistro) AS cantidad
                    FROM lecturas
                    GROUP BY CASE
                        WHEN anioPublicacion < 0 THEN -CEIL(ABS(anioPublicacion) / 100)
                        ELSE CEIL(anioPublicacion / 100)
                    END
                    ORDER BY cantidad DESC
                    LIMIT 10
                ) siglos
            ),
            periodos_este_anio AS (
                SELECT *
                FROM (
                    SELECT
                        'anio' AS tipo,
                        anioPublicacion AS periodo,
                        COUNT(DISTINCT idRegistro) AS cantidad
                    FROM lecturas_este_anio
                    GROUP BY anioPublicacion
                    ORDER BY cantidad DESC
                    LIMIT 10
                ) anios

                UNION ALL

                SELECT *
                FROM (
                    SELECT
                        'decada' AS tipo,
                        FLOOR(anioPublicacion / 10) * 10 AS periodo,
                        COUNT(DISTINCT idRegistro) AS cantidad
                    FROM lecturas_este_anio
                    GROUP BY FLOOR(anioPublicacion / 10) * 10
                    ORDER BY cantidad DESC
                    LIMIT 10
                ) decadas

                UNION ALL

                SELECT *
                FROM (
                    SELECT
                        'siglo' AS tipo,
                        CASE
                            WHEN anioPublicacion < 0 THEN -CEIL(ABS(anioPublicacion) / 100)
                            ELSE CEIL(anioPublicacion / 100)
                        END AS periodo,
                        COUNT(DISTINCT idRegistro) AS cantidad
                    FROM lecturas_este_anio
                    GROUP BY CASE
                        WHEN anioPublicacion < 0 THEN -CEIL(ABS(anioPublicacion) / 100)
                        ELSE CEIL(anioPublicacion / 100)
                    END
                    ORDER BY cantidad DESC
                    LIMIT 10
                ) siglos
            ),
            autores_historico AS (
                SELECT
                    a.id,
                    CONCAT(a.nombre, ' ', a.apellido) AS autor,
                    COUNT(DISTINCT l.idRegistro) AS cantidad
                FROM lecturas l
                INNER JOIN cuervo_biblioteca.registros_autorias ra
                    ON ra.idRegistro = l.idRegistro
                INNER JOIN cuervo_biblioteca.autorias a
                    ON a.id = ra.idAutoria
                GROUP BY a.id, a.nombre, a.apellido
                ORDER BY cantidad DESC
                LIMIT 10
            ),
            autores_este_anio AS (
                SELECT
                    a.id,
                    CONCAT(a.nombre, ' ', a.apellido) AS autor,
                    COUNT(DISTINCT l.idRegistro) AS cantidad
                FROM lecturas_este_anio l
                INNER JOIN cuervo_biblioteca.registros_autorias ra
                    ON ra.idRegistro = l.idRegistro
                INNER JOIN cuervo_biblioteca.autorias a
                    ON a.id = ra.idAutoria
                GROUP BY a.id, a.nombre, a.apellido
                ORDER BY cantidad DESC
                LIMIT 10
            ),
            releidos_historico AS (
                SELECT
                    l.idRegistro,
                    l.titulo,
                    COUNT(*) AS cantidad
                FROM lecturas l
                GROUP BY l.idRegistro, l.titulo
                HAVING COUNT(*) > 1
                ORDER BY cantidad DESC
                LIMIT 10
            ),
            releidos_este_anio AS (
                SELECT
                    l.idRegistro,
                    l.titulo,
                    COUNT(*) AS cantidad
                FROM lecturas_este_anio l
                GROUP BY l.idRegistro, l.titulo
                HAVING COUNT(*) > 1
                ORDER BY cantidad DESC
                LIMIT 10
            )
            SELECT
                'historico' AS alcance,
                p.tipo,
                p.periodo,
                p.cantidad,
                NULL AS idRegistro,
                NULL AS titulo,
                NULL AS autor,
                NULL AS cantidadRelecturas
            FROM periodos p

            UNION ALL

            SELECT
                'esteAnio',
                p.tipo,
                p.periodo,
                p.cantidad,
                NULL,
                NULL,
                NULL,
                NULL
            FROM periodos_este_anio p

            UNION ALL

            SELECT
                'historico',
                'autor',
                NULL,
                a.cantidad,
                NULL,
                NULL,
                a.autor,
                NULL
            FROM autores_historico a

            UNION ALL

            SELECT
                'esteAnio',
                'autor',
                NULL,
                a.cantidad,
                NULL,
                NULL,
                a.autor,
                NULL
            FROM autores_este_anio a

            UNION ALL

            SELECT
                'historico',
                'releido',
                NULL,
                NULL,
                r.idRegistro,
                r.titulo,
                NULL,
                r.cantidad
            FROM releidos_historico r

            UNION ALL

            SELECT
                'esteAnio',
                'releido',
                NULL,
                NULL,
                r.idRegistro,
                r.titulo,
                NULL,
                r.cantidad
            FROM releidos_este_anio r
        `;

        const [rows] = await pool.query(query, [idUsuario]);

        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}



export async function getHistorialesLectura(
    idUsuario,
    filtros,
    pagina = 1,
    limite = 10
) {
    try {
        const condiciones = ["hl.idUsuario = ?"];
        const parametros = [idUsuario];

        if (filtros.fechaDesde) {
            condiciones.push("hl.fechaInicio >= ?");
            parametros.push(filtros.fechaDesde);
        }

        if (filtros.fechaHasta) {
            condiciones.push("hl.fechaInicio <= ?");
            parametros.push(filtros.fechaHasta);
        }

        if (filtros.searchTerm) {
            condiciones.push(`(
                r.titulo LIKE ?
                OR EXISTS (
                    SELECT 1
                    FROM cuervo_biblioteca.registros_autorias ra2
                    INNER JOIN cuervo_biblioteca.autorias a2
                        ON a2.id = ra2.idAutoria
                    WHERE ra2.idRegistro = r.id
                    AND CONCAT(a2.nombre, ' ', a2.apellido) LIKE ?
                )
            )`);

            parametros.push(
                `%${filtros.searchTerm}%`,
                `%${filtros.searchTerm}%`
            );
        }

        if (filtros.leidos !== null) {
            condiciones.push("hl.leido = ?");
            parametros.push(filtros.leidos);
        }

        if (filtros.abandonados !== null) {
            condiciones.push("hl.abandonado = ?");
            parametros.push(filtros.abandonados);
        }

        const where = condiciones.join(" AND ");

        const offset = (pagina - 1) * limite;

        const query = `
            SELECT
                hl.id,
                hl.fechaInicio,
                hl.fechaFin,
                hl.idRegistro,
                hl.paginaActual,
                hl.leido,
                hl.abandonado,
                r.titulo,
                r.subtitulo,
                r.paginas,
                r.anioPublicacion,
                a.nombre,
                a.apellido,
                sl.id AS idSeleccion,
                sl.titulo AS tituloSeleccion,
                sl.primeraPagina,
                sl.ultimaPagina
            FROM (
                SELECT hl.*
                FROM cuervo_biblioteca.historiales_lectura hl
                INNER JOIN cuervo_biblioteca.registros r
                    ON r.id = hl.idRegistro
                WHERE ${where}
                ORDER BY hl.fechaInicio DESC
                LIMIT ? OFFSET ?
            ) hl
            INNER JOIN cuervo_biblioteca.registros r
                ON r.id = hl.idRegistro
            LEFT JOIN cuervo_biblioteca.registros_autorias ra
                ON ra.idRegistro = r.id
            LEFT JOIN cuervo_biblioteca.autorias a
                ON a.id = ra.idAutoria
            LEFT JOIN cuervo_biblioteca.selecciones_lectura sl
                ON sl.idHistorialLectura = hl.id
            ORDER BY hl.fechaInicio DESC
        `;

        const [rows] = await pool.query(query, [
            ...parametros,
            limite,
            offset
        ]);

        const [countRows] = await pool.query(`
            SELECT COUNT(DISTINCT hl.id) AS total
            FROM cuervo_biblioteca.historiales_lectura hl
            INNER JOIN cuervo_biblioteca.registros r
                ON r.id = hl.idRegistro
            WHERE ${where}
        `, parametros);

        return {
            rows,
            total: countRows[0].total,
            pagina,
            limite
        };
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function getHistorialLecturaById(idHistorial, idUsuario) {
    try {
        const query = `
            SELECT
                historiales_lectura.id,
                historiales_lectura.fechaInicio,
                historiales_lectura.fechaFin,
                historiales_lectura.idRegistro,
                historiales_lectura.paginaActual,
                historiales_lectura.leido,
                historiales_lectura.abandonado,
                selecciones_lectura.id AS idSeleccion,
                selecciones_lectura.idHistorialLectura,
                selecciones_lectura.titulo,
                selecciones_lectura.primeraPagina,
                selecciones_lectura.ultimaPagina
            FROM historiales_lectura
            LEFT JOIN selecciones_lectura
                ON selecciones_lectura.idHistorialLectura = historiales_lectura.id
            WHERE historiales_lectura.id = ?
                AND historiales_lectura.idUsuario = ?
        `;

        const [rows] = await pool.query(query, [idHistorial, idUsuario]);
        return rows;
    } catch (error) {
        console.log(error);
    }
}

export async function insertHistorial(obj, idUsuario) {
    try {
        obj.idUsuario = idUsuario;
        var query = "insert into historiales_lectura set ?"
        var [rows] = await pool.query(query, [obj])
        return rows;
    }
    catch (error) {
        console.log(error);
        throw error;
    }
}

export async function updateHistorial(obj, idHistorial, idUsuario) {
    try {
        var query = "UPDATE historiales_lectura SET ? WHERE id = ? AND idUsuario = ? ";
        var [rows] = await pool.query(query, [obj, idHistorial, idUsuario]);
        return rows;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function deleteHistorialById(idHistorial, idUsuario) {
    var query = "delete from historiales_lectura where id = ?  AND idUsuario = ?"
    try {
        var [rows] = await pool.query(query, [idHistorial, idUsuario])
        return rows;
    }
    catch (error) {
        console.log(error);
        throw error;
    }
}


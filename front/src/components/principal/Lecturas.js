"use client";

import { useEffect, useState } from "react";
import { obtener } from "@/services/apiService";
import { sigloARomano } from "@/store/siglosRomanos";

export default function Lecturas() {
    const [estadisticas, setEstadisticas] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        const cargarEstadisticas = async () => {
            try {
                const data = await obtener("/historiales/estadisticas");
                setEstadisticas(data);
            } catch (error) {
                console.error(error);
            } finally {
                setCargando(false);
            }
        };

        cargarEstadisticas();
    }, []);

    if (cargando) {
        return <p className="stats-loading">Cargando estadísticas de lectura...</p>;
    }

    if (!estadisticas) {
        return <p className="stats-empty">No se pudieron cargar las estadísticas.</p>;
    }

    const renderPeriodos = (titulo, periodos, nombre) => {
        const ordenados = [...periodos].sort((a, b) => {
            if (nombre === "siglo") {
                return Number(a.siglo) - Number(b.siglo);
            }
            return b.cantidad - a.cantidad;
        });

        const formatearValor = (periodo) =>
            nombre === "siglo" ? sigloARomano(periodo.siglo) : periodo[nombre];

        return (
            <div className="stats-block">
                <h4 className="stats-block-title">{titulo}</h4>

                {ordenados.length === 0 ? (
                    <p className="stats-block-empty">Sin lecturas registradas.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table stats-table align-middle">
                            <thead>
                                <tr>
                                    <th>{nombre}</th>
                                    <th className="text-end">Libros leídos</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ordenados.map(periodo => (
                                    <tr key={periodo[nombre]}>
                                        <td>{formatearValor(periodo)}</td>
                                        <td className="text-end">
                                            <span className="stats-count">{periodo.cantidad}</span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        );
    };

    const renderRanking = (titulo, elementos, renderNombre, renderCantidad) => (
        <div className="stats-block">
            <h4 className="stats-block-title">{titulo}</h4>

            {elementos.length === 0 ? (
                <p className="stats-block-empty">Sin datos.</p>
            ) : (
                <ol className="stats-ranking">
                    {elementos.map((elemento, index) => (
                        <li
                            key={elemento.idRegistro ?? elemento.autor ?? index}
                            className="stats-ranking-item"
                        >
                            <span className="stats-ranking-name">{renderNombre(elemento)}</span>
                            <span className="stats-ranking-badge">{renderCantidad(elemento)}</span>
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );

    const renderEstadisticas = (titulo, datos) => (
        <section className="stats-card">
            <header className="stats-card-header">
                <h3>{titulo}</h3>
            </header>

            <div className="stats-card-body">
                <div className="row g-4">
                    <div className="col-lg-6">
                        {renderPeriodos("Por año de publicación", datos.anios, "anio")}
                        {renderPeriodos("Por década", datos.decadas, "decada")}
                        {renderPeriodos("Por siglo", datos.siglos, "siglo")}
                    </div>

                    <div className="col-lg-6">
                        {renderRanking(
                            "Top 10 autores",
                            datos.autores,
                            elemento => elemento.autor,
                            elemento => `${elemento.cantidad} libros`
                        )}

                        {renderRanking(
                            "Top 10 libros más releídos",
                            datos.librosReleidos,
                            elemento => elemento.titulo,
                            elemento => `${elemento.cantidadRelecturas} lecturas`
                        )}
                    </div>
                </div>
            </div>
        </section>
    );

    return (
        <section className="stats-page">
            <h1 className="stats-title">Estadísticas de lectura</h1>

            {renderEstadisticas("Este año", estadisticas.esteAnio)}
            {renderEstadisticas("Histórico", estadisticas.historico)}
        </section>
    );
}
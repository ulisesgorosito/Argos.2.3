"use client";

import { useEffect, useState } from "react";
import { obtener } from "@/services/apiService";
import { extraerAnio } from "@/utils/dateUtil";

function formatearFecha(fecha) {
    if (!fecha) return "-";
    return new Date(fecha).toLocaleDateString("es-AR");
}

export default function RegistroView({ idRegistro, onClose }) {
    const [registro, setRegistro] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        const cargarRegistro = async () => {
            try {
                const respuesta = await obtener(`/registros/${idRegistro}/info`);
                setRegistro(respuesta);
            } catch (error) {
                console.error(error);
            } finally {
                setCargando(false);
            }
        };
        cargarRegistro();
    }, [idRegistro]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = prev;
        };
    }, []);

    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget) onClose();
    };

    if (cargando) {
        return (
            <div className="modal-backdrop" onClick={handleBackdropClick}>
                <div className="modal-container registro-view">
                    <div className="registro-view-loading">
                        <i className="bi bi-arrow-repeat"></i>
                        <span>Cargando información...</span>
                    </div>
                </div>
            </div>
        );
    }

    if (!registro) {
        return (
            <div className="modal-backdrop" onClick={handleBackdropClick}>
                <div className="modal-container registro-view">
                    <div className="registro-view-empty">
                        <i className="bi bi-exclamation-circle"></i>
                        <p>No se pudo cargar el registro.</p>
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Cerrar
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="modal-backdrop" onClick={handleBackdropClick}>
            <div className="modal-container registro-view">
                {/* Cabecera */}
                <header className="registro-view-header">
                    <div className="registro-view-header-text">
                        <span className="registro-view-eyebrow">Detalle del registro</span>
                        <h2>{registro.titulo}</h2>
                        {registro.subtitulo && (
                            <p className="registro-view-subtitulo">{registro.subtitulo}</p>
                        )}
                    </div>
                    <button
                        type="button"
                        className="registro-view-close"
                        onClick={onClose}
                        title="Cerrar"
                        aria-label="Cerrar"
                    >
                        <i className="bi bi-x-lg"></i>
                    </button>
                </header>

                <div className="registro-view-body">
                    {/* Metadatos */}
                    <section className="registro-view-section">
                        <h3 className="registro-view-section-title">
                            <i className="bi bi-info-circle"></i> Información general
                        </h3>
                        <div className="registro-view-meta-grid">
                            <div className="registro-view-meta">
                                <span className="registro-view-meta-label">Año de publicación</span>
                                <span className="registro-view-meta-value">
                                    {registro.anioPublicacion || "-"}
                                </span>
                            </div>
                            <div className="registro-view-meta">
                                <span className="registro-view-meta-label">Año de edición</span>
                                <span className="registro-view-meta-value">
                                    {extraerAnio(registro.fechaEdicion) || "-"}
                                </span>
                            </div>
                            <div className="registro-view-meta">
                                <span className="registro-view-meta-label">Editorial / Revista</span>
                                <span className="registro-view-meta-value">
                                    {registro.editorialRevista || "-"}
                                </span>
                            </div>
                            <div className="registro-view-meta">
                                <span className="registro-view-meta-label">Páginas</span>
                                <span className="registro-view-meta-value">
                                    {registro.paginas || "-"}
                                </span>
                            </div>
                        </div>
                    </section>

                    {/* Autorías */}
                    <section className="registro-view-section">
                        <h3 className="registro-view-section-title">
                            <i className="bi bi-people"></i> Autorías
                        </h3>
                        {registro.autorias?.length > 0 ? (
                            <div className="registro-view-chips">
                                {registro.autorias.map(autoria => (
                                    <span key={autoria.id} className="registro-view-chip">
                                        <i className="bi bi-person"></i>
                                        {autoria.apellido}, {autoria.nombre}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <p className="registro-view-empty-text">Sin autorías asociadas.</p>
                        )}
                    </section>

                    {/* Temas */}
                    <section className="registro-view-section">
                        <h3 className="registro-view-section-title">
                            <i className="bi bi-tags"></i> Temas
                        </h3>
                        {registro.temas?.length > 0 ? (
                            <div className="registro-view-chips">
                                {registro.temas.map(tema => (
                                    <span key={tema.id} className="registro-view-chip registro-view-chip-accent">
                                        <i className="bi bi-tag"></i>
                                        {tema.nombre}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <p className="registro-view-empty-text">Sin temas asociados.</p>
                        )}
                    </section>

                    {/* Listas de lectura */}
                    <section className="registro-view-section">
                        <h3 className="registro-view-section-title">
                            <i className="bi bi-collection"></i> Listas de lectura
                        </h3>
                        {registro.listas?.length > 0 ? (
                            <div className="registro-view-chips">
                                {registro.listas.map(lista => (
                                    <span key={lista.id} className="registro-view-chip">
                                        <i className="bi bi-bookmark"></i>
                                        {lista.nombre}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <p className="registro-view-empty-text">No pertenece a ninguna lista.</p>
                        )}
                    </section>

                    {/* Historial de lectura */}
                    <section className="registro-view-section">
                        <h3 className="registro-view-section-title">
                            <i className="bi bi-clock-history"></i> Historial de lectura
                        </h3>
                        {registro.historialLectura?.length > 0 ? (
                            <div className="registro-view-timeline">
                                {registro.historialLectura.map(historial => {
                                    const estado = historial.leido
                                        ? { texto: "Leído completo", clase: "estado-leido" }
                                        : historial.abandonado
                                            ? { texto: "Abandonado", clase: "estado-abandonado" }
                                            : { texto: "En lectura", clase: "estado-leyendo" };

                                    return (
                                        <article key={historial.id} className="registro-view-historial-card">
                                            <div className="registro-view-historial-head">
                                                <span className={`registro-view-estado ${estado.clase}`}>
                                                    {estado.texto}
                                                </span>
                                                <div className="registro-view-fechas">
                                                    <span>
                                                        <i className="bi bi-calendar-event"></i>
                                                        {formatearFecha(historial.fechaInicio)}
                                                    </span>
                                                    <i className="bi bi-arrow-right"></i>
                                                    <span>
                                                        <i className="bi bi-calendar-check"></i>
                                                        {historial.fechaFin ? formatearFecha(historial.fechaFin) : "En curso"}
                                                    </span>
                                                </div>
                                            </div>

                                            {historial.selecciones?.length > 0 && (
                                                <div className="registro-view-selecciones">
                                                    <span className="registro-view-selecciones-title">
                                                        Secciones leídas
                                                    </span>
                                                    <ul>
                                                        {historial.selecciones.map(seleccion => (
                                                            <li key={seleccion.id}>
                                                                <span className="registro-view-seleccion-titulo">
                                                                    {seleccion.titulo}
                                                                </span>
                                                                <span className="registro-view-seleccion-paginas">
                                                                    {seleccion.primeraPagina} – {seleccion.ultimaPagina}
                                                                </span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}
                                        </article>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="registro-view-empty-text">Sin historial de lectura.</p>
                        )}
                    </section>
                </div>

                <footer className="registro-view-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>
                        Cerrar
                    </button>
                </footer>
            </div>
        </div>
    );
}
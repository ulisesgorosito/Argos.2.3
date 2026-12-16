"use client";

import { useEffect, useState } from "react";
import { obtener } from "@/services/apiService";
import { extraerAnio } from "@/utils/dateUtil";

function formatearFecha(fecha) {
    if (!fecha) return null;
    return new Date(fecha).toLocaleDateString("es-AR");
}

export default function AutoriaView({ idAutoria, onClose }) {
    const [autoria, setAutoria] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        const cargarAutoria = async () => {
            try {
                const respuesta = await obtener(`/autorias/${idAutoria}/info`);
                setAutoria(respuesta);
            } catch (error) {
                console.error(error);
            } finally {
                setCargando(false);
            }
        };

        cargarAutoria();
    }, [idAutoria]);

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

    const nombreCompleto = autoria
        ? [
            autoria.apellido?.trim(),
            autoria.nombre?.trim()
        ].filter(Boolean).join(", ")
        : "";

    const fechaNacimiento = autoria ? formatearFecha(autoria.fecha_nacimiento) : null;
    const fechaMuerte = autoria ? formatearFecha(autoria.fecha_muerte) : null;

    return (
        <div className="modal-backdrop" onClick={handleBackdropClick}>
            <div className="modal-container">
                {cargando ? (
                    <p className="text-muted mb-0">Cargando información...</p>
                ) : !autoria ? (
                    <>
                        <p className="text-muted">No se pudo cargar la autoría.</p>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                        >
                            Cerrar
                        </button>
                    </>
                ) : (
                    <div className="home">
                        <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
                            <div>
                                <span className="text-muted d-block mb-1">
                                    Detalle de autoría
                                </span>
                                <h1 className="m-0">{nombreCompleto}</h1>
                            </div>
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={onClose}
                                title="Cerrar"
                            >
                                <i className="bi bi-x-lg"></i>
                            </button>
                        </div>

                        {(fechaNacimiento || fechaMuerte) && (
                            <p className="text-muted mb-4">
                                {fechaNacimiento && (
                                    <>Nacimiento: {fechaNacimiento}</>
                                )}
                                {fechaNacimiento && fechaMuerte && " · "}
                                {fechaMuerte && (
                                    <>Muerte: {fechaMuerte}</>
                                )}
                            </p>
                        )}

                        <section>
                            <h2>
                                Registros asociados{" "}
                                {autoria.registros?.length > 0 && (
                                    <span className="text-muted">
                                        ({autoria.registros.length})
                                    </span>
                                )}
                            </h2>

                            {autoria.registros?.length > 0 ? (
                                <ul className="compact-list">
                                    {autoria.registros.map(registro => (
                                        <li
                                            key={registro.id}
                                            className="compact-list-item"
                                        >
                                            <div className="compact-list-item-head">
                                                <h3 className="compact-list-item-title">
                                                    {registro.titulo}
                                                </h3>
                                                <span className="compact-list-item-meta">
                                                    {registro.anioPublicacion || "-"}
                                                </span>
                                            </div>

                                            {registro.subtitulo && (
                                                <p className="compact-list-item-subtitle">
                                                    {registro.subtitulo}
                                                </p>
                                            )}

                                            {registro.editorialRevista && (
                                                <p className="compact-list-item-text">
                                                    {registro.editorialRevista}
                                                </p>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-muted mb-0">
                                    Sin registros asociados.
                                </p>
                            )}
                        </section>

                        <div className="d-flex justify-content-end mt-4">
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={onClose}
                            >
                                Cerrar
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
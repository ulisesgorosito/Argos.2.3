"use client";

import { guardarRequest, obtener } from "@/services/apiService";
import { useEffect, useState } from "react";

export default function AutoriaModal({ autoria, onClose, onSave }) {

    const [nombre, setNombre] = useState("");
    const [apellido, setApellido] = useState("");
    const [fechaNacimiento, setFechaNacimiento] = useState("");
    const [fechaMuerte, setFechaMuerte] = useState("");
    const [coincidencias, setCoincidencias] = useState([]);

    useEffect(() => {

        if (autoria) {
            setNombre(autoria.nombre || "");
            setApellido(autoria.apellido || "");
            setFechaNacimiento(autoria.fecha_nacimiento ? autoria.fecha_nacimiento.substring(0, 10) : "");
            setFechaMuerte(autoria.fecha_muerte ? autoria.fecha_muerte.substring(0, 10) : "");
        } else {
            setNombre("");
            setApellido("");
            setFechaNacimiento("");
            setFechaMuerte("");
        }

        setCoincidencias([]);

    }, [autoria]);

    useEffect(() => {
        let cancelado = false;

        const buscarAutorias = async () => {
            const terminos = [apellido.trim(), nombre.trim()].filter(Boolean);
            const searchTerm = terminos.join(" ");

            if (!searchTerm) {
                setCoincidencias([]);
                return;
            }

            try {
                const respuesta = await obtener(
                    `/autorias?searchTerm=${encodeURIComponent(searchTerm)}&pagina=1`
                );

                if (!cancelado) {
                    setCoincidencias(
                        (respuesta.autorias || [])
                            .filter((resultado) => resultado.id !== autoria?.id)
                            .slice(0, 4)
                    );
                }
            } catch (error) {
                console.error(error);
            }
        };

        const timeout = setTimeout(buscarAutorias, 300);

        return () => {
            cancelado = true;
            clearTimeout(timeout);
        };

    }, [nombre, apellido, autoria]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        await guardarRequest(
            `/autorias${autoria ? `/${autoria.id}` : ""}`,
            {
                nombre,
                apellido,
                fecha_nacimiento: fechaNacimiento || null,
                fecha_muerte: fechaMuerte || null
            },
            autoria ? "PUT" : "POST"
        );

        onSave();
        onClose();
    };

    const coincidenciasValidas = coincidencias
        .map((coincidencia) => {
            const apellidoLimpio = (coincidencia.apellido || "").trim();
            const nombreLimpio = (coincidencia.nombre || "").trim();

            if (!apellidoLimpio && !nombreLimpio) {
                return null;
            }

            return {
                id: coincidencia.id,
                texto:
                    apellidoLimpio && nombreLimpio
                        ? `${apellidoLimpio}, ${nombreLimpio}`
                        : apellidoLimpio || nombreLimpio
            };
        })
        .filter(Boolean);

    return (
        <div className="modal-backdrop">
            <div className="modal-container">

                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h2 className="m-0">
                        {autoria ? "Editar autoría" : "Nueva autoría"}
                    </h2>

                    <button
                        type="button"
                        className="btn"
                        onClick={onClose}
                    >
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>

                <form className="crud-form" onSubmit={handleSubmit}>

                    <div className="form-group">
                        <label htmlFor="nombre">
                            Nombre
                        </label>

                        <input
                            id="nombre"
                            type="text"
                            value={nombre}
                            onChange={(event) => setNombre(event.target.value)}
                            placeholder="Ej: Jorge Luis"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="apellido">
                            Apellido
                        </label>

                        <input
                            id="apellido"
                            type="text"
                            value={apellido}
                            onChange={(event) => setApellido(event.target.value)}
                            placeholder="Ej: Borges"
                            required
                        />
                    </div>

                    {coincidenciasValidas.length > 0 && (
                        <div className="form-group">
                            <div className="bg-warning bg-opacity-10 border border-warning rounded p-3">
                                <div className="d-flex align-items-center gap-2 mb-2">
                                    <i className="bi bi-exclamation-triangle text-warning"></i>
                                    <span className="fw-semibold">
                                        Ya existen autorías similares
                                    </span>
                                </div>

                                <ul className="list-unstyled m-0">
                                    {coincidenciasValidas.map((coincidencia) => (
                                        <li key={coincidencia.id} className="py-1">
                                            {coincidencia.texto}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}

                    <div className="form-group">
                        <label htmlFor="fecha_nacimiento">
                            Fecha de nacimiento
                        </label>

                        <input
                            id="fecha_nacimiento"
                            type="date"
                            value={fechaNacimiento}
                            onChange={(event) => setFechaNacimiento(event.target.value)}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="fecha_muerte">
                            Fecha de muerte
                        </label>

                        <input
                            id="fecha_muerte"
                            type="date"
                            value={fechaMuerte}
                            onChange={(event) => setFechaMuerte(event.target.value)}
                        />
                    </div>

                    <div className="d-flex justify-content-end gap-2">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className="btn btn-primary"
                        >
                            Guardar
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );
}
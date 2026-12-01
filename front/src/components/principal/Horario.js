"use client";

import { useEffect, useState } from "react";
import { obtener } from "@/services/apiService";
import { DIAS_SEMANA } from "@/store/diasSemana";

export default function Horarios() {
    const [actividades, setActividades] = useState([]);
    const [cargando, setCargando] = useState(true);

    const cargarHorarios = async () => {
        try {
            const data = await obtener("/actividades");
            setActividades(data);
        } catch (error) {
            console.error(error);
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarHorarios();
    }, []);

    const horariosPorDia = (dia) => {
        return actividades
            .flatMap(actividad =>
                (actividad.horarios || [])
                    .filter(horario => horario.intSemana === dia.value)
                    .map(horario => ({
                        ...horario,
                        nombreActividad: actividad.nombre,
                        descripcion: actividad.descripcion
                    }))
            )
            .sort((a, b) =>
                String(a.horaDesde).localeCompare(String(b.horaDesde))
            );
    };

    if (cargando) {
        return <p>Cargando horarios...</p>;
    }

    return (
        <section>
            <h2>Horarios</h2>

            {actividades.length === 0 ? (
                <p className="text-muted">No tenés actividades con horarios.</p>
            ) : (
                <div className="row g-2">
                    {DIAS_SEMANA.map(dia => {
                        const horarios = horariosPorDia(dia);

                        return (
                            <div className="col" key={dia.value}>
                                <div className="card h-100">
                                    <div className="card-header text-center">
                                        <strong>{dia.label}</strong>
                                    </div>

                                    <div className="card-body p-2">
                                        {horarios.length === 0 ? (
                                            <p className="text-muted small text-center mb-0">
                                                -
                                            </p>
                                        ) : (
                                            <div className="d-flex flex-column gap-2">
                                                {horarios.map(horario => (
                                                    <div
                                                        key={horario.id}
                                                        className="border rounded p-2"
                                                    >
                                                        <h3 className="small fw-semibold mb-1">
                                                            {horario.nombreActividad}
                                                        </h3>

                                                        <p className="small text-muted mb-0">
                                                            {String(horario.horaDesde).slice(0, 5)}
                                                            {" - "}
                                                            {String(horario.horaHasta).slice(0, 5)}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
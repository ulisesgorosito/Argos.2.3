"use client";

import { useState } from "react";
import Argos from "@/components/principal/Argos";
import Horarios from "@/components/principal/Horario";
import Lecturas from "@/components/principal/Lecturas";

const PESTANIAS = [
    { id: "argos", label: "Argos", icon: "bi bi-binoculars-fill" },
    { id: "horarios", label: "Horarios", icon: "bi bi-calendar-week-fill" },
    { id: "lecturas", label: "Lecturas", icon: "bi bi-book-half" },
];

export default function Home() {
    const [pestania, setPestania] = useState("argos");

    return (
        <div className="home">
            <div className="home-tabs" role="tablist" aria-label="Secciones principales">
                {PESTANIAS.map(({ id, label, icon }) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        id={`tab-${id}`}
                        aria-selected={pestania === id}
                        aria-controls={`panel-${id}`}
                        className={`home-tab ${pestania === id ? "active" : ""}`}
                        onClick={() => setPestania(id)}
                    >
                        <i className={icon} aria-hidden="true" />
                        <span>{label}</span>
                    </button>
                ))}
            </div>

            <div
                className="home-tab-panel"
                role="tabpanel"
                id={`panel-${pestania}`}
                aria-labelledby={`tab-${pestania}`}
            >
                {pestania === "argos" && <Argos />}
                {pestania === "horarios" && <Horarios />}
                {pestania === "lecturas" && <Lecturas />}
            </div>
        </div>
    );
}
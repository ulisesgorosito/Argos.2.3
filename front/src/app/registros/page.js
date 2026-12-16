"use client";

import { useEffect, useState } from "react";
import { Tabla } from "@/components/Tabla";
import { obtener, eliminar } from "@/services/apiService";
import AutoriaModal from "@/components/autorias/AutoriaModal";
import RegistroModal from "@/components/registros/RegistroModal";
import TipoRegistroModal from "@/components/tiposRegistros/TipoRegistroModal";

import { extraerAnio } from "@/utils/dateUtil";
import RegistroFiltro from "@/components/registros/RegistroFiltro";
import RegistroView from "@/components/registros/RegistroView";
import AutoriaView from "@/components/autorias/AutoriaView";

const columnsRegistros = [
    {
        key: "autorias",
        title: "Autoría",
        render: autorias => autorias.map(autoria => autoria.apellido).join(", ")
    },
    {
        key: "titulo",
        title: "Titulo"
    },
    {
        key: "subtitulo",
        title: "Subtitulo"
    },
    {
        key: "anioPublicacion",
        title: "Año publicación",
    },
    {
        key: "fechaEdicion",
        title: "Año Edición",
        render: fecha => extraerAnio(fecha)
    },
    {
        key: "temas",
        title: "Tema",
        render: temas => temas.map(tema => tema.nombre).join(", ")
    }
];

const columnsTiposRegistros = [
    {
        key: "nombre",
        title: "Nombre"
    },
    {
        key: "descripcion",
        title: "Descripción"
    }
];

const columnsAutorias = [
    {
        key: "apellido",
        title: "Apellido"
    },
    {
        key: "nombre",
        title: "Nombre"
    }
];

export default function RegistrosPage() {
    const [seccion, setSeccion] = useState("registros");
    const [registros, setRegistros] = useState([]);
    const [tiposRegistros, setTiposRegistros] = useState([]);
    const [autorias, setAutorias] = useState([]);
    const [elemento, setElemento] = useState(null);
    const [modalAbierto, setModalAbierto] = useState(false);

    const [searchTerm, setSearchTerm] = useState("");
    const [pagina, setPagina] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(1);

    const [filtrosRegistros, setFiltrosRegistros] = useState({
        idsTemas: [],
        idsTiposRegistros: [],
        idsListas: []
    });

    const [registroVisualizado, setRegistroVisualizado] = useState(null);
    const [autoriaVisualizada, setAutoriaVisualizada] = useState(null);

    const cargarRegistros = async () => {
        try {
            const parametros = new URLSearchParams({
                searchTerm,
                pagina: String(pagina),
                idsTemas: filtrosRegistros.idsTemas.join(","),
                idsTiposRegistros: filtrosRegistros.idsTiposRegistros.join(","),
                idsListas: filtrosRegistros.idsListas.join(",")
            });
            const respuesta = await obtener(`/registros?${parametros}`);
            setRegistros(respuesta.registros);
            setTotalPaginas(respuesta.totalPaginas);
        } catch (error) {
            console.error(error);
        }
    };

    const cargarTiposRegistros = async () => {
        try {
            const respuesta = await obtener(
                `/tiposRegistro?pagina=${pagina}`
            );
            setTiposRegistros(respuesta);
            setTotalPaginas(respuesta);
        } catch (error) {
            console.error(error);
        }
    };

    const cargarAutorias = async () => {
        try {
            const respuesta = await obtener(
                `/autorias?searchTerm=${encodeURIComponent(searchTerm)}&pagina=${pagina}`
            );
            setAutorias(respuesta.autorias);
            setTotalPaginas(respuesta.totalPaginas);
        } catch (error) {
            console.error(error);
        }
    };

    const onSave = async () => {
        if (seccion === "registros") {
            await cargarRegistros();
        } else if (seccion === "tipos") {
            await cargarTiposRegistros();
        } else {
            await cargarAutorias();
        }
    };

    useEffect(() => {
        setPagina(1);
    }, [searchTerm, seccion]);

    useEffect(() => {
        onSave();
    }, [seccion, searchTerm, pagina, filtrosRegistros]);

    const handleNuevo = async () => {
        setElemento(null);
        setModalAbierto(true);
    };

    const handleEditar = async (elemento) => {
        setElemento(elemento);
        setModalAbierto(true);
    };

    const handleEliminar = async (elemento) => {
        try {
            if (seccion === "registros") {
                await eliminar(`/registros/${elemento.id}`);
                await cargarRegistros();
            } else if (seccion === "tipos") {
                await eliminar(`/tiposRegistro/${elemento.id}`);
                await cargarTiposRegistros();
            } else {
                await eliminar(`/autorias/${elemento.id}`);
                await cargarAutorias();
            }
        } catch (error) {
            console.error(error);
        }
    };

    const cambiarSeccion = (nuevaSeccion) => {
        setSeccion(nuevaSeccion);
        setElemento(null);
        setModalAbierto(false);
    };

    const data =
        seccion === "registros"
            ? registros
            : seccion === "tipos"
                ? tiposRegistros
                : autorias;

    const columns =
        seccion === "registros"
            ? columnsRegistros
            : seccion === "tipos"
                ? columnsTiposRegistros
                : columnsAutorias;

    const puedeEditarTipoRegistro = (tipoRegistro) => {
        return tipoRegistro.idUsuario !== null;
    };

    const handleVer = (registro) => {
        setRegistroVisualizado(registro.id);
    };

    const handleVerAutoria = (autoria) => {
        setAutoriaVisualizada(autoria.id);
    };

    return (
        <div className="crud-page">

            <div className="page-header">
                <div>
                    <button
                        type="button"
                        className={seccion === "registros" ? "btn btn-primary" : "btn btn-secondary"}
                        onClick={() => cambiarSeccion("registros")}
                    >
                        Registros
                    </button>

                    <button
                        type="button"
                        className={seccion === "tipos" ? "btn btn-primary" : "btn btn-secondary"}
                        onClick={() => cambiarSeccion("tipos")}
                    >
                        Tipos de registro
                    </button>

                    <button
                        type="button"
                        className={seccion === "autorias" ? "btn btn-primary" : "btn btn-secondary"}
                        onClick={() => cambiarSeccion("autorias")}
                    >
                        Autorías
                    </button>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleNuevo}
                >
                    {seccion === "registros"
                        ? "Nuevo registro"
                        : seccion === "tipos"
                            ? "Nuevo tipo de registro"
                            : "Nueva autoría"}
                </button>
            </div>

            <input
                type="text"
                className="form-control mb-3"
                placeholder="Buscar..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />

            {seccion === "registros" && (
                <RegistroFiltro
                    filtros={filtrosRegistros}
                    onChange={setFiltrosRegistros}
                />
            )}

            <Tabla
                data={data}
                columns={columns}
                onEdit={handleEditar}
                onDelete={handleEliminar}
                canModify={seccion === "tipos" ? puedeEditarTipoRegistro : undefined}
                pagina={pagina}
                totalPaginas={totalPaginas}
                onPageChange={setPagina}
                onView={
                    seccion === "registros"
                        ? handleVer
                        : seccion === "autorias"
                            ? handleVerAutoria
                            : undefined
                }
            />

            {modalAbierto && seccion === "registros" && (
                <RegistroModal
                    registro={elemento}
                    onClose={() => setModalAbierto(false)}
                    onSave={onSave}
                />
            )}

            {modalAbierto && seccion === "tipos" && (
                <TipoRegistroModal
                    tipoRegistro={elemento}
                    onClose={() => setModalAbierto(false)}
                    onSave={onSave}
                />
            )}

            {modalAbierto && seccion === "autorias" && (
                <AutoriaModal
                    autoria={elemento}
                    onClose={() => setModalAbierto(false)}
                    onSave={onSave}
                />
            )}

            {registroVisualizado && (
                <RegistroView
                    idRegistro={registroVisualizado}
                    onClose={() => setRegistroVisualizado(null)}
                />
            )}

            {autoriaVisualizada && (
                <AutoriaView
                    idAutoria={autoriaVisualizada}
                    onClose={() => setAutoriaVisualizada(null)}
                />
            )}

        </div>
    );
}
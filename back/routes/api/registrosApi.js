const express = require('express');
const { deleteRegistroById } = require('../../models/registrosModel');
const { nuevoRegistro, actualizarRegistro, obtenerRegistros, obtenerRegistro, obtenerRegistroInfo } = require('../../services/registroService');

const router = express.Router();

router.get('/', async (req, res, next) => {
    try {
        const idUsuario = req.session.id_usuario;
        const {
            searchTerm = "",
            pagina = 1,
            idsTemas = "",
            idsTiposRegistros = "",
            idsListas = ""
        } = req.query;

        const response = await obtenerRegistros(
            idUsuario,
            searchTerm,
            Number(pagina),
            idsTemas ? idsTemas.split(",").filter(Boolean) : [],
            idsTiposRegistros ? idsTiposRegistros.split(",").filter(Boolean) : [],
            idsListas ? idsListas.split(",").filter(Boolean) : []
        );

        console.log(response);
        res.json(response);
    } catch (error) {
        console.log(error);
        next(error);
    }
});

router.get('/:id', async (req, res, next) => {
    try {
        const idUsuario = req.session.id_usuario;
        const response = await obtenerRegistro(req.params.id, idUsuario);
        res.json(response);
    } catch (error) {
        next(error);
    }
});

router.get('/:id/info', async (req, res, next) => {
    try {
        const idUsuario = req.session.id_usuario;
        const response = await obtenerRegistroInfo(req.params.id, idUsuario);
        res.json(response);
    } catch (error) {
        next(error);
    }
});

router.post('/', async (req, res, next) => {
    try {
        const idUsuario = req.session.id_usuario;
        const response = await nuevoRegistro(req.body, idUsuario);

        res.status(201).json(response);
    } catch (error) {
        next(error);
    }
});

router.put('/:id', async (req, res, next) => {
    try {
        const idUsuario = req.session.id_usuario;
        await actualizarRegistro(req.body, req.params.id, idUsuario);

        res.json({ message: 'Registro actualizado correctamente' });
    } catch (error) {
        next(error);
    }
});

router.delete('/:id', async (req, res, next) => {
    try {
        const idUsuario = req.session.id_usuario;
        await deleteRegistroById(req.params.id, idUsuario);

        res.json({ message: 'Registro eliminado correctamente' });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
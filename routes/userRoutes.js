import { Router } from 'express';
import controlador from '../controllers/userController.js';
import {esMayor, otroMiddleware} from "../middlewares/userMiddlewares.js";

//2.- Se modifica userRoutes.js y commentsRoutes.js para aceptar redisClient.
export const router = (redisClient) => {
    const route = Router();

    route.get('/', (req, res) => controlador.usuariosGet(req, res, redisClient));
    route.get('/:id', (req, res) => controlador.usuarioGet(req, res, redisClient));
    route.post('/', (req, res) => controlador.usuariosPost(req, res, redisClient));
    route.put('/:id', (req, res) => controlador.usuariosPut(req, res, redisClient));
    route.delete('/:id', (req, res) => controlador.usuariosDelete(req, res, redisClient));


    return route;
};

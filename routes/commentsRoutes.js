import { Router } from 'express';
import controlador from '../controllers/commentsController.js';

//2.- Se modifica userRoutes.js y commentsRoutes.js para aceptar redisClient.
export const router = (redisClient) => {
    const route = Router();

    route.get('/', (req, res) => controlador.comentariosGet(req, res, redisClient));
    route.post('/', controlador.addComentario);
    route.get('/asignados', controlador.comentariosGetAsignados);
    route.get('/asignados/:id', controlador.comentarioGetAsignadoA);

    return route;
};

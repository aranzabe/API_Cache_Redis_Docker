import UserModel from '../models/usuarioMongoose.js';

/*
3.- Se usa caché en consultas de lectura (usuariosGet, usuarioGet, comentariosGet):
    Primero, se busca la respuesta en Redis.
    Si existe en caché, se devuelve directamente.
    Si no, se consulta MongoDB y se guarda en Redis por 60 segundos.
*/

const controlador = {

    addComentario: async (req, res) => {
        try {
            const { idU, comment } = req.body; //Extraemos el id del usuario y el comentario

            if (!comment || comment.trim() === "") {
                return res.status(400).json({ msg: "El comentario no puede estar vacío" });
            }

            //Buscamos al usuario por id.
            const usuario = await UserModel.findOne({ id: idU });

            if (!usuario) {
                return res.status(404).json({ msg: "Usuario no encontrado" });
            }

            //Creamos el comentario
            const nuevoComentario = {
                comment,
                likes: 0, // Inicia con 0 likes
                timestamp: new Date()
            };

            //Agregamos el comentario al array de comentarios del usuario
            usuario.comentarios.push(nuevoComentario);

            //Guardamos los cambios
            await usuario.save();

            console.log("Comentario añadido correctamente:", nuevoComentario);
            res.status(201).json({ msg: "Comentario añadido correctamente", comentario: nuevoComentario });

        } catch (error) {
            console.error("Error al añadir comentario:", error);
            res.status(500).json({ msg: "Error al añadir comentario" });
        }
    },


    comentariosGet: async (req, res, redisClient) => {
        try {
            const cachedComments = await redisClient.get("comentarios");

            if (cachedComments) {
                console.log("🟢 Cache de comentarios usado");
                return res.status(200).json(JSON.parse(cachedComments));
            }

            const usuariosConComentarios = await UserModel.find(
                { comentarios: { $exists: true, $ne: [] } },
                { nombre: 1, comentarios: 1, _id: 0 }
            );

            if (usuariosConComentarios.length > 0) {
                await redisClient.setEx("comentarios", 60, JSON.stringify(usuariosConComentarios)); //Guarda en Cache por 60s
                console.log('🔵 Comentarios obtenidos de la BD');
                res.status(200).json(usuariosConComentarios);
            } else {
                res.status(200).json({ msg: "No se han encontrado comentarios" });
            }
        } catch (error) {
            console.error("Error al obtener comentarios:", error);
            res.status(500).json({ msg: "Error al obtener comentarios" });
        }
    },


    comentariosGetAsignados: async (req, res) => {
        try {
            const usuariosConComentarios = await UserModel.find({}, { nombre: 1, comentarios: 1, _id: 0 });

            res.status(200).json(usuariosConComentarios);
        } catch (error) {
            console.error("Error al obtener comentarios por usuario:", error);
            res.status(500).json({ msg: "Error al obtener comentarios" });
        }
    },

    comentarioGetAsignadoA: async (req, res) => {
        try {
            const userId = parseInt(req.params.id);
            const usuario = await UserModel.findOne({ id: userId }, { nombre: 1, comentarios: 1, _id: 0 });

            if (!usuario) {
                return res.status(404).json({ msg: "Usuario no encontrado" });
            }

            res.status(200).json(usuario);
        } catch (error) {
            console.error("Error al obtener comentarios por usuario:", error);
            res.status(500).json({ msg: "Error al obtener comentarios" });
        }
    }
};

export default controlador;

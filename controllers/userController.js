import UserModel from '../models/usuarioMongoose.js';
import kleur from 'kleur';

/*
3.- Se usa caché en consultas de lectura (usuariosGet, usuarioGet, comentariosGet):
    Primero, se busca la respuesta en Redis.
    Si existe en caché, se devuelve directamente.
    Si no, se consulta MongoDB y se guarda en Redis por 60 segundos.
*/

const controlador = {

    usuariosGet: async (req, res, redisClient) => {
        try {
            const cachedUsers = await redisClient.get("usuarios");

            if (cachedUsers) {
                console.log(kleur.green(`🟢 Cache de usuarios usado`));
                return res.status(200).json(JSON.parse(cachedUsers));
            }

            const personas = await UserModel.find();
            if (personas.length > 0) {
                await redisClient.setEx("usuarios", 60, JSON.stringify(personas)); //Guarda en Cache por 60s
                console.log(kleur.blue(`🔵 Usuarios obtenidos de la BD`));
                res.status(200).json(personas);
            } else {
                res.status(200).json({ msg: 'No se han encontrado registros' });
            }
        } catch (error) {
            console.error('Error al obtener usuarios:', error);
            res.status(500).json({ msg: 'Error al obtener usuarios' });
        }
    },

    usuarioGet: async (req, res, redisClient) => {
        try {
            const userId = req.params.id;
            const cachedUser = await redisClient.get(`usuario:${userId}`);

            if (cachedUser) {
                console.log(`🟢 Cache del usuario ${userId} usado`);
                return res.status(200).json(JSON.parse(cachedUser));
            }

            const usuario = await UserModel.findOne({ id: userId });

            if (usuario) {
                await redisClient.setEx(`usuario:${userId}`, 60, JSON.stringify(usuario)); //Guarda en Cache por 60s
                console.log(`🔵 Usuario ${userId} obtenido de la BD`);
                res.status(200).json(usuario);
            } else {
                res.status(404).json({ msg: 'Usuario no encontrado' });
            }
        } catch (error) {
            console.error('Error al obtener usuario:', error);
            res.status(500).json({ msg: 'Error al obtener usuario' });
        }
    },


    usuariosPost : async (req, res, redisClient) => {
        const { id, nombre, edad, tfno } = req.body;

        try {
            //En lugar de body podemos usar los campos, para un mayor control y coherencia. También podremos combinar con validator y middlewares.
            // UserModel.create({ id, nombre, edad, tfno }  , (err, usuario) => {
            const usuario = await UserModel.create(req.body);

            console.log('🔵 Usuario registrado correctamente!');

            // Limpiar caché de usuarios para que el próximo GET tire de BD.
            await redisClient.del("usuarios");  

            res.status(201).json(usuario);

            //O también...
            //const nuevoUsuario = new UserModel({ id, nombre, edad, tfno });
            //await nuevoUsuario.save();
            //console.log('Usuario registrado correctamente!');
            //res.status(201).json(nuevoUsuario);
        } catch (error) {
            console.error('Error al registrar usuario:', error);
            res.status(500).json({ 'msg': 'Error al registrar usuario' });
        }
    },


    usuariosPut : async (req, res, redisClient) => {
        const { nombre, edad, tfno } = req.body;

        try {
            const usuarioActualizado = await UserModel.updateOne({id : req.params.id}, { nombre, edad, tfno });
            if (usuarioActualizado.matchedCount > 0) {
                console.log('🔵 Usuario actualizado correctamente!');

                // Limpiar caché para que el próximo GET tire de BD.
                if (redisClient) {
                    await redisClient.del("usuarios");
                    await redisClient.del(`usuario:${req.params.id}`);
                }
                res.status(202).json(usuarioActualizado);
            } else {
                console.log('Usuario no encontrado!');
                res.status(404).json({ 'msg': 'Usuario no encontrado' });
            }
        } catch (error) {
            console.error('Error al actualizar usuario:', error);
            res.status(500).json({ 'msg': 'Error al actualizar usuario' });
        }
    },

    
    usuariosDelete : async (req, res, redisClient) => {

        try {
            const usuarioEliminado = await UserModel.deleteOne({id:req.params.id});
            if (usuarioEliminado.deletedCount > 0) {
                 console.log('🔵 Usuario eliminado correctamente!');

                // Limpiar caché para que el próximo GET tire de BD.
                if (redisClient) {
                    await redisClient.del("usuarios");
                    await redisClient.del(`usuario:${req.params.id}`);
                }
                res.status(202).json(usuarioEliminado);
            } else {
                console.log('Usuario no encontrado!');
                res.status(404).json({ 'msg': 'Usuario no encontrado' });
            }
        } catch (error) {
            console.error('Error al eliminar usuario:', error);
            res.status(500).json({ 'msg': 'Error al eliminar usuario' });
        }
    }
}

export default controlador;  //Exportamos el controlador para poder usarlo en las rutas.
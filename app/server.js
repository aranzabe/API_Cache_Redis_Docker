import dotenv from 'dotenv';
dotenv.config()
import express from 'express';
import cors from 'cors';
import {router as userRoutes} from '../routes/userRoutes.js';
import {router as commentRoutes} from '../routes/commentsRoutes.js';
import mongoose from "mongoose";
import { createClient } from '@redis/client';
mongoose.set('strictQuery', false);
import kleur from 'kleur';

class Server {

    constructor() {
        this.app = express();
        this.usuariosPath = '/api/usuarios';
        this.comentariosPath = '/api/comentarios';

        this.conectarRedis();

        //Middlewares
        this.middlewares();

        this.conectarMongoose();

        this.routes();
        
    }

    async conectarRedis() {
        try {
            this.redisClient = createClient({
                socket: {
                host: process.env.REDIS_HOST,
                port: process.env.REDIS_PORT
                }
            });

            this.redisClient.on('error', err =>
                console.log(kleur.red('Redis error:'), err)
            );

            await this.redisClient.connect();
            console.log(kleur.yellow('🌎 Conectado a Redis'));
            } catch (err) {
                console.log(
                    kleur.red('⚠ Redis no disponible, continuando sin cache')
                );
                this.redisClient = null;
            }
    }

    conectarMongoose() {
        //Para local o remoto (Atlas) comentar / descomentar en .env.
        mongoose.connect(process.env.DB_URL, {
            // useNewUrlParser: true,
            // useUnifiedTopology: true,
            dbName: process.env.DB_DATABASE, //Especificar la base de datos
            //maxPoolSize: 10, //Define el número máximo de conexiones en el pool. Por defecto es 100.
        });
        /*
        Cuando llamas a mongoose.connect(), Mongoose crea una única conexión a MongoDB 
        que actúa como un pool de conexiones interno. Este pool maneja múltiples 
        operaciones simultáneamente sin necesidad de que crees nuevas conexiones manualmente.
        */

        this.db = mongoose.connection;
        this.db.on('error', console.error.bind(console, 'Error de conexión a MongoDB:'));
        this.db.once('open', () => {console.log(kleur.green().bold(`🟢 Conexión exitosa a MongoDB: ${process.env.DB_URL}`));});
    }

    middlewares() {
        this.app.use(cors());
        this.app.use(express.json());
    }

    //1.- Se inicializa Redis en server.js y se pasa a las rutas.
    routes(){
        this.app.use(this.usuariosPath, userRoutes(this.redisClient)); 
        this.app.use(this.comentariosPath, commentRoutes(this.redisClient)); 
    }

    listen() {
        this.app.listen(process.env.PORT, () => {
            console.log(kleur.blue(`🔵 Servidor escuchando en: ${process.env.PORT}`));
        })
    }
}

export {Server};

/*
Beneficios de esta implementación

    Reduce la carga en MongoDB.
    Aumenta la velocidad de respuesta en consultas frecuentes.
    Redis se usa solo en rutas donde aporta valor.
    
*/
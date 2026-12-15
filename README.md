
---

# **Apuntes sobre Redis y su integración en Node.js con Express**

## 1. Introducción teórica a Redis

**Redis** (REmote DIctionary Server) es una base de datos en memoria, **key-value**, muy rápida, utilizada principalmente como:

* Caché para acelerar lecturas de datos frecuentes.
* Almacenamiento temporal de información (por ejemplo, tokens de sesión, contadores, colas).
* Sistema de mensajería y pub/sub.
* Persistencia de datos opcional en disco.

### Características principales:

1. **Almacenamiento en memoria**: Redis guarda los datos en RAM, por lo que las operaciones de lectura/escritura son muy rápidas (milisegundos o microsegundos).
2. **Tipos de datos avanzados**:

   * Strings
   * Hashes
   * Lists
   * Sets
   * Sorted Sets
   * Bitmaps, HyperLogLogs, Streams
3. **Persistencia opcional**: Aunque trabaja en memoria, se puede configurar para guardar datos en disco periódicamente (RDB o AOF).
4. **Expiración de claves**: Permite que las claves caduquen automáticamente tras un tiempo.
5. **Replicación y alta disponibilidad**: Redis soporta réplicas y clustering para tolerancia a fallos.

**Ventajas de usar Redis** en aplicaciones web:

* Reduce la carga sobre la base de datos principal.
* Mejora la velocidad de respuesta para datos muy solicitados.
* Soporta escalabilidad horizontal con clustering.

---

## 2. Instalación y puesta en marcha de Redis

### 2.1 Instalación local (Linux/macOS/Windows)

* **Linux (Ubuntu/Debian):**

```bash
sudo apt update
sudo apt install redis-server
sudo systemctl enable redis-server
sudo systemctl start redis-server
```

* **macOS (Homebrew):**

```bash
brew install redis
brew services start redis
```

* **Windows:**
  Redis no tiene soporte oficial, pero se puede usar **Redis en WSL** o instalar **Memurai/Redis for Windows**.

### 2.2 Comprobar instalación

```bash
redis-cli ping
# Respuesta: PONG
```

### 2.3 Instalación en Node.js

Usando el cliente oficial `@redis/client` (ya incluido en este proyecto):

```bash
npm install @redis/client
```



---

## 3. Explicación del ejemplo

El ejemplo es un **servidor Node.js con Express** que integra **MongoDB + Redis** para almacenar usuarios y comentarios.

### 3.1 Arquitectura general

1. **Express**: Framework para la API REST.
2. **MongoDB/Mongoose**: Base de datos principal para almacenamiento persistente.
3. **Redis**: Caché para lecturas frecuentes.
4. **Dotenv**: Manejo de variables de entorno (`.env`).
5. **Nodemon**: Dev dependency para reiniciar el servidor automáticamente en desarrollo.

### 3.2 Inicialización del servidor (`Server`)

* Se define una clase `Server` que:

1. **Conecta Redis**:

```js
this.redisClient = createClient();
await this.redisClient.connect();
```

2. **Conecta MongoDB/Mongoose**:

```js
mongoose.connect(process.env.DB_URL, { dbName: process.env.DB_DATABASE });
```

3. **Aplica middlewares**:

```js
this.app.use(cors());
this.app.use(express.json());
```

4. **Define rutas**, pasando el cliente Redis a los routers:

```js
this.app.use(this.usuariosPath, userRoutes(this.redisClient));
```

> ✅ Nota: Pasar el cliente Redis permite usarlo directamente en los controladores.

---

### 3.3 Uso de Redis en los controladores

#### Lecturas con caché

* **usuariosGet**:

1. Busca datos en Redis:

```js
const cachedUsers = await redisClient.get("usuarios");
```

2. Si existe, devuelve la respuesta desde Redis:

```js
return res.status(200).json(JSON.parse(cachedUsers));
```

3. Si no existe, consulta MongoDB:

```js
const personas = await UserModel.find();
```

4. Guarda la respuesta en Redis por 60 segundos:

```js
await redisClient.setEx("usuarios", 60, JSON.stringify(personas));
```

* **usuarioGet** (similar, pero por usuario individual):

```js
const cachedUser = await redisClient.get(`usuario:${userId}`);
```

#### Escrituras

* **usuariosPost**: Después de crear un usuario en MongoDB, **se elimina la clave caché** de la lista de usuarios:

```js
await redisClient.del("usuarios");
```

* **usuariosPut y usuariosDelete**: No usan Redis directamente, pero idealmente podrías invalidar o actualizar caché.

---

### 3.4 Beneficios de esta implementación

1. **Mejora el rendimiento**: Lecturas frecuentes se responden desde Redis en milisegundos.
2. **Reduce la carga en MongoDB**: Evita consultar la BD para cada petición.
3. **Flexibilidad**: Redis se usa solo donde aporta valor (lecturas), no en cada endpoint.
4. **Escalabilidad**: Permite soportar más usuarios simultáneamente.

---

### 3.5 Flujo completo de la petición GET `/api/usuarios`

1. Cliente hace petición GET `/api/usuarios`.
2. Controlador `usuariosGet` consulta Redis.

   * Si hay datos → devuelve la caché.
   * Si no hay → consulta MongoDB, guarda en Redis y devuelve datos.
3. Cada 60 segundos Redis se actualiza automáticamente en la próxima petición.

> 🟢 Este patrón se llama **Cache Aside** o **Lazy Loading Cache**, muy común en aplicaciones con bases de datos persistentes y caché.

---

### 4. Conclusión

* **Redis** es un potente aliado para mejorar el rendimiento en Node.js/Express.
* Se integra fácilmente usando `@redis/client`.
* Es ideal para lecturas frecuentes o datos temporales.


---

![alt text](image.png)

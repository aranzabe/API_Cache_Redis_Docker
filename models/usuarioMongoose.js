import mongoose from 'mongoose';

const comentarioSchema = new mongoose.Schema({
    comment: { type: String, required: true },
    likes: { type: Number, default: 0 },
    timestamp: { type: Date, default: Date.now }
}, { _id: false }); // _id: false evita que Mongo genere un _id para cada comentario

const userSchema = new mongoose.Schema({
    id: { type: Number, required: true, unique: true },
    nombre: { type: String, required: true },
    edad: { type: Number, required: true },
    tfno: { type: String },
    comentarios: [comentarioSchema] // Array de comentarios dentro del usuario
}, { collection: 'usuarios', versionKey: false });

const UserModel = mongoose.model('User', userSchema);

export default UserModel;
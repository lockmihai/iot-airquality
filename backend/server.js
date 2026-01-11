// 5. server.js - Configurare Fastify
const fastify = require('fastify')({ logger: true });
const { connectDB } = require('./db');
const routes = require('./routes');
const path = require('path');

// Portul serverului
const PORT = 3001;

// Plugin pentru CORS (Cross-Origin Resource Sharing)
// Esențial pentru ca Frontend-ul (React) să poată vorbi cu Backend-ul
fastify.register(require('@fastify/cors'), { 
    origin: true // Permite toate originile (pentru dev)
});

// Plugin pentru a servi fișiere statice (opțional, dacă ai pune build-ul React aici)
fastify.register(require('@fastify/static'), {
    root: path.join(__dirname, '../public'),
    prefix: '/public/',
});

// Funcție de start
const start = async () => {
    try {
        // Conectare la DB înainte de a porni serverul
        const db = await connectDB();
        
        // Decorăm instanța Fastify cu obiectul db pentru a-l accesa în rute
        fastify.decorate('mongo', { db });

        // Înregistrare rute
        fastify.register(routes);

        await fastify.listen({ port: PORT, host: '0.0.0.0' });
        console.log(`🚀 Serverul Fastify rulează la http://localhost:${PORT}`);
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
};

start();
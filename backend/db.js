// 1. db.js - Conexiunea la MongoDB
const { MongoClient } = require('mongodb');

// URL-ul standard pentru MongoDB local
const url = 'mongodb://127.0.0.1:27017';
const dbName = 'calitate_aer_iot';

const client = new MongoClient(url);

/**
 * Funcție asincronă pentru conectarea la baza de date.
 * Folosește pattern-ul Singleton pentru a refolosi conexiunea.
 */
async function connectDB() {
    try {
        await client.connect();
        console.log('✅ Conectat cu succes la serverul MongoDB');
        return client.db(dbName);
    } catch (err) {
        console.error('❌ Eroare la conectarea MongoDB:', err);
        process.exit(1);
    }
}

module.exports = { client, connectDB };
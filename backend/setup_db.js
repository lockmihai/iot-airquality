// 2. setup_db.js - Inițializare Bază de Date și Time Series
const { client, connectDB } = require('./db');

async function setup() {
    const db = await connectDB();

    // 1. Creare Colecție Time Series pentru Măsurători
    // Time Series este optimizat pentru date IoT (scrieri masive, interogări pe timp)
    const collections = await db.listCollections({ name: 'masuratori' }).toArray();
    
    if (collections.length === 0) {
        await db.createCollection('masuratori', {
            timeseries: {
                timeField: 'timestamp',    // Câmpul de timp obligatoriu
                metaField: 'sensor_id',    // Câmpul de grupare (ID senzor)
                granularity: 'seconds'     // Frecvența datelor
            }
        });
        console.log('✅ Colecția Time Series "masuratori" a fost creată.');
    } else {
        console.log('ℹ️ Colecția "masuratori" există deja.');
    }

    // 2. Creare Colecție Normală pentru Senzori (Metadate statice)
    const senzoriColl = db.collection('senzori');
    // Ștergem datele vechi pentru a nu duplica la rulări multiple
    await senzoriColl.deleteMany({}); 

    const senzoriData = [
        { _id: 'S-001', locatie: 'Centru', tip: 'Industrial', activ: true },
        { _id: 'S-002', locatie: 'Parc Central', tip: 'Urban', activ: true },
        { _id: 'S-003', locatie: 'Zona Industriala', tip: 'Industrial', activ: true },
        { _id: 'S-004', locatie: 'Periferie', tip: 'Rezidential', activ: true }
    ];

    await senzoriColl.insertMany(senzoriData);
    console.log('✅ 4 Senzori de test au fost inserați.');

    await client.close();
    process.exit(0);
}

setup();
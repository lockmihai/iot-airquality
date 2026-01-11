// 3. ingestor.js - Simulare Senzori IoT
const { client, connectDB } = require('./db');

// Lista ID-urilor senzorilor definiți în setup
const SENSORS = ['S-001', 'S-002', 'S-003', 'S-004'];
const GAS_TYPES = ['NO2', 'CO', 'SO2', 'O3'];

function getRandomFloat(min, max) {
    return parseFloat((Math.random() * (max - min) + min).toFixed(3));
}

// Funcție pentru a genera un subset random de gaze toxice
// Justifică folosirea $unwind în agregare deoarece array-ul nu e fix
function generateGaze() {
    const numGaze = Math.floor(Math.random() * 3) + 1; // 1 până la 3 gaze
    const gaze = [];
    // Amestecăm tipurile de gaz și luăm primele n
    const shuffled = [...GAS_TYPES].sort(() => 0.5 - Math.random());
    
    for (let i = 0; i < numGaze; i++) {
        gaze.push({
            tip: shuffled[i],
            concentratie: getRandomFloat(0.01, 2.5) // ppm
        });
    }
    return gaze;
}

async function startIngestion() {
    const db = await connectDB();
    const collection = db.collection('masuratori');

    console.log('🚀 Ingestor pornit. Se generează date la fiecare 3 secunde...');

    setInterval(async () => {
        const batch = [];
        const now = new Date(); // Timestamp curent

        // Generăm o citire pentru fiecare senzor
        SENSORS.forEach(sensorId => {
            // Simulăm o probabilitate mică de eroare senzor (5%)
            const isError = Math.random() < 0.05;
            // Simulăm particule PM2.5 (valori mari = risc critic)
            const pm25 = getRandomFloat(5, 150); 

            const document = {
                sensor_id: sensorId,
                timestamp: now,
                temperatura: getRandomFloat(15, 35),
                umiditate: getRandomFloat(30, 80),
                particule: {
                    pm2_5: pm25,
                    pm10: getRandomFloat(10, 200)
                },
                // Array variabil de obiecte
                gaze_toxice: generateGaze(),
                diagnoza: {
                    baterie_mv: Math.floor(Math.random() * (4200 - 3500) + 3500),
                    eroare_senzor: isError
                }
            };
            batch.push(document);
        });

        try {
            // insertMany este mult mai performant pentru Big Data decât insertOne în buclă
            await collection.insertMany(batch);
            console.log(`[${now.toISOString()}] 📥 Inserat batch de ${batch.length} măsurători.`);
        } catch (err) {
            console.error('Eroare la scriere:', err);
        }

    }, 3000); // Rulează la fiecare 3 secunde
}

startIngestion();
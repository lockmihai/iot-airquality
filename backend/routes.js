// 4. routes.js - Definirea Rutelor (Analiză + CRUD Senzori)
async function routes(fastify, options) {
    const db = fastify.mongo.db;
    const masuratoriColl = db.collection('masuratori');
    const senzoriColl = db.collection('senzori');

    // --- ZONA ANALIZĂ BIG DATA (READ ONLY) ---

    fastify.get('/api/analiza-complexa', async (request, reply) => {
        try {
            const pipeline = [
                {
                    $match: {
                        timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
                        "diagnoza.eroare_senzor": false
                    }
                },
                { $unwind: "$gaze_toxice" },
                {
                    $group: {
                        _id: { senzor: "$sensor_id", gaz: "$gaze_toxice.tip" },
                        medie_concentratie: { $avg: "$gaze_toxice.concentratie" },
                        medie_pm2_5: { $avg: "$particule.pm2_5" }
                    }
                },
                {
                    $addFields: {
                        nivel_risc: {
                            $switch: {
                                branches: [
                                    { case: { $gte: ["$medie_pm2_5", 50] }, then: "CRITIC" },
                                    { case: { $gte: ["$medie_pm2_5", 25] }, then: "MODERAT" }
                                ],
                                default: "SCAZUT"
                            }
                        }
                    }
                },
                { $sort: { medie_concentratie: -1 } },
                {
                    $project: {
                        _id: 0,
                        senzor_id: "$_id.senzor",
                        tip_gaz: "$_id.gaz",
                        medie_concentratie: 1,
                        medie_pm2_5: 1,
                        nivel_risc: 1,
                        ultima_actualizare: { $literal: new Date() }
                    }
                }
            ];

            const result = await masuratoriColl.aggregate(pipeline).toArray();
            return { succes: true, count: result.length, data: result };

        } catch (err) {
            fastify.log.error(err);
            return reply.code(500).send({ error: 'Eroare server', detalii: err.message });
        }
    });

    // --- ZONA CRUD SENZORI (Management) ---

    // 1. READ (Citește toți senzorii)
    fastify.get('/api/senzori', async (request, reply) => {
        try {
            const senzori = await senzoriColl.find({}).toArray();
            return { succes: true, data: senzori };
        } catch (err) {
            return reply.code(500).send(err);
        }
    });

    // 2. CREATE (Adaugă senzor nou)
    fastify.post('/api/senzori', async (request, reply) => {
        try {
            const nouSenzor = request.body;
            // Validare simplă
            if (!nouSenzor._id || !nouSenzor.locatie) {
                return reply.code(400).send({ error: "Lipsesc câmpuri obligatorii (_id, locatie)" });
            }
            // Inserare în MongoDB
            await senzoriColl.insertOne(nouSenzor);
            return { succes: true, mesaj: "Senzor adăugat", data: nouSenzor };
        } catch (err) {
            // Eroare duplicat key (E11000)
            if (err.code === 11000) {
                return reply.code(409).send({ error: "Un senzor cu acest ID există deja." });
            }
            return reply.code(500).send(err);
        }
    });

    // 3. UPDATE (Modifică senzor existent)
    fastify.put('/api/senzori/:id', async (request, reply) => {
        try {
            const { id } = request.params;
            const updateData = request.body;
            
            // Nu permitem modificarea _id-ului, îl ștergem din payload dacă există
            delete updateData._id;

            const result = await senzoriColl.updateOne(
                { _id: id },
                { $set: updateData }
            );

            if (result.matchedCount === 0) {
                return reply.code(404).send({ error: "Senzorul nu a fost găsit" });
            }

            return { succes: true, mesaj: "Senzor actualizat" };
        } catch (err) {
            return reply.code(500).send(err);
        }
    });

    // 4. DELETE (Șterge senzor)
    fastify.delete('/api/senzori/:id', async (request, reply) => {
        try {
            const { id } = request.params;
            const result = await senzoriColl.deleteOne({ _id: id });

            if (result.deletedCount === 0) {
                return reply.code(404).send({ error: "Senzorul nu a fost găsit" });
            }

            return { succes: true, mesaj: "Senzor șters cu succes" };
        } catch (err) {
            return reply.code(500).send(err);
        }
    });
}

module.exports = routes;
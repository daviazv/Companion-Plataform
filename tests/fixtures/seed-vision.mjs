// Allow the fake vision model only on an isolated local integration database.
import { MongoClient } from 'mongodb';

const { MONGODB_URI, MONGODB_DB, SMOKE_TEST_INSTANCE, KAFOX_VISION_MODEL, KAFOX_BASE_URL } = process.env;
const mongo = new URL(MONGODB_URI);
if (SMOKE_TEST_INSTANCE !== 'true' || mongo.hostname !== '127.0.0.1' ||
    !/^companion_(ci|vision_test)$/.test(MONGODB_DB) || KAFOX_VISION_MODEL !== 'fixture/vision' ||
    KAFOX_BASE_URL !== 'http://127.0.0.1:3059/v1') {
  throw new Error('Use uma instalação de teste local isolada.');
}
const client = await MongoClient.connect(MONGODB_URI);
try {
  await client.db(MONGODB_DB).collection('ai_model_policy').updateOne({ id: KAFOX_VISION_MODEL }, { $set: {
    enabled: true, verified: true, plans: ['free'], priority: 999,
    input_rate: 0, output_rate: 0,
  } }, { upsert: true });
} finally {
  await client.close();
}

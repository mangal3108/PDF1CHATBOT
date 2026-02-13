require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');

const logFile = 'test_output.txt';

function log(msg) {
    fs.appendFileSync(logFile, msg + '\n');
    console.log(msg);
}

async function testSimple() {
    fs.writeFileSync(logFile, ''); // Clear file
    log("--- START SIMPLE TEST ---");
    const key = process.env.GOOGLE_API_KEY;
    if (!key) {
        log("❌ ERROR: GOOGLE_API_KEY is missing in .env");
        return;
    }

    // Explicitly trim key just in case
    const safeKey = key.trim();
    log(`Key present: ${safeKey.substring(0, 5)}...`);

    const genAI = new GoogleGenerativeAI(safeKey);

    // Models to test based on models.json
    const modelsToTry = [
        "gemini-2.0-flash-001",
        "models/gemini-2.0-flash-001",
        "gemini-pro-latest",
        "models/gemini-pro-latest",
        "gemini-1.5-flash",
        "models/gemini-1.5-flash",
        "gemini-pro",
        "models/gemini-pro"
    ];

    for (const modelName of modelsToTry) {
        log(`\nTesting model: "${modelName}"...`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Say hello");
            const response = await result.response;
            log(`✅ SUCCESS with "${modelName}"`);
            // log(response.text());
            return; // EXIT on first success
        } catch (error) {
            log(`❌ FAILED with "${modelName}"`);
            log(`   Error: ${error.message}`);
        }
    }
    log("--- END SIMPLE TEST ---");
}

testSimple();

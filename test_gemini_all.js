require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const modelsToTest = [
    "gemini-1.5-flash",
    "gemini-1.5-pro",
    "gemini-pro",
    "models/gemini-1.5-flash",
    "models/gemini-pro"
];

async function testModels() {
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

    console.log("--- STARTING MODEL TESTS ---");
    for (const modelName of modelsToTest) {
        console.log(`\nTesting model: "${modelName}"...`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Hello, are you working?");
            const response = await result.response;
            const text = response.text();
            console.log(`✅ SUCCESS with "${modelName}"`);
            // console.log("Response:", text);
        } catch (error) {
            console.log(`❌ FAILED with "${modelName}"`);
            console.log(`   Error: ${error.message}`);
        }
    }
    console.log("\n--- END MODEL TESTS ---");
}

testModels();

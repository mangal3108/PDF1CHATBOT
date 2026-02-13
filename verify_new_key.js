require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function verifyKey() {
    console.log("--- VERIFYING NEW KEY ---");
    const key = process.env.GOOGLE_API_KEY;
    console.log(`Key: ${key.substring(0, 10)}...`);

    const genAI = new GoogleGenerativeAI(key);

    // Test the currently configured model first
    const modelsToTest = [
        "models/gemini-2.0-flash-001",
        "gemini-2.0-flash-001",
        "gemini-1.5-flash",
        "gemini-pro"
    ];

    for (const modelName of modelsToTest) {
        console.log(`\nTesting: ${modelName}`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Test connection. standard reply.");
            const response = await result.response;
            console.log(`✅ SUCCESS with ${modelName}`);
            console.log(`Response: ${response.text()}`);
            return; // Exit on first success to save quota
        } catch (error) {
            console.log(`❌ FAILED with ${modelName}`);
            console.log(`Error: ${error.message}`);
        }
    }
    console.log("--- VERIFICATION COMPLETE ---");
}

verifyKey();

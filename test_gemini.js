require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listModels() {
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-pro" }); // Just to initialize
        // Actually, listing models requires a different call if supported, 
        // but the library doesn't have a direct 'listModels' in the main class easily accessible in all versions.
        // Let's try a direct fetch if possible, or just try a simple generation to prompt a better error.

        // Better approach: use the API to list models if possible, but the SDK might not expose it simply.
        // Let's rely on the error message from a known invalid model to list valid ones, 
        // OR try a specific known legacy model like 'gemini-pro' again with a simple prompt to see the FULL error.

        console.log("Testing gemini-pro...");
        const result = await model.generateContent("Test");
        console.log("Success using gemini-pro");
        console.log(result.response.text());
    } catch (error) {
        console.error("Error:", error.message);
        if (error.response) {
            console.error("Response:", JSON.stringify(error.response, null, 2));
        }
    }
}

listModels();

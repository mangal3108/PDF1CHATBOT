process.on('uncaughtException', (err) => {
    console.log('UNCAUGHT EXCEPTION:', err);
    console.error('UNCAUGHT EXCEPTION:', err);
});
process.on('unhandledRejection', (reason, p) => {
    console.log('UNHANDLED REJECTION:', reason);
    console.error('UNHANDLED REJECTION:', reason);
});
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { OpenAI } = require('openai');

// Load configuration
let config = {
    port: 5000,
    mongoUri: 'mongodb://127.0.0.1:27017/pdfchatbot',
    uploadsDir: 'uploads',
    databaseFile: 'database.json'
};

try {
    const configFile = fs.readFileSync(path.join(__dirname, 'embedded.config.json'), 'utf8');
    const embeddedConfig = JSON.parse(configFile);
    config = { ...config, ...embeddedConfig };
} catch (error) {
    console.log('Using default configuration or environment variables');
}

// Environment variables override config
const PORT = process.env.PORT || config.port;
const MONGO_URI = process.env.MONGO_URI || config.mongoUri;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || config.openaiApiKey;
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || config.googleApiKey;

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    console.log(`[REQUEST] ${req.method} ${req.url}`);
    next();
});

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, config.uploadsDir);
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// JSON Database Fallback
const dbFile = path.join(__dirname, config.databaseFile);
let useJsonDb = false;

// Initialize JSON DB if missing
if (!fs.existsSync(dbFile)) {
    fs.writeFileSync(dbFile, JSON.stringify({ pdfs: [], chats: [] }, null, 2));
}

// MongoDB Connection with Fallback
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB connected'))
    .catch(err => {
        console.warn('⚠️ MongoDB connection failed, switching to JSON fallback storage');
        console.error('Error:', err.message);
        useJsonDb = true;
    });

// Storage Helper
const db = {
    savePdfMetadata: async (metadata) => {
        if (useJsonDb) {
            const data = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
            data.pdfs.push({ ...metadata, _id: Date.now().toString() });
            fs.writeFileSync(dbFile, JSON.stringify(data, null, 2));
            return metadata;
        } else {
            return metadata;
        }
    }
};

// Multer Setup
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed'));
        }
    }
});

// AI Configuration
// AI Configuration
const useOpenAI = process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes('your_openai_api_key');
const useGoogleAI = !useOpenAI && process.env.GOOGLE_API_KEY && process.env.GOOGLE_API_KEY !== 'YOUR_GEMINI_KEY_HERE';

if (!useGoogleAI && !useOpenAI) {
    console.warn('⚠️ WARNING: No valid API key found. Please set OPENAI_API_KEY or GOOGLE_API_KEY');
}

console.log(`🤖 Using AI Service: ${useOpenAI ? 'OpenAI' : (useGoogleAI ? 'Google Gemini' : 'None')}`);

let genAI, openai;
if (useGoogleAI) {
    genAI = new GoogleGenerativeAI(GOOGLE_API_KEY);
}
if (useOpenAI) {
    openai = new OpenAI({ apiKey: OPENAI_API_KEY });
}

let pdfContent = '';
let currentFileName = '';

// ==========================================
// API Routes (Defined BEFORE static files)
// ==========================================

// 1. Upload PDF
app.post('/api/upload', (req, res) => {
    upload.single('pdf')(req, res, async (err) => {
        if (err instanceof multer.MulterError) {
            return res.status(400).json({ error: err.message });
        } else if (err) {
            return res.status(400).json({ error: err.message });
        }

        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        try {
            const filePath = req.file.path;
            console.log(`📄 Processing file: ${filePath}`);

            const dataBuffer = fs.readFileSync(filePath);
            const parser = new PDFParse({ data: dataBuffer });
            const result = await parser.getText();
            await parser.destroy();

            pdfContent = result.text;
            currentFileName = req.file.filename;

            await db.savePdfMetadata({
                filename: req.file.filename,
                originalName: req.file.originalname,
                pages: result.total,
                textLength: pdfContent.length,
                uploadDate: new Date()
            });

            console.log(`✅ PDF processed: ${req.file.filename}`);

            res.json({
                message: 'PDF processed successfully',
                filename: req.file.filename,
                pages: result.total
            });
        } catch (error) {
            console.error('❌ Error processing PDF:', error);
            res.status(500).json({ error: 'Failed to process PDF: ' + error.message });
        }
    });
});

// 2. Chat Endpoint
app.post('/api/chat', async (req, res) => {
    const { question } = req.body;

    if (!question) return res.status(400).json({ error: 'Question is required' });
    if (!pdfContent) return res.status(400).json({ error: 'No PDF uploaded yet' });

    try {
        let answer;

        if (useGoogleAI) {
            console.log('🤖 Using Gemini Model: models/gemini-2.5-flash');
            const model = genAI.getGenerativeModel({ model: "models/gemini-2.5-flash" });
            const prompt = `Based on the following PDF content, answer the question. If answer not found, say so.\n\nPDF Content:\n${pdfContent.substring(0, 30000)}\n\nQuestion: ${question}`;
            const result = await model.generateContent(prompt);
            answer = result.response.text();
        } else if (useOpenAI) {
            const completion = await openai.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [
                    { role: "system", content: "You are a helpful assistant answering based on the PDF content." },
                    { role: "user", content: `PDF Content:\n${pdfContent.substring(0, 15000)}\n\nQuestion: ${question}` }
                ],
                temperature: 0.7,
            });
            answer = completion.choices[0].message.content;
        } else {
            return res.status(500).json({ error: 'No AI service configured' });
        }

        res.json({ answer });
    } catch (error) {
        // Extract specific error message
        let errorMessage = error.message;
        if (error.error && error.error.message) {
            errorMessage = error.error.message;
        } else if (error.response && error.response.data && error.response.data.error) {
            errorMessage = typeof error.response.data.error === 'object'
                ? error.response.data.error.message
                : error.response.data.error;
        }

        console.error(`🔴 AI Service Reason: ${errorMessage}`);
        // console.error('❌ Full Error Details:', error); // Commented out to reduce noise

        res.status(500).json({ error: 'AI Error: ' + errorMessage });
    }
});

// 3. Health Check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        storage: useJsonDb ? 'json' : 'mongodb',
        aiService: useGoogleAI ? 'Google Gemini' : (useOpenAI ? 'OpenAI' : 'None'),
        pdfLoaded: !!pdfContent
    });
});

// ==========================================
// Static Files & Catch-all (Defined AFTER API)
// ==========================================

// Serve static assets from dist/assets folder
const assetsPath = path.join(__dirname, 'dist', 'assets');
if (fs.existsSync(assetsPath)) {
    console.log(`📂 Serving assets from: ${assetsPath}`);
    app.use('/assets', express.static(assetsPath));
} else {
    console.warn(`⚠️ Assets folder not found at: ${assetsPath}`);
}

// Serve index.html for root path
app.get('/', (req, res) => {
    const indexPath = path.join(__dirname, 'dist', 'index.html');
    if (fs.existsSync(indexPath)) {
        try {
            const html = fs.readFileSync(indexPath, 'utf8');
            res.send(html);
        } catch (err) {
            console.error('Error reading index.html:', err);
            res.status(500).send('Error loading frontend');
        }
    } else {
        res.status(404).send('Frontend build not found. Please run build.');
    }
});

// SPA Fallback & 404 Handler
app.use((req, res, next) => {
    // API 404s should return JSON
    if (req.originalUrl.startsWith('/api')) {
        return res.status(404).json({ error: 'API endpoint not found' });
    }

    // Serve index.html for SPA (frontend routing)
    const indexPath = path.join(__dirname, 'dist', 'index.html');
    if (fs.existsSync(indexPath)) {
        try {
            const html = fs.readFileSync(indexPath, 'utf8');
            res.send(html);
        } catch (err) {
            console.error('Error reading index.html:', err);
            res.status(500).send('Error loading frontend');
        }
    } else {
        res.status(404).send('Frontend build not found. Please run build.');
    }
});

// Error Handling
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err);
    res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(PORT, () => {
    console.log(`🚀 Single Runtime App running on http://localhost:${PORT}`);
    console.log(`📂 Uploads: ${uploadDir}`);
    console.log(`💾 Database: ${useJsonDb ? 'JSON (database.json)' : 'MongoDB'}`);
    console.log(`🕒 Started at: ${new Date().toISOString()}`);
});

// server.js - Updated with Caching Feature

// 1. MODULE IMPORTS (All require statements together)
// ------------------------------------------------
require('dotenv').config();
const path = require('path'); // For handling file paths
const express = require('express'); // Web server framework
const morgan = require('morgan'); // HTTP request logger
const NodeCache = require('node-cache'); // In-memory caching
const { GoogleGenerativeAI } = require('@google/generative-ai'); // Google Gemini AI SDK

// 2. INITIALIZATION & CONFIGURATION
// ------------------------------------------------
const app = express();
const appCache = new NodeCache({ stdTTL: 300 }); // **UPDATE** Cache data for 5 minutes
const PORT = process.env.PORT || 3000;

// Initialize Google Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

// 3. MIDDLEWARE SETUP
// ------------------------------------------------
app.use(express.json()); // To parse JSON bodies
app.use(express.urlencoded({ extended: true })); // To parse URL-encoded bodies
app.use(morgan('dev')); // Log HTTP requests to the console

// 4. ROUTES
// ------------------------------------------------

// Route to serve the frontend chat application (index.html)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Route for handling AI smart replies with Caching
app.post('/api/smart-reply', async (req, res) => {
    const { userQuery } = req.body;

    if (!userQuery) {
        return res.status(400).json({ error: 'userQuery is required.' });
    }

    // **NYA** - Caching logic shuru
    const cacheKey = userQuery.toLowerCase().trim();

    if (appCache.has(cacheKey)) {
        console.log(`⚡️ Serving from CACHE: "${userQuery}"`);
        const cachedReply = appCache.get(cacheKey);
        return res.status(200).json({
            userInput: userQuery,
            smartReply: cachedReply
        });
    }
    // **NYA** - Caching logic khatam

    try {
        console.log(`🧠 Querying AI for: "${userQuery}"`);
        const result = await model.generateContent(userQuery);
        const response = result.response;
        const reply = response.text();

        // **NYA** - Naye jawaab ko cache mein save karna
        appCache.set(cacheKey, reply);

        res.status(200).json({
            userInput: userQuery,
            smartReply: reply
        });

    } catch (error) {
        console.error('🔴 Gemini AI Error:', error);
        res.status(500).json({
            error: 'Sorry, an error occurred with the AI provider.'
        });
    }
});

// Example route for demonstrating caching
app.get('/api/data', (req, res) => {
    const cacheKey = 'all-products';
    if (appCache.has(cacheKey)) {
        console.log('⚡️ Serving from CACHE');
        return res.status(200).json(appCache.get(cacheKey));
    }
    
    console.log('🐌 Serving from DATABASE (Simulated)');
    const freshData = {
        source: 'Database',
        products: [{ id: 1, name: 'Premium Widget' }],
        retrievedAt: new Date().toISOString()
    };
    appCache.set(cacheKey, freshData);
    res.status(200).json(freshData);
});


// 5. ERROR HANDLING
// ------------------------------------------------
app.use((req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    error.status = 404;
    next(error);
});

app.use((error, req, res, next) => {
    res.status(error.status || 500);
    res.json({ error: { message: error.message } });
});

// 6. START THE SERVER
// ------------------------------------------------
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
    console.log('✨ Caching feature is now active!');
});

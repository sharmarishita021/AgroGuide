const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config(); // Loads variables from .env
const { GoogleGenAI } = require('@google/genai');

const app = express();
app.use(cors()); // Allows your React app to talk to this server
app.use(express.json());

// --- DEBUGGING CHECK ---
if (!process.env.GEMINI_API_KEY) {
    console.error("❌ ERROR: GEMINI_API_KEY is missing from your .env file!");
} else {
    console.log("✅ API Key loaded successfully.");
}
// -----------------------

// Initialize the new Google Gen AI SDK
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// ==========================================
// ROUTE 1: AI Diagnostics
// ==========================================
app.post('/api/analyze', async (req, res) => {
    try {
        const { crop, symptoms, fertilizerHistory, pesticideHistory, organicFertilizer, lastDate } = req.body;

        const prompt = `
            You are an expert agricultural scientist. Analyze the following field data:
            
            Crop: ${crop}
            Symptoms: ${symptoms.join(', ')}
            Organic Fertilizer Used: ${organicFertilizer}
            Last Application Date: ${lastDate}
            Fertilizer History: ${JSON.stringify(fertilizerHistory)}
            Pesticide History: ${JSON.stringify(pesticideHistory)}

            Based on this, provide a diagnosis and balanced N-P-K nutrient dosages.
            Return ONLY a valid JSON object with the exact following structure, no extra text:
            {
                "diagnosis": "Brief explanation of the likely issues.",
                "recommendedN": "Recommended Nitrogen dosage",
                "recommendedP": "Recommended Phosphorus dosage",
                "recommendedK": "Recommended Potassium dosage",
                "additionalAdvice": "Any organic matter or soil pH advice"
            }
        `;

        // Call the model using the new SDK syntax
        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite', // Current free-tier model
            contents: prompt,
            config: {
                responseMimeType: "application/json", // Forces JSON output
            }
        });

        // Parse the JSON string returned by Gemini
        const resultData = JSON.parse(response.text);
        res.json(resultData);

    } catch (error) {
        console.error("Error calling Gemini:", error);
        res.status(500).json({ error: "Failed to analyze crop data." });
    }
});

// ==========================================
// ROUTE 2: Submit Consultation Request
// ==========================================
app.post('/api/consultation', (req, res) => {
    try {
        const formData = req.body;
        
        // Add a timestamp and unique ID to the submission
        const submission = {
            id: 'REQ-' + Date.now(),
            submittedAt: new Date().toISOString(),
            ...formData
        };

        // Define where to save the data
        const filePath = path.join(__dirname, 'consultations.json');

        // Read existing data (if file exists)
        let existingData = [];
        if (fs.existsSync(filePath)) {
            const fileContent = fs.readFileSync(filePath, 'utf8');
            existingData = fileContent ? JSON.parse(fileContent) : [];
        }

        // Add new submission and save back to file
        existingData.push(submission);
        fs.writeFileSync(filePath, JSON.stringify(existingData, null, 2));

        console.log(`✅ Consultation saved to file! Total requests: ${existingData.length}`);

        // Send success response back to React
        res.status(200).json({ 
            success: true, 
            message: 'Consultation request received successfully!' 
        });

    } catch (error) {
        console.error("❌ Error saving consultation:", error);
        res.status(500).json({ success: false, error: "Failed to save request." });
    }
});

// ==========================================
// ROUTE 3: View All Consultations (For Admin/Demo)
// ==========================================
app.get('/api/consultations', (req, res) => {
    const filePath = path.join(__dirname, 'consultations.json');
    if (fs.existsSync(filePath)) {
        const fileContent = fs.readFileSync(filePath, 'utf8');
        res.json(JSON.parse(fileContent));
    } else {
        res.json([]); // Return empty array if no file exists yet
    }
});

// ==========================================
// START SERVER
// ==========================================
const PORT = 3000;
app.listen(PORT, () => console.log(`🚀 Backend server running on http://localhost:${PORT}`));
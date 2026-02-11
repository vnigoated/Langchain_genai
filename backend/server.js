import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import { ChatGroq } from "@langchain/groq";
import { RunnableSequence, RunnableLambda } from "@langchain/core/runnables";
import { PromptTemplate } from "@langchain/core/prompts";
import { JsonOutputParser } from "@langchain/core/output_parsers";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// LangChain Model
const model = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: "llama-3.3-70b-versatile",
    temperature: 0.2
});

// Step 1: Winston AI Check
const checkWinston = new RunnableLambda({
    func: async ({ text, apiKey, question }) => {
        try {
            const [aiRes, plagRes] = await Promise.all([
                axios.post("https://api.gowinston.ai/v2/ai-content-detection",
                    { text, language: "en", sentences: false },
                    { headers: { "Authorization": `Bearer ${apiKey}` } }
                ),
                axios.post("https://api.gowinston.ai/v2/plagiarism",
                    { text },
                    { headers: { "Authorization": `Bearer ${apiKey}` } }
                )
            ]);

            const aiData = aiRes.data;
            const aiScore = (aiData.human_score !== undefined) ? (100 - aiData.human_score) : (100 - (aiData.score || 0));
            const sources = plagRes.data.results?.sources || plagRes.data.sources || [];

            return {
                isAiGenerated: aiScore > 75,
                aiScore,
                sources,
                details: `AI Score: ${aiScore}%. Sources: ${sources.length}`,
                originalText: text,
                question
            };
        } catch (e) {
            console.error("Winston Error Status:", e.response?.status);
            console.error("Winston Error Details:", JSON.stringify(e.response?.data, null, 2));
            // Fallback to human if error (allows testing without credits)
            return {
                isAiGenerated: false,
                aiScore: 0,
                sources: [],
                details: "Winston Check Failed (Skipped)",
                originalText: text,
                question
            };
        }
    }
});

// Step 2: Conditional Evaluation
const conditionalEval = new RunnableLambda({
    func: async (input) => {
        if (input.isAiGenerated) {
            return {
                plagiarism: { isAiGenerated: true, score: input.aiScore, details: input.details, sources: input.sources },
                content: { score: 0, feedback: "Rejected: High probability of AI content.", strengths: [], improvements: [] }
            };
        }

        const parser = new JsonOutputParser();
        const chain = PromptTemplate.fromTemplate(`
            Evaluate the student answer{question_context}.
            Answer: "{text}"
            Grade on Relevance, Accuracy, Depth.
            Return JSON with score, feedback, strengths, improvements.
            {format_instructions}
        `).pipe(model).pipe(parser);

        const contentResult = await chain.invoke({
            text: input.originalText,
            question_context: input.question ? ` to: "${input.question}"` : "",
            format_instructions: parser.getFormatInstructions()
        });

        return {
            plagiarism: { isAiGenerated: false, score: input.aiScore, details: input.details, sources: input.sources },
            content: contentResult
        };
    }
});

const fullChain = RunnableSequence.from([checkWinston, conditionalEval]);

app.post('/api/evaluate', async (req, res) => {
    try {
        const result = await fullChain.invoke({
            text: req.body.text,
            question: req.body.question,
            apiKey: process.env.WINSTON_AI_API_KEY
        });
        res.json(result);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.listen(port, () => console.log(`Backend running on port ${port}`));

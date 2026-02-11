import { NextResponse } from "next/server";
import { evaluateSubmission } from "@/lib/ai";

export async function POST(request: Request) {
    try {
        const { text, question } = await request.json();

        if (!text) {
            return NextResponse.json(
                { error: "Text is required for evaluation." },
                { status: 400 }
            );
        }

        const result = await evaluateSubmission(text, question);

        return NextResponse.json(result);
    } catch (error) {
        console.error("Evaluation API Error:", error);
        return NextResponse.json(
            { error: "Failed to process evaluation." },
            { status: 500 }
        );
    }
}

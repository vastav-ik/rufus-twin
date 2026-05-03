import { NextResponse } from "next/server";
import { Pinecone } from "@pinecone-database/pinecone";
import { HfInference } from "@huggingface/inference";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY as string });
const hf = new HfInference(process.env.HF_TOKEN);

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    const latestMessage = messages[messages.length - 1].content;

    const queryVector = await hf.featureExtraction({
      model: "sentence-transformers/all-MiniLM-L6-v2",
      inputs: latestMessage,
      provider: "hf-inference",
    });

    const index = pc.index("rufus-twin");

    const searchResults = await index.query({
      vector: queryVector as number[],
      topK: 3,
      includeMetadata: true,
    });

    const contextDocs = searchResults.matches
      .map((match) => match.metadata?.text)
      .filter(Boolean)
      .join("\n\n---\n\n");

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: `You are Amazon Rufus Twin, a specialized shopping assistant. 
          
          GUIDELINES:
          - Use the provided context to answer the user's question accurately.
          - Context: ${contextDocs || "No specific product data found in vector database."}
          - If the context doesn't contain the specific answer, use your general knowledge but clearly state that you are relying on general info rather than specific customer reviews.
          - ALWAYS conclude your response with a "Rufus Logic:" section explaining which specific customer sentiments or product details led to your answer.`,
        },
        ...messages,
      ],
      model: "llama-3.3-70b-versatile", // Updated 2026 production model
      temperature: 0.7,
      max_tokens: 1024,
      stream: false,
    });

    const responseContent =
      chatCompletion.choices[0]?.message?.content ||
      "I'm having trouble analyzing the product data right now.";

    return NextResponse.json({
      content: responseContent,
    });
  } catch (error: any) {
    console.error("Chat Route Error:", error);

    return NextResponse.json(
      {
        error:
          error.message ||
          "An unexpected error occurred during chat processing.",
      },
      { status: 500 },
    );
  }
}

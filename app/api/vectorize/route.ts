import { NextResponse } from "next/server";
import { Pinecone } from "@pinecone-database/pinecone";
import { HfInference } from "@huggingface/inference";

const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY as string });
const hf = new HfInference(process.env.HF_TOKEN);

export async function POST(req: Request) {
  try {
    const { title, price, reviews, asin } = await req.json();

    const reviewSummary = reviews
      .map((r: any) => `Comment: ${r.comment || r.review_comment}`)
      .join(" | ");

    const contextString = `Product: ${title} | Price: ${price} | Feedback: ${reviewSummary}`;

    const embedding = await hf.featureExtraction({
      model: "sentence-transformers/all-MiniLM-L6-v2",
      inputs: contextString,
      provider: "hf-inference",
    });

    const index = pc.index("rufus-twin");

    await index.upsert({
      records: [
        {
          id: asin,
          values: embedding as number[],
          metadata: {
            title,
            price,
            text: contextString,
          },
        },
      ],
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Vectorize Error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}

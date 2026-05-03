import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { asin } = await req.json();

    if (!asin) {
      return NextResponse.json(
        { success: false, error: "ASIN is required" },
        { status: 400 },
      );
    }

    const url = `https://real-time-amazon-data.p.rapidapi.com/product-details?asin=${asin}&country=US`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "x-rapidapi-key": process.env.RAPIDAPI_KEY as string,
        "x-rapidapi-host": "real-time-amazon-data.p.rapidapi.com",
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { success: false, error: `RapidAPI Error: ${response.status}` },
        { status: response.status },
      );
    }

    const json = await response.json();

    if (json.status !== "OK") {
      return NextResponse.json(
        { success: false, error: "Amazon API returned non-OK status" },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true, data: json.data });
  } catch (error: any) {
    console.error("Scraping Error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}

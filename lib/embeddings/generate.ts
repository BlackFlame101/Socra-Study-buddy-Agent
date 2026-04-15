import { GoogleGenerativeAI } from "@google/generative-ai"

const MODEL = "gemini-embedding-001"
const BATCH_SIZE = 100

let genAI: GoogleGenerativeAI | null = null

function getClient(): GoogleGenerativeAI {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY is not set. Add it to .env.local to enable embeddings."
      )
    }
    genAI = new GoogleGenerativeAI(apiKey)
  }
  return genAI
}

export async function generateEmbeddings(
  texts: string[]
): Promise<number[][]> {
  const client = getClient()
  const model = client.getGenerativeModel({ model: MODEL })
  const embeddings: number[][] = []

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE)

    const result = await model.batchEmbedContents({
      requests: batch.map((text) => ({
        content: { role: "user", parts: [{ text }] },
        outputDimensionality: 768,
      })),
    })

    for (const item of result.embeddings) {
      embeddings.push(item.values)
    }
  }

  return embeddings
}

export async function generateSingleEmbedding(
  text: string
): Promise<number[]> {
  const [embedding] = await generateEmbeddings([text])
  return embedding
}

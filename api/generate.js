export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { desc, category, audience, tone } = req.body;

  if (!desc || !desc.trim()) {
    return res.status(400).json({ error: 'Product description is required' });
  }

  const toneGuides = {
    warm: "warm, friendly, and simple — like a handwritten note from the maker",
    minimalist: "minimalist and clean — short sentences, no fluff, calm and understated",
    whimsical: "whimsical and playful — light humor, delightful details, a bit of personality",
    luxury: "elevated and refined — polished language that signals quality and craftsmanship, without sounding stiff"
  };

  const prompt = `You are an Etsy SEO expert. Given a product description, generate a listing.

Product description: ${desc}
Category: ${category || "not specified"}
Target audience / occasion: ${audience || "not specified"}
Description tone: ${toneGuides[tone] || toneGuides.warm}

Respond with ONLY valid JSON, no markdown formatting, no code fences, no preamble. Use exactly this shape:
{
  "title": "an SEO-optimized Etsy title, under 140 characters, front-loaded with the most important search terms, readable and not keyword-stuffed",
  "tags": ["exactly 13 tags", "each under 20 characters", "mix of broad and specific search terms buyers actually use", "no duplicate words across tags where avoidable"],
  "description": "a 3-4 paragraph Etsy product description written in the tone specified above: hook first line, then details/materials/dimensions, then care or shipping notes if relevant, then a closing line matching the tone. Plain text, no markdown."
}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      console.error('Gemini API error:', errText);
      return res.status(502).json({ error: 'Failed to generate listing' });
    }

    const data = await response.json();
    const rawText = data.candidates[0].content.parts[0].text.trim();
    const cleaned = rawText.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    // Track usage — free, no signup needed. Increments a counter each successful generation.
    fetch("https://api.countapi.xyz/hit/tagwright-app/generations").catch(() => {});

    return res.status(200).json(parsed);
  } catch (err) {
    console.error('Server error:', err);
    return res.status(500).json({ error: 'Something went wrong' });
  }
}

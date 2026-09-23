const HF_EMBEDDING_API =
  "https://router.huggingface.co/hf-inference/models/sentence-transformers/all-MiniLM-L6-v2/pipeline/feature-extraction";

function buildDescriptionFromTags(rawTags = []) {
  console.log("Building description from tags:", rawTags);
  const tags = rawTags
    .map((t) => String(t).toLowerCase().trim())
    .filter(Boolean);

  const colors = [
    "red",
    "blue",
    "black",
    "white",
    "green",
    "yellow",
    "pink",
    "grey",
    "brown",
    "purple",
  ];
  const types = [
    "shirt",
    "pants",
    "jeans",
    "jacket",
    "hoodie",
    "dress",
    "skirt",
    "shorts",
    "coat",
  ];
  const styles = [
    "formal",
    "casual",
    "sport",
    "party",
    "vintage",
    "street",
    "business",
  ];
  const materials = [
    "cotton",
    "denim",
    "leather",
    "wool",
    "silk",
    "linen",
    "polyester",
  ];

  const found = {
    style: tags.find((t) => styles.includes(t)),
    color: tags.find((t) => colors.includes(t)),
    material: tags.find((t) => materials.includes(t)),
    type: tags.find((t) => types.includes(t)),
  };
  // console.log("Extracted attributes from tags:", found);

  const parts = [];
  if (found.style) parts.push(found.style);
  if (found.color) parts.push(found.color);
  if (found.material) parts.push(found.material);
  if (found.type) parts.push(found.type);

  const main = parts.length
    ? `A ${parts.join(" ")} item`
    : "A stylish clothing item";
  const suffix = found.type
    ? "suitable for various occasions."
    : "great for everyday wear.";

  return `${main} ${suffix}`.replace(/\s+/g, " ").trim();
}




//todo: descriptiosn is coming out to be null, which is resulting in empty embedding. need to fix the prompt or the parsing logic. also add retries with backoff for the api call, and maybe a fallback simple description if all attempts fail.

async function generateSemanticDescription(tags, upload = true) {
  const OPENROUTER_API = "https://openrouter.ai/api/v1/chat/completions";
  const OPENROUTER_TOKEN = process.env.OPENROUTER_TOKEN;
  // console.log(upload);

  let prompt;
  let promptForStructuredData;
  if (upload) {
    const tagList = Array.isArray(tags) ? tags.join(", ") : tags;
    prompt = `Based on these tags: ${tagList}

Generate a general, straightforward name and a brief description for this clothing item. Keep the name simple and based only on the tags provided, without making assumptions or adding extra details.

Format your response as:
Name: [general name]
Description: [brief description]`;
  } else {
    console.log(
      "Generating description for recommendation query with tags:",
      tags,
    );
    prompt = `Convert this outfit request into a rich description for semantic search.

User: "${tags}"

Write 1-2 sentences describing the ideal outfit. Include style, occasion, and vibe. Be specific and natural.

Example:
Input: "cool casual outfit for hanging with friends"
Output: "Cool casual outfit for hanging out with friends - relaxed, trendy streetwear perfect for a fun day"`;

      promptForStructuredData = `You are a strict JSON extraction function.

Your job is to map the user query directly into a JSON object.

🚨 RULES:
- Do NOT explain anything
- Do NOT think step-by-step
- Do NOT justify answers
- Do NOT include reasoning
- Output ONLY valid JSON
- If you output anything else, it is invalid

You MUST choose values ONLY from these options:

occasion:
wedding | casual | gym | office | party | date | travel | university | unknown

formality:
casual | smart-casual | semi-formal | formal | unknown

season:
summer | winter | spring | autumn | unknown

weather:
hot | cold | rainy | mild | unknown

style:
streetwear | minimal | sporty | traditional | casual | unknown

User query:
"${tags}"

Output format (STRICT):
{
  "occasion": "",
  "formality": "",
  "season": "",
  "weather": "",
  "clothing_preferences": [],
  "color_preferences": [],
  "style": ""
}`
  }

  console.log(prompt);

let content = null;
let attempt = 1;
const MAX_RETRIES = 4;

while (attempt <= MAX_RETRIES && !content) {
  
  try {
    console.log(`Attempt ${attempt}`);
    
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    
    const response = await fetch(OPENROUTER_API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENROUTER_TOKEN}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://your-app.com",
        "X-Title": "Wardrobe AI",
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b:free",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 100,
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeout);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`HTTP ${response.status}: ${error}`);
    }

    const data = await response.json();
    
    
    if (data.error) {
      throw new Error(data.error.message);
    }
    
    if (!data.choices?.[0]?.message?.content) {
      throw new Error("Empty response");
    }

    content = data.choices[0].message.content.trim();
   
    if (upload) {
      // Parse name and description
      const nameMatch = content.match(/\*?\*?\s*Name\s*:\s*\*?\*?\s*(.+?)\s*(?:\n|$)/i);
      const descMatch = content.match(/\*?\*?\s*Description\s*:\s*\*?\*?\s*([\s\S]+?)(?:$)/i);

      const name = nameMatch ? nameMatch[1].trim() : "Unnamed Item";
      const description = descMatch ? descMatch[1].trim() : "";
      return { name, description };
    } else {
      // return content;
    }

  } catch (error) {
    console.error(`Attempt ${attempt} failed:`, error.message);
    
    if (attempt < MAX_RETRIES) {
      const delay = attempt * 2000;
     
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    
    attempt++;
  }
}

attempt = 1
content2 = null;
const MODELS = [
  "openai/gpt-oss-120b:free",                        // fallback 1
];

for (const model of MODELS) {
  attempt = 1;
  while (attempt <= MAX_RETRIES && !content2) {
    
    try {
      console.log(`Attempt ${attempt}`);
      
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    
    const response = await fetch(OPENROUTER_API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENROUTER_TOKEN}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://your-app.com",
        "X-Title": "Wardrobe AI",
      },
      body: JSON.stringify({
  model: model,
  messages: [
    {
      role: "system",
      content: `You are a strict JSON extraction function.

Your job is to map the user query directly into a JSON object.

🚨 RULES:
- Do NOT explain anything
- Do NOT think step-by-step
- Do NOT justify answers
- Do NOT include reasoning
- Output ONLY valid JSON
- If you output anything else, it is invalid

You MUST choose values ONLY from these options:

occasion:
wedding | casual | gym | office | party | date | travel | university | unknown

formality:
casual | smart-casual | semi-formal | formal | unknown

season:
summer | winter | spring | autumn | unknown

weather:
hot | cold | rainy | mild | unknown

style:
streetwear | minimal | sporty | traditional | casual | unknown

User query:
"${tags}"

Output format (STRICT):
{
  "occasion": "",
  "formality": "",
  "season": "",
  "weather": "",
  "clothing_preferences": [],
  "color_preferences": [],
  "style": ""
}`
    },
    {
      role: "user",
      content: tags // just the raw query, nothing else
    }
  ],
  temperature: 0.1,  // lower = more deterministic
  max_tokens: 120,
  response_format: { type: "json_object" },
  stop: ["\n\n"]
}),
      signal: controller.signal
    });
    
    clearTimeout(timeout);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`HTTP ${response.status}: ${error}`);
    }

    const data = await response.json();
    console.log("Structured data ai response is this:", data.choices[0].message);
    console.log("model: ", model);
    
    
    if (data.error) {
      throw new Error(data.error.message);
    }
    
    if (!data.choices?.[0]?.message?.content) {
      throw new Error("Empty response");
    }

    content2 = data.choices[0].message.content.trim();
    console.log("Generated structured content:", content);
    const res = {
      structuredData: content2,
      description: content
    }
    return res;
  } catch (error) {
    console.error(`Attempt ${attempt} failed:`, error.message);
    
    if (attempt < MAX_RETRIES) {
      const delay = attempt * 2000;
      console.log(`Waiting ${delay}ms before retry...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    
    attempt++;
  }
}
}

  // try {
  //   const response = await fetch(OPENROUTER_API, {
  //     method: "POST",
  //     headers: {
  //       Authorization: `Bearer ${OPENROUTER_TOKEN}`,
  //       "Content-Type": "application/json",
  //       "HTTP-Referer": "https://your-app.com",
  //       "X-Title": "Wardrobe AI",
  //     },
  //     body: JSON.stringify({
  //       model: "nvidia/nemotron-3-super-120b-a12b:free", 
  //       messages: [
  //         {
  //           role: "user",
  //           content: prompt,
  //         },
  //       ],
  //       temperature: 0.7, 
  //       max_tokens: 150, 
  //     }),
  //   });

  //   if (!response.ok) {
  //     throw new Error(`OpenRouter error: ${response.status}`);
  //   }

  //   const data = await response.json();
  //   console.log("OpenRouter response:", data);
  //   console.log(data.choices[0].message);
  //   const content = data.choices[0].message.content.trim();
  //   console.log("Generated content from OpenRouter:", content);

  //   if (upload) {
  //     // Parse name and description
  //     const nameMatch = content.match(/Name:\s*(.*?)\s*Description:/i);
  //     const descMatch = content.match(/Description:\s*(.+)/i);

  //     const name = nameMatch ? nameMatch[1].trim() : "Unnamed Item";
  //     const description = descMatch ? descMatch[1].trim() : "";
  //     return { name, description };
  //   } else {
  //     return content;
  //   }
  // } catch (error) {
  //   console.error("Failed to generate description:", error);
  //   // Fallback to simple concatenation
  //   return `A ${descriptiveTags.join(" ")} ${subCategory || mainCategory}`;
  // }
}

async function fetchEmbedding(text) {
  try {
    const hfToken = process.env.HF_API_KEY || "";
    const headers = {
      "Content-Type": "application/json",
    };
    if (hfToken) {
      headers.Authorization = `Bearer ${hfToken}`;
    }

    console.log("Calling HuggingFace embedding API with headers:", headers);
    const response = await fetch(HF_EMBEDDING_API, {
      method: "POST",
      headers,
      body: JSON.stringify({ inputs: [text] }),
    });
    console.log("HuggingFace embedding API response status:", response.status);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HF embed error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("Unexpected HF embedding response format");
    }

    const flat = data.flat(2);
    let embedding = flat.slice(0, 384);

    if (embedding.length < 384) {
      embedding = [...embedding, ...Array(384 - embedding.length).fill(0.0)];
    }

    return embedding;
  } catch (err) {
    console.warn("HuggingFace embedding failed:", err?.message || err);
    return Array(384).fill(0.0);
  }
}

async function enhanceTags(rawTags = [], upload = true) {
  let tags = Array.isArray(rawTags) ? rawTags : [];

  let tagListStr;
  if (Array.isArray(rawTags)) {
    tagListStr = tags
      .map((t) => String(t).trim())
      .filter(Boolean)
      .join(", ");
  } else {
    tagListStr = String(rawTags).trim();
    tags = tagListStr;
  }

  console.log("Enhancing tags:", tagListStr);

  let result;
  try {
    result = await generateSemanticDescription(tags, upload);
    if (upload) {
      if (!result.description || result.description.length === 0) {
        result.description = buildDescriptionFromTags(tags);
      }
      if (!result.name || result.name.length === 0) {
        result.name = "Unnamed Item";
      }
    } else {
      if (!result || result.length === 0) {
        result = buildDescriptionFromTags(tags);
      }
    }
  } catch (err) {
    console.warn("Description generation fallback:", err?.message || err);
    if (upload) {
      result = {
        name: "Unnamed Item",
        description: `A stylish clothing item composed of ${tagListStr || "various tags"}.`,
      };
    } else {
      result = `A stylish clothing item composed of ${tagListStr || "various tags"}.`;
    }
  }

  let description;
  if (upload) {
    description = result.description;
  } else {
    description = result.description;
  }

 
  const embedding = await fetchEmbedding(description);

  if (upload) {
    return {
      name: result.name,
      description: result.description,
      embedding,
    };
  } else {
    return {
      description: result,
      embedding,
      structuredData: result.structuredData,
    };
  }
}

module.exports = {
  enhanceTags,
};

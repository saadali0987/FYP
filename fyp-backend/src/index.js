require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { Blob } = require("buffer");
const { createClient } = require("@supabase/supabase-js");
const { enhanceTags } = require("./services/enhancer");

// query will be a natrual language text.

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const BUCKET_NAME = process.env.SUPABASE_BUCKET || "clothing-images";

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_ANON_KEY in .env");
  process.exit(1);
}

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_KEY || SUPABASE_ANON_KEY,
);
const CLASSIFY_API_URL =
  "https://babied-snowy-tranquil.ngrok-free.dev/classify";

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// POST /upload
app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const user_id = req.body.user_id;
    if (!user_id) return res.status(400).json({ error: "user_id is required" });
    if (!req.file) return res.status(400).json({ error: "file is required" });

    const filename = `${Date.now()}_${req.file.originalname}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filename, req.file.buffer, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      console.error("Supabase upload error", uploadError);
      return res
        .status(500)
        .json({ error: "Failed to upload image", details: uploadError });
    }

    const imageUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${encodeURIComponent(filename)}`;

    const fileBlob = new Blob([req.file.buffer], { type: req.file.mimetype });
    const formData = new FormData();
    formData.append("file", fileBlob, req.file.originalname);

    const classifyResponse = await fetch(CLASSIFY_API_URL, {
      method: "POST",
      body: formData,
    });

    if (!classifyResponse.ok) {
      const errorBody = await classifyResponse.text();
      console.error(
        "Classification API error",
        classifyResponse.status,
        errorBody,
      );
      return res.status(502).json({
        error: "Failed to classify image",
        status: classifyResponse.status,
        details: errorBody,
      });
    }

    const classification = await classifyResponse.json();
    const tags = Object.values(classification).map((v) =>
      String(v).toLowerCase(),
    );

    console.log("Image classification result:", classification);
    console.log("Converted tags:", tags);

    const { name, description, embedding } = await enhanceTags(tags);

    const record = {
      user_id,
      image_url: imageUrl,
      tags,
      name,
      description,
      embedding,
      created_at: new Date().toISOString(),
    };

    console.log("Inserting record into Supabase", record);
    const { error: dbError } = await supabase
      .from("clothing_items")
      .insert(record);

    if (dbError) {
      console.error("Supabase insert error", dbError);
      return res
        .status(500)
        .json({ error: "Failed to save clothing item", details: dbError });
    }

    return res.json({ imageUrl, tags, classification, name, description });
  } catch (err) {
    console.error("/upload error", err);
    return res
      .status(500)
      .json({ error: "Internal server error", details: err.message || err });
  }
});

// GET /items return all user items grouped by category
app.get("/items", async (req, res) => {
  try {
    console.log("Received request for /items with query:", req.query);
    const user_id = req.query.user_id;
    if (!user_id)
      return res
        .status(400)
        .json({ error: "user_id is required as query parameter" });

    const { data: items, error } = await supabase
      .from("clothing_items")
      .select("*")
      .eq("user_id", user_id);

    if (error) {
      console.error("/items supabase error", error);
      return res
        .status(500)
        .json({ error: "Failed to fetch items", details: error });
    }

    // categorize by known main categories from tags
    const categories = {
      upperwear: [],
      lowerwear: [],
      bottomwear: [],
      shoes: [],
      other: [],
    };

    const lower = (text) => (text || "").toString().toLowerCase();

    for (const item of items || []) {
      const tagList = Array.isArray(item.tags) ? item.tags.map(lower) : [];
      let placed = false;

      if (tagList.some((t) => t === "upperwear" || t === "topwear")) {
        categories.upperwear.push(item);
        placed = true;
      }

      if (tagList.some((t) => t === "lowerwear" || t === "innerwear")) {
        categories.lowerwear.push(item);
        placed = true;
      }

      if (
        tagList.some(
          (t) =>
            t === "bottomwear" ||
            t === "pants" ||
            t === "jeans" ||
            t === "skirt",
        )
      ) {
        categories.bottomwear.push(item);
        placed = true;
      }

      if (
        tagList.some(
          (t) =>
            t === "shoes" ||
            t === "footwear" ||
            t === "sneakers" ||
            t === "boots",
        )
      ) {
        categories.shoes.push(item);
        placed = true;
      }

      if (!placed) {
        categories.other.push(item);
      }
    }

    return res.json({ user_id, categories, total: (items || []).length });
  } catch (err) {
    console.error("/items error", err);
    return res
      .status(500)
      .json({ error: "Internal server error", details: err.message || err });
  }
});

// DELETE /items/:id  Delete a user's clothing item
app.delete("/items/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.query.user_id || req.body.user_id;
    if (!user_id) return res.status(400).json({ error: "user_id is required" });

    const { data: existingItem, error: fetchError } = await supabase
      .from("clothing_items")
      .select("id")
      .eq("id", id)
      .eq("user_id", user_id)
      .maybeSingle();

    if (fetchError) {
      console.error("/items/:id fetch error", fetchError);
      return res.status(500).json({
        error: "Failed to verify item ownership",
        details: fetchError,
      });
    }

    if (!existingItem) {
      return res.status(404).json({ error: "Clothing item not found" });
    }

    const { error: deleteError } = await supabase
      .from("clothing_items")
      .delete()
      .eq("id", id)
      .eq("user_id", user_id);

    if (deleteError) {
      console.error("/items/:id delete error", deleteError);
      return res.status(500).json({
        error: "Failed to delete clothing item",
        details: deleteError,
      });
    }

    return res.json({ success: true, message: "Clothing item deleted" });
  } catch (err) {
    console.error("/items/:id error", err);
    return res
      .status(500)
      .json({ error: "Internal server error", details: err.message || err });
  }
});

// POST /recommend
// app.post('/recommend', async (req, res) => {
//   try {
//     const { user_id, query } = req.body;
//     if (!user_id) return res.status(400).json({ error: 'user_id is required' });
//     if (!query) return res.status(400).json({ error: 'query is required' });

//     const queryTags = query;
//     console.log('Received recommendation request with query tags:', queryTags);
//     const { description, embedding } = await enhanceTags(queryTags);

//     // const { data, error } = await supabase.rpc('match_clothing', {
//     //   user_id_input: user_id,
//     //   query_embedding: embedding,
//     //   match_count: 5,
//     // });

//     // Get top matches for each main category
//   const [tops, bottoms, shoes] = await Promise.all([
//     supabase.rpc('match_clothing', {
//       user_id_input: user_id,
//       query_embedding: embedding,
//       match_count: 5,
//       category_filter: 'upperwear'
//     }),
//     supabase.rpc('match_clothing', {
//       user_id_input: user_id,
//       query_embedding: embedding,
//       match_count: 5,
//       category_filter: 'bottomwear'
//     }),
//     supabase.rpc('match_clothing', {
//       user_id_input: user_id,
//       query_embedding: embedding,
//       match_count: 3,
//       category_filter: 'shoes'
//     })
//   ]);

//   // Mix and match top results
//   const outfits = [];
//   for (const top of tops.data.slice(0, 3)) {
//     for (const bottom of bottoms.data.slice(0, 3)) {
//       for (const shoe of shoes.data.slice(0, 2)) {
//         outfits.push({
//           top, bottom, shoe,
//           score: (top.similarity + bottom.similarity + shoe.similarity) / 3
//         });
//       }
//     }
//   }

//     if (error) {
//       console.error('Supabase RPC match_clothing error', error);
//       return res.status(500).json({ error: 'Failed to get recommendations', details: error });
//     }

//     return res.json({ recommendations: outfits.sort((a, b) => b.score - a.score).slice(0, 5) || [], queryDescription: description });
//   } catch (err) {
//     console.error('/recommend error', err);
//     return res.status(500).json({ error: 'Internal server error', details: err.message || err });
//   }
// });

app.post("/recommend", async (req, res) => {
  try {
    const { user_id, query } = req.body;

    if (!user_id) return res.status(400).json({ error: "user_id is required" });
    if (!query) return res.status(400).json({ error: "query is required" });

    // console.log("Received recommendation request with query:", query);

    let { description, embedding, structuredData } = await enhanceTags(
      query,
      false,
    );
    // console.log("Enhanced query description:", description.description);
    // console.log("Enhanced query structured data:\n", structuredData);
    if (typeof structuredData === "string") {
      // console.log("It's a string");
      try {
        structuredData = JSON.parse(structuredData);
        // console.log("Parsed structured data:", structuredData);
      } catch (parseError) {
        console.error("Failed to parse structured data:", parseError);
      }
    }

    const formality_filters =
      structuredData.formality && structuredData.formality !== "unknown"
        ? [structuredData.formality]
        : null;

    const occasion_filters =
      structuredData.occasion && structuredData.occasion !== "unknown"
        ? [structuredData.occasion]
        : null;

    const color_filters =
      structuredData.color_preferences?.length > 0
        ? structuredData.color_preferences
        : null;

    console.log("Applying filters:", {
      formality_filters,
      occasion_filters,
      color_filters,
    });
    // console.log("Query embedding vector length:", embedding);

    // Get top matches for each main category with error handling
    const [topsResult, lowerResult, bottomsResult, shoesResult] =
      await Promise.all([
        supabase.rpc("match_clothing", {
          user_id_input: user_id,
          query_embedding: embedding,
          match_count: 5,
          category_filter: "upperwear",
          formality_filters,
          occasion_filters,
          color_filters,
        }),
        supabase.rpc("match_clothing", {
          user_id_input: user_id,
          query_embedding: embedding,
          match_count: 5,
          category_filter: "lowerwear",
          formality_filters,
          occasion_filters,
          color_filters,
        }),
        supabase.rpc("match_clothing", {
          user_id_input: user_id,
          query_embedding: embedding,
          match_count: 5,
          category_filter: "bottomwear",
          formality_filters,
          occasion_filters,
          color_filters,
        }),
        supabase.rpc("match_clothing", {
          user_id_input: user_id,
          query_embedding: embedding,
          match_count: 3,
          category_filter: "shoes",
          formality_filters,
          occasion_filters,
          color_filters,
        }),
      ]);

    // console.log("Supabase RPC results:", {
    //   tops: topsResult.data,
    //   lower: lowerResult.data,
    //   bottoms: bottomsResult.data,
    //   shoes: shoesResult.data,
    // });

    // Check for errors in any of the calls
    if (
      topsResult.error ||
      lowerResult.error ||
      bottomsResult.error ||
      shoesResult.error
    ) {
      console.error("Supabase RPC errors:", {
        tops: topsResult.error,
        lower: lowerResult.error,
        bottoms: bottomsResult.error,
        shoes: shoesResult.error,
      });
      return res.status(500).json({
        error: "Failed to get recommendations",
        details:
          topsResult.error ||
          lowerResult.error ||
          bottomsResult.error ||
          shoesResult.error,
      });
    }

    const tops = topsResult.data || [];
    const lowers = lowerResult.data || [];
    const bottoms = bottomsResult.data || [];
    const shoes = shoesResult.data || [];

    // Handle case where user has no items in a category
    if (lowers.length === 0 || bottoms.length === 0) {
      return res.status(200).json({
        recommendations: [],
        queryDescription: description,
        message:
          "Not enough items to create outfits. Need at least lowerwear and bottomwear.",
      });
    }

    // Mix and match top results
    const outfits = [];
    for (const lower of lowers.slice(0, 3)) {
      for (const bottom of bottoms.slice(0, 3)) {
        for (const shoe of shoes.slice(0, 2)) {
          // Only top is optional
          const topOptions =
            tops.length > 0 ? [...tops.slice(0, 2), null] : [null];

          for (const top of topOptions) {
            // lower, bottom, and shoe are required
            const items = { lower, bottom, shoe };

            const scores = [
              lower.similarity,
              bottom.similarity,
              shoe.similarity,
            ];

            // top is optional
            if (top) {
              items.top = top;
              scores.push(top.similarity);
            }

            const score =
              scores.reduce((sum, value) => sum + value, 0) / scores.length;

            outfits.push({ ...items, score });
          }
        }
      }
    }

    // Sort by score and return top 5
    const sortedOutfits = outfits.sort((a, b) => b.score - a.score).slice(0, 5);
    const outfitsWithoutEmbedding = sortedOutfits.map(
      ({ embedding, ...rest }) => rest,
    );
    console.log("sorted outfits: ", outfitsWithoutEmbedding);

    return res.json({
      recommendations: sortedOutfits,
      queryDescription: description,
    });
  } catch (err) {
    console.error("/recommend error", err);
    return res.status(500).json({
      error: "Internal server error",
      details: err.message || err,
    });
  }
});

// POST /communities Create community
app.post("/communities", async (req, res) => {
  try {
    const { name, description, image_url, user_id } = req.body;

    if (!name) return res.status(400).json({ error: "Name required" });

    const { data: community, error } = await supabase
      .from("communities")
      .insert({ name, description, image_url, admin_id: user_id })
      .select()
      .single();

    if (error) throw error;

    await supabase
      .from("community_members")
      .insert({ community_id: community.id, user_id });

    return res.json({ success: true, community });
  } catch (err) {
    console.error("Create community error:", err);
    return res.status(500).json({ error: "Failed to create community" });
  }
});

// GET /communities List all communities
app.get("/communities", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("communities")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return res.json({ communities: data });
  } catch (err) {
    console.error("List communities error:", err);
    return res.status(500).json({ error: "Failed to fetch communities" });
  }
});

// GET /communities/:id  Get single community with posts
app.get("/communities/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;

    const { data: community, error: commError } = await supabase
      .from("communities")
      .select("*")
      .eq("id", id)
      .single();

    if (commError)
      return res.status(404).json({ error: "Community not found" });

    let isMember = false;
    if (user_id) {
      const { data: membership } = await supabase
        .from("community_members")
        .select("id")
        .eq("community_id", id)
        .eq("user_id", user_id)
        .single();
      isMember = !!membership;
    }

    const { data: posts, error: postsError } = await supabase
      .from("posts")
      .select("*, items:outfit_item_ids(*)")
      .eq("community_id", id)
      .order("created_at", { ascending: false })
      .limit(20);

    return res.json({
      community: { ...community, is_member: isMember },
      posts: posts || [],
    });
  } catch (err) {
    console.error("Get community error:", err);
    return res.status(500).json({ error: "Failed to fetch community" });
  }
});

// POST /communities/:id/join  Join community
app.post("/communities/:id/join", async (req, res) => {
  try {
    const { id, user_id } = req.params;

    const { error } = await supabase
      .from("community_members")
      .insert({ community_id: id, user_id });

    if (error) {
      if (error.code === "23505") {
        return res.status(400).json({ error: "Already a member" });
      }
      throw error;
    }

    return res.json({ success: true, message: "Joined community" });
  } catch (err) {
    console.error("Join community error:", err);
    return res.status(500).json({ error: "Failed to join community" });
  }
});

// POST /communities/:id/leave  Leave community
app.post("/communities/:id/leave", async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const { data: community } = await supabase
      .from("communities")
      .select("admin_id")
      .eq("id", id)
      .single();

    if (community?.admin_id === user_id) {
      return res.status(400).json({
        error: "Admin cannot leave. Transfer ownership or delete community.",
      });
    }

    const { error } = await supabase
      .from("community_members")
      .delete()
      .eq("community_id", id)
      .eq("user_id", user_id);

    if (error) throw error;

    return res.json({ success: true, message: "Left community" });
  } catch (err) {
    console.error("Leave community error:", err);
    return res.status(500).json({ error: "Failed to leave community" });
  }
});

// POST /communities/:id/posts  Create post
app.post("/communities/:id/posts", async (req, res) => {
  try {
    const { id: community_id } = req.params;
    const user_id = req.user.id;
    const { outfit_item_ids, caption } = req.body;

    if (!outfit_item_ids?.length) {
      return res.status(400).json({ error: "outfit_item_ids required" });
    }

    const { data: membership } = await supabase
      .from("community_members")
      .select("id")
      .eq("community_id", community_id)
      .eq("user_id", user_id)
      .single();

    if (!membership) {
      return res.status(403).json({ error: "Must join community to post" });
    }

    const { data: items } = await supabase
      .from("clothing_items")
      .select("id")
      .in("id", outfit_item_ids)
      .eq("user_id", user_id);

    if (items?.length !== outfit_item_ids.length) {
      return res.status(403).json({ error: "Invalid outfit items" });
    }

    const { data: post, error } = await supabase
      .from("posts")
      .insert({ community_id, user_id, outfit_item_ids, caption })
      .select("*, items:outfit_item_ids(*)")
      .single();

    if (error) throw error;

    return res.json({ success: true, post });
  } catch (err) {
    console.error("Create post error:", err);
    return res.status(500).json({ error: "Failed to create post" });
  }
});

// GET /communities/:id/posts  Get posts with pagination
app.get("/communities/:id/posts", async (req, res) => {
  try {
    const { id } = req.params;
    const { cursor, limit = 20 } = req.query;

    let query = supabase
      .from("posts")
      .select("*, items:outfit_item_ids(*)")
      .eq("community_id", id)
      .order("created_at", { ascending: false })
      .limit(parseInt(limit));

    if (cursor) {
      query = query.lt("created_at", cursor);
    }

    const { data: posts, error } = await query;

    if (error) throw error;

    const nextCursor =
      posts?.length === parseInt(limit)
        ? posts[posts.length - 1].created_at
        : null;

    return res.json({ posts, nextCursor });
  } catch (err) {
    console.error("Get posts error:", err);
    return res.status(500).json({ error: "Failed to fetch posts" });
  }
});

// POST /outfits/save  Save an outfit
app.post("/outfits/save", async (req, res) => {
  try {
    const { name, items, total_score, query, user_id } = req.body;

    if (!items?.length) {
      return res.status(400).json({ error: "Items required" });
    }

    const { data, error } = await supabase
      .from("saved_outfits")
      .insert({
        user_id,
        name: name || null,
        items, // Array of {id, name, description, image_url, category, similarity}
        total_score,
        query,
      })
      .select()
      .single();

    if (error) throw error;

    return res.json({ success: true, outfit: data });
  } catch (err) {
    console.error("Save outfit error:", err);
    return res.status(500).json({ error: "Failed to save outfit" });
  }
});

// GET /outfits  Get user's saved outfits
app.post("/outfits", async (req, res) => {
  try {
    const user_id = req.body.user_id;
    const { cursor, limit = 20 } = req.query;

    let query = supabase.from("saved_outfits").select("*");

    if (cursor) {
      query = query.lt("created_at", cursor);
    }

    const { data, error } = await query;
    console.log("Fetched outfits:", data);

    if (error) throw error;

    const nextCursor =
      data?.length === parseInt(limit)
        ? data[data.length - 1].created_at
        : null;

    return res.json({ outfits: data, nextCursor });
  } catch (err) {
    console.error("Get outfits error:", err);
    return res.status(500).json({ error: "Failed to fetch outfits" });
  }
});

// GET /outfits/:id  Get single outfit
app.get("/outfits/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const { data, error } = await supabase
      .from("saved_outfits")
      .select("*")
      .eq("id", id)
      .eq("user_id", user_id) // Security: only own outfits
      .single();

    if (error || !data) {
      return res.status(404).json({ error: "Outfit not found" });
    }

    return res.json({ outfit: data });
  } catch (err) {
    console.error("Get outfit error:", err);
    return res.status(500).json({ error: "Failed to fetch outfit" });
  }
});

// DELETE /outfits/:id  Delete saved outfit
app.delete("/outfits/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const { error } = await supabase
      .from("saved_outfits")
      .delete()
      .eq("id", id)
      .eq("user_id", user_id);

    if (error) throw error;

    return res.json({ success: true, message: "Outfit deleted" });
  } catch (err) {
    console.error("Delete outfit error:", err);
    return res.status(500).json({ error: "Failed to delete outfit" });
  }
});

// PATCH /outfits/:id  Rename outfit
app.patch("/outfits/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;
    const { name } = req.body;

    const { data, error } = await supabase
      .from("saved_outfits")
      .update({ name })
      .eq("id", id)
      .eq("user_id", user_id)
      .select()
      .single();

    if (error) throw error;

    return res.json({ success: true, outfit: data });
  } catch (err) {
    console.error("Update outfit error:", err);
    return res.status(500).json({ error: "Failed to update outfit" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Clothing recommender backend listening on port ${PORT}`);
});

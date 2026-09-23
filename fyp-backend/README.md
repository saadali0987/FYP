# Clothing Recommendation Backend (Node.js + Express + Supabase)

## Setup steps

1. Install dependencies:
   - `npm install`
   - `npm install @xenova/transformers gpt4all-node`

2. Create or edit `.env` in project root:
   - `SUPABASE_URL`: your Supabase project URL (found in Supabase settings)
   - `SUPABASE_ANON_KEY`: your Supabase anon key (or service role key for server-side)
   - `SUPABASE_BUCKET`: `clothing-images` (default)
   - `GPT4ALL_MODEL_PATH`: path to local gpt4all model file, e.g. `./models/gpt4all-lora-quantized.bin`

3. Create Supabase table and RPC function in SQL:

```sql
create extension if not exists vector;
create table if not exists clothing_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  image_url text,
  tags text[],
  description text,
  embedding vector(384),
  created_at timestamp default now()
);

create or replace function match_clothing(
  user_id_input uuid,
  query_embedding vector(384),
  match_count int
)
returns setof clothing_items as $$
  select * from clothing_items
  where user_id = user_id_input
  order by embedding <=> query_embedding
  limit match_count;
$$ language sql;
```

4. Run server:
   - `npm run start` (production)
   - `npm run dev` (requires `nodemon`)

## API endpoints

### POST /upload
- fields: `file` (image), `user_id`
- action:
  - upload to Supabase `clothing-images`
  - placeholder tags: `['shirt', 'red']`
  - enhance tags with free LLM + embeddings
  - insert row in `clothing_items`
- response: `{ imageUrl, tags, description }`

### POST /recommend
- body: `{ user_id, query }`
- action:
  - query tags: `[query]`
  - get embedding via enhancer
  - call RPC `match_clothing`
- response: `{ recommendations }`

## Notes

- `services/enhancer.js`: handles GPT4All text generation and embedding via @xenova/transformers.
- Placeholder model path should be replaced with actual local path (download from gpt4all).

# Put DocuMind online

DocuMind has no accounts yet: whoever can open it can read, add and remove every document. So there are two safe ways to run it for others.

| | Who can open it | What they can do |
|---|---|---|
| **Public demo** | Everyone | Ask about the sample documents in `apps/api/samples/`. Nobody can add or remove documents, and visitors do not see each other's questions |
| **Your team** | Only people you let in, through a VPN or a login in front of it | Everything |

`DEMO_QUESTIONS_PER_DAY` makes the difference. Above 0, DocuMind is a public demo and answers that many questions in 24 hours, for all visitors together. That protects your AI key.

## A public demo for free

You need a [Supabase](https://supabase.com) project (the database), a [Render](https://render.com) account (the website) and a Gemini key from [Google AI Studio](https://aistudio.google.com/apikey).

1. **Database address.** In Supabase press **Connect**, choose **Session pooler** and copy the address. Put your database password in it. Render cannot reach the direct address.
2. **Website.** In Render choose **New**, then **Blueprint**, and pick this repository. Render reads [render.yaml](../render.yaml) and asks for `DATABASE_URL` and `GEMINI_API_KEY`. Enter them there and nowhere else.
3. **Close Supabase's own API.** DocuMind does not use it, and it can show tables to anyone with the project's public key. Run this in the SQL editor after the first start:

   ```sql
   ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
   ALTER TABLE chunks ENABLE ROW LEVEL SECURITY;
   ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
   ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
   ALTER TABLE message_citations ENABLE ROW LEVEL SECURITY;
   ALTER TABLE eval_runs ENABLE ROW LEVEL SECURITY;
   ALTER TABLE schema_migrations ENABLE ROW LEVEL SECURITY;
   ```

Good to know:

- Free websites on Render fall asleep when nobody visits. The first visit after that is slow.
- Supabase pauses free projects that are not used for a while. Open the project and press **Restore**.
- Changing the embedding model or `EMBED_DIM` later means starting with an empty database.

## For your team

`docker compose up -d --build` runs the website and the database on one server. Keep port 8000 closed to the internet and put a login in front of it. Accounts are on the [roadmap](../ROADMAP.md).

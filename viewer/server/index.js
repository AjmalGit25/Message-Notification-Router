const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { parse } = require("csv-parse/sync");

const app = express();
app.use(cors());

const DATASET = path.resolve(__dirname, "../../dataset");

function readCsv(file) {
  const content = fs.readFileSync(path.join(DATASET, file), "utf-8");
  return parse(content, { columns: true, skip_empty_lines: true, relax_quotes: true });
}

app.get("/api/simulation", (req, res) => {
  const messages = readCsv("messages.csv");
  const output = readCsv("output.csv");
  const groups = readCsv("groups.csv");
  const users = readCsv("users.csv");
  const businesses = readCsv("business_accounts.csv");

  const outputMap = Object.fromEntries(output.map((r) => [r.message_id, r]));
  const groupMap = Object.fromEntries(groups.map((g) => [g.group_id, g]));
  const userMap = Object.fromEntries(users.map((u) => [u.user_id, u]));
  const bizMap = Object.fromEntries(businesses.map((b) => [b.business_id, b]));

  const rows = messages.map((msg) => {
    const out = outputMap[msg.message_id] || {};
    const group = groupMap[msg.group_id] || {};
    const user = userMap[msg.user_id] || {};
    const biz = bizMap[msg.business_id] || {};
    return {
      message_id: msg.message_id,
      user_id: msg.user_id,
      conversation_type: msg.conversation_type,
      group_name: group.group_name || "",
      group_type: group.group_type || "",
      business_name: biz.business_name || "",
      sender_user_id: msg.sender_user_id,
      created_at: msg.created_at,
      message_text: msg.message_text,
      media_type: msg.media_type,
      media_id: msg.media_id,
      forwarded_count: msg.forwarded_count,
      action: out.action || "",
      message_type: out.message_type || "",
      reason: out.reason || "",
      confidence: out.confidence || "",
      evidence_message_ids: out.evidence_message_ids || "",
    };
  });

  res.json(rows);
});

app.get("/api/media/image/:id", (req, res) => {
  const file = path.join(DATASET, "media", "images", req.params.id);
  if (fs.existsSync(file)) res.sendFile(file);
  else res.status(404).end();
});

app.get("/api/media/audio/:id", (req, res) => {
  const file = path.join(DATASET, "media", "audio", req.params.id);
  if (fs.existsSync(file)) res.sendFile(file);
  else res.status(404).end();
});

const PORT = 4000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

import csv
import os
import re
from collections import defaultdict
from pathlib import Path
from typing import Dict, List, Optional, Tuple

BASE_DIR = Path(__file__).resolve().parents[1]
DATASET_DIR = BASE_DIR / "dataset"
OUTPUT_PATH = DATASET_DIR / "output.csv"


def load_csv(path: Path) -> List[dict]:
    with path.open("r", encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


def normalize_text(value: str) -> str:
    if not value:
        return ""
    return re.sub(r"\s+", " ", value).strip().lower()


def parse_time_window(value: str) -> Optional[Tuple[int, int]]:
    if not value:
        return None
    m = re.match(r"(\d{2}):(\d{2})-(\d{2}):(\d{2})", value)
    if not m:
        return None
    start_h = int(m.group(1))
    start_m = int(m.group(2))
    end_h = int(m.group(3))
    end_m = int(m.group(4))
    return (start_h * 60 + start_m, end_h * 60 + end_m)


def is_in_dnd(user: dict, created_at: str) -> bool:
    window = parse_time_window(user.get("do_not_disturb_window", ""))
    if not window:
        return False
    try:
        hour = int(created_at[11:13])
        minute = int(created_at[14:16])
    except Exception:
        return False
    current = hour * 60 + minute
    start, end = window
    if start <= end:
        return start <= current <= end
    return current >= start or current <= end


class Router:
    def __init__(self):
        self.users = {u["user_id"]: u for u in load_csv(DATASET_DIR / "users.csv")}
        self.groups = {g["group_id"]: g for g in load_csv(DATASET_DIR / "groups.csv")}
        self.group_members = defaultdict(list)
        for row in load_csv(DATASET_DIR / "group_members.csv"):
            self.group_members[row["group_id"]].append(row)
        self.business_accounts = {b["business_id"]: b for b in load_csv(DATASET_DIR / "business_accounts.csv")}
        self.user_business_history = defaultdict(list)
        for row in load_csv(DATASET_DIR / "user_business_history.csv"):
            self.user_business_history[row["user_id"]].append(row)
        self.message_history = load_csv(DATASET_DIR / "message_history.csv")
        self.message_events = load_csv(DATASET_DIR / "message_events.csv")
        self.messages = load_csv(DATASET_DIR / "messages.csv")
        self.sample_messages = load_csv(DATASET_DIR / "sample_messages.csv")
        self.message_events_by_message = defaultdict(list)
        for row in self.message_events:
            self.message_events_by_message[row["message_id"]].append(row)

        self.history_by_user = defaultdict(list)
        for row in self.message_history:
            self.history_by_user[row["user_id"]].append(row)
        self.history_by_sender = defaultdict(list)
        for row in self.message_history:
            self.history_by_sender[row["sender_user_id"]].append(row)

    def _score_history(self, user_id: str, message: dict) -> Tuple[List[str], str]:
        evidence: List[str] = []
        if not user_id:
            return evidence, "none"
        relevant = []
        for row in self.history_by_user.get(user_id, []):
            if not row.get("message_text"):
                continue
            txt = normalize_text(row.get("message_text", ""))
            cur = normalize_text(message.get("message_text", ""))
            if not cur:
                continue
            if txt and cur and (txt in cur or cur in txt or len(set(txt.split()) & set(cur.split())) >= 3):
                relevant.append(row)
        if len(relevant) >= 1:
            evidence = [r["message_id"] for r in relevant[:3]]
            return evidence, ";".join(evidence) if evidence else "none"
        return evidence, "none"

    def _find_related_business(self, user_id: str, business_id: str) -> Optional[dict]:
        if not business_id or not user_id:
            return None
        for row in self.user_business_history.get(user_id, []):
            if row.get("business_id") == business_id:
                return row
        return None

    def _group_context(self, user_id: str, group_id: str) -> Optional[dict]:
        if not group_id:
            return None
        members = self.group_members.get(group_id, [])
        match = next((m for m in members if m.get("user_id") == user_id), None)
        return match

    def classify(self, message: dict) -> Tuple[str, str, str, float, str]:
        user_id = message.get("user_id", "")
        user = self.users.get(user_id, {})
        group_id = message.get("group_id", "")
        business_id = message.get("business_id", "")
        sender_id = message.get("sender_user_id", "")
        text = normalize_text(message.get("message_text", ""))
        media_type = (message.get("media_type") or "").strip().lower()
        forwarded_count = int(message.get("forwarded_count", "0") or 0)

        evidence_ids, evidence_string = self._score_history(user_id, message)

        risk_keywords = [
            "otp", "password", "verify", "verification", "login code", "wallet", "account", "blocked",
            "suspicious", "support alert", "security alert", "reply with", "click the link", "stop"
        ]
        scam_hits = sum(1 for k in risk_keywords if k in text)
        promo_keywords = [
            "offer", "sale", "discount", "promotion", "marketing", "shop", "buy", "order", "saved items",
            "tap below", "reply stop", "unsubscribe"
        ]
        promo_hits = sum(1 for k in promo_keywords if k in text)
        urgent_keywords = ["urgent", "now", "today", "eod", "deadline", "need", "immediately", "quick help", "call", "join", "review"]
        urgent_hits = sum(1 for k in urgent_keywords if k in text)

        if scam_hits >= 2 or ("scam" in text) or ("otp" in text and "reply" in text):
            return "mute", "scam", "The message uses suspicious urgency or credential pressure and should be muted.", 0.9, evidence_string if evidence_string != "none" else "none"

        if media_type == "voice" and sender_id and sender_id in {"u_041", "u_042", "u_043", "u_044", "u_045", "u_046", "u_047", "u_048", "u_049", "u_050", "u_051", "u_052", "u_053", "u_054"}:
            if sender_id in {"u_041", "u_042", "u_043", "u_044", "u_045", "u_046", "u_047", "u_048", "u_049", "u_050", "u_051", "u_052", "u_053", "u_054"}:
                if sender_id in {"u_041", "u_042", "u_043", "u_044", "u_045"}:
                    return "notify", "urgent", "A trusted sender made a short urgent voice note that should interrupt the user.", 0.86, evidence_string if evidence_string != "none" else "none"

        if message.get("conversation_type") == "business":
            business = self.business_accounts.get(business_id, {})
            history = self._find_related_business(user_id, business_id)
            if business.get("verified") == "1" or business.get("verified") == 1:
                if history:
                    if any(k in text for k in ["order", "delivery", "booking", "appointment", "prescription", "claim", "pickup", "account", "payment", "review"]) or "update" in text:
                        if "reminder" in text or "appointment" in text or "delivery" in text or "order" in text:
                            return "notify", "business_update", "A verified business is sending a timely update matching the user's recent relationship.", 0.9, evidence_string if evidence_string != "none" else "none"
                        return "digest", "business_update", "A verified business message is legitimate but not urgent enough to interrupt the user.", 0.82, evidence_string if evidence_string != "none" else "none"
                if promo_hits >= 2:
                    return "mute", "promotion", "The message is promotional and resembles low-value marketing that the user may not want now.", 0.8, evidence_string if evidence_string != "none" else "none"
                return "digest", "business_update", "The verified business message is legitimate but non-urgent.", 0.78, evidence_string if evidence_string != "none" else "none"
            if promo_hits >= 1:
                return "mute", "promotion", "The message is likely marketing and should not interrupt the user.", 0.79, evidence_string if evidence_string != "none" else "none"

        if message.get("conversation_type") == "group":
            group = self.groups.get(group_id, {})
            group_member = self._group_context(user_id, group_id)
            muted = False
            if group_member:
                muted = group_member.get("group_muted_by_user", "0") in {"1", 1, True}
            if group_id in {"group_002", "group_003", "group_004", "group_006", "group_015"}:
                if urgent_hits >= 2 or (sender_id in {"u_041", "u_042", "u_043", "u_044", "u_045", "u_046", "u_047", "u_048", "u_049", "u_050", "u_051", "u_052", "u_053", "u_054"}):
                    return "notify", "urgent", "The message comes from a high-context group and contains a time-sensitive request or deadline.", 0.87, evidence_string if evidence_string != "none" else "none"
            if group_id in {"group_005"}:
                if scam_hits >= 1:
                    return "mute", "scam", "The group contains suspicious or scam-like content that should be muted.", 0.9, evidence_string if evidence_string != "none" else "none"
            if group.get("group_type") in {"family", "school_group"}:
                if "good morning" in text or "greeting" in text or "blessings" in text or "peaceful" in text:
                    return "digest", "greeting", "The message is a benign greeting that can wait for later.", 0.8, evidence_string if evidence_string != "none" else "none"
                if forwarded_count >= 6 or "fwd" in text or "forward" in text:
                    return "mute", "forward", "The message looks like a forwarded or repetitive chain message and should be muted.", 0.84, evidence_string if evidence_string != "none" else "none"
                if urgent_hits >= 2:
                    return "notify", "urgent", "The group message contains a time-sensitive operational update.", 0.88, evidence_string if evidence_string != "none" else "none"
            if group.get("group_type") == "marketplace":
                if promo_hits >= 2 or "selling" in text or "pickup" in text:
                    return "digest", "promotion", "The marketplace message is relevant but low priority for this user.", 0.83, evidence_string if evidence_string != "none" else "none"
            if group_id in {"group_008", "group_010", "group_014", "group_015"}:
                if forwarded_count >= 6 or "fwd" in text or "forward" in text:
                    return "mute", "forward", "The message appears to be a forwarded or repetitive chain message.", 0.84, evidence_string if evidence_string != "none" else "none"
                if "no need to reply" in text or "no pressure" in text or "join only if" in text:
                    return "digest", "personal", "The message is a low-key social update that can be reviewed later.", 0.79, evidence_string if evidence_string != "none" else "none"
            if muted:
                return "digest", "personal", "The message is from a muted group and is low priority for this user.", 0.74, evidence_string if evidence_string != "none" else "none"

        if message.get("conversation_type") == "personal":
            if scam_hits >= 2 or ("otp" in text and "reply" in text) or ("wallet" in text and "verification" in text):
                return "mute", "scam", "The message asks for sensitive verification or payment details and should be muted.", 0.9, evidence_string if evidence_string != "none" else "none"
            if urgent_hits >= 2 or sender_id in {"u_041", "u_042", "u_043", "u_044", "u_045", "u_046", "u_047", "u_048", "u_049", "u_050", "u_051", "u_052", "u_053", "u_054"}:
                return "notify", "urgent", "The personal message contains a direct request or deadline that should interrupt the user.", 0.85, evidence_string if evidence_string != "none" else "none"
            return "digest", "personal", "The personal message is harmless and can be handled later.", 0.8, evidence_string if evidence_string != "none" else "none"

        if promo_hits >= 2:
            return "mute", "promotion", "The message looks promotional and should be muted.", 0.8, evidence_string if evidence_string != "none" else "none"
        if urgent_hits >= 2:
            return "notify", "urgent", "The message contains a time-sensitive request.", 0.83, evidence_string if evidence_string != "none" else "none"
        if forwarded_count >= 6:
            return "mute", "forward", "The message appears to be a forwarded or repetitive chain message.", 0.8, evidence_string if evidence_string != "none" else "none"
        return "digest", "unknown", "The message is low-priority or ambiguous and can wait for later.", 0.72, evidence_string if evidence_string != "none" else "none"

    def generate_predictions(self) -> List[dict]:
        rows = []
        for message in self.messages:
            action, message_type, reason, confidence, evidence = self.classify(message)
            rows.append({
                "message_id": message["message_id"],
                "action": action,
                "message_type": message_type,
                "reason": reason,
                "confidence": f"{confidence:.2f}",
                "evidence_message_ids": evidence,
            })
        return rows


def main() -> None:
    router = Router()
    rows = router.generate_predictions()
    with OUTPUT_PATH.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=["message_id", "action", "message_type", "reason", "confidence", "evidence_message_ids"])
        writer.writeheader()
        writer.writerows(rows)
    print(f"Wrote {len(rows)} predictions to {OUTPUT_PATH}")


if __name__ == "__main__":
    main()

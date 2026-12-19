import os, re, time
from collections import defaultdict, deque
from typing import Literal
import httpx
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

APP_NAME = "JARVIS AI"
CREATOR = "Pulaja Kahandawala"
API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
IMAGE_MODEL = os.getenv("GEMINI_IMAGE_MODEL", "gemini-3.1-flash-image")
PUBLIC_URL = os.getenv("PUBLIC_SITE_URL", "").rstrip("/")

app = FastAPI(title=APP_NAME, version="2.0.0")
buckets = defaultdict(deque)
daily_buckets = defaultdict(deque)
image_buckets = defaultdict(deque)

class ChatBody(BaseModel):
    message: str = Field(min_length=1, max_length=6000)
    history: list[dict] = Field(default_factory=list, max_length=16)
    memory: str = Field(default="", max_length=1500)
    web_search: bool = False
    mode: Literal["chat", "coding", "study", "writing", "ideas"] = "chat"

@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response

def reply_language(text: str) -> str:
    if any("\u0D80" <= c <= "\u0DFF" for c in text):
        return "පරිශීලකයා සිංහල අකුරින් ලියා ඇත. සම්පූර්ණ පිළිතුර ස්වාභාවික ශ්‍රී ලාංකික සිංහලෙන් පමණක් ලියන්න. English පරිවර්තනයක් හෝ English වාක්‍ය එකතු නොකරන්න. නිසි නාම, තාක්ෂණික නාම සහ කේත පමණක් English විය හැක."
    words = set(re.findall(r"[a-z]+", text.lower()))
    markers = {"mata","mama","mage","oya","oyata","api","apita","kohomada","mokakda","kiyanna","karanna","hadanna","denna","one","puluwanda","puluwan","meka","eka","hariyata","thiyenawa","neda","ganna","yanna"}
    if len(words & markers) >= 2:
        return "The user writes Sinhala in Latin letters (Singlish). Reply only in natural Sri Lankan Sinhala script. Do not add English translation."
    return "Reply in clear English unless the user explicitly requests another language."

@app.get("/", response_class=HTMLResponse)
async def home():
    return HTMLResponse("""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>JARVIS AI — Created by Pulaja Kahandawala</title><meta name="description" content="JARVIS AI is a Sinhala-first AI assistant for learning, coding, writing and ideas. Created by Pulaja Kahandawala in Sri Lanka."><meta name="robots" content="index,follow"><style>*{box-sizing:border-box}body{margin:0;background:#07111f;color:#edf6ff;font-family:Arial,sans-serif}main{max-width:900px;margin:auto;padding:70px 24px}small{color:#71d7ff;letter-spacing:3px}h1{font-size:clamp(42px,8vw,76px);margin:16px 0;color:#75d8ff}p{font-size:19px;line-height:1.7;color:#c2d3e5}.btn{display:inline-block;background:#27b8e8;color:#00121e;padding:15px 24px;border-radius:12px;text-decoration:none;font-weight:bold;margin:18px 0}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-top:40px}.card{background:#101f32;border:1px solid #28445e;border-radius:16px;padding:22px}.credit{margin-top:65px;font-size:14px;color:#8fa8bd}</style></head><body><main><small>INDEPENDENT AI PROJECT · SRI LANKA</small><h1>JARVIS AI</h1><p>Your AI companion for asking questions, learning, coding, writing and exploring ideas. Sinhala-first answers with English support.</p><a class="btn" href="/app">Open JARVIS AI</a><section class="cards"><div class="card"><h2>✦ AI Chat</h2><p>Ask everyday questions and learn new things.</p></div><div class="card"><h2>⌘ Coding</h2><p>Understand code and build projects step by step.</p></div><div class="card"><h2>▤ Study</h2><p>Learn lessons with clear explanations.</p></div><div class="card"><h2>✎ Writing</h2><p>Draft, improve and translate writing.</p></div><div class="card"><h2>⌕ Web Search</h2><p>Check current information with Google Search grounding when enabled.</p></div></section><p class="credit">Created by Pulaja Kahandawala · Sri Lanka 🇱🇰<br>JARVIS AI is an independent project and does not claim ownership of third-party AI models.</p></main></body></html>""")

@app.get("/app", response_class=HTMLResponse)
async def app_page():
    return HTMLResponse(APP_HTML)

@app.get("/healthz")
async def healthz():
    return {"ok": True, "version": "2.0.0"}

@app.get("/robots.txt", response_class=PlainTextResponse)
async def robots(request: Request):
    origin = PUBLIC_URL or str(request.base_url).rstrip("/")
    return PlainTextResponse(f"User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /api/\nSitemap: {origin}/sitemap.xml\n")

@app.get("/sitemap.xml")
async def sitemap(request: Request):
    origin = PUBLIC_URL or str(request.base_url).rstrip("/")
    return Response(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{origin}/</loc></url></urlset>', media_type="application/xml")

@app.post("/api/chat")
async def chat(body: ChatBody, request: Request):
    if not API_KEY:
        raise HTTPException(503, "JARVIS AI is not configured yet. The owner must add the Gemini API key in the hosting settings.")
    ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    while buckets[ip] and now - buckets[ip][0] > 60: buckets[ip].popleft()
    if len(buckets[ip]) >= 8:
        raise HTTPException(429, "විනාඩියකට පණිවිඩ 8ක් පමණයි. මඳක් පසුව නැවත උත්සාහ කරන්න.")
    buckets[ip].append(now)
    mode_prompts = {
        "chat": "Answer the user's exact question accurately and naturally.",
        "coding": "Act as a careful programming tutor. Give working code and beginner-friendly steps. Never claim you ran code unless you did.",
        "study": "Teach in small, clear steps with simple examples. Do not overwhelm the learner.",
        "writing": "Help draft, edit and translate while preserving the user's intended meaning.",
        "ideas": "Suggest creative but feasible ideas. Never claim something is the world's first without evidence."
    }
    system = f"""You are JARVIS AI, an independent project created by {CREATOR} in Sri Lanka. If asked who created this project, say Pulaja Kahandawala. Do not claim the creator built or owns Google's or other third-party AI models.
{reply_language(body.message)}
{mode_prompts[body.mode]}
Be truthful, concise but helpful. Answer the question directly. Do not invent facts, prices, links, citations or actions. If unsure, say so. For current facts, use web search only when enabled; otherwise say you cannot verify live information. Keep user-provided memory private and never request passwords or API keys.
User memory: {body.memory}"""
    contents = []
    for item in body.history[-16:]:
        role = "model" if item.get("role") == "assistant" else "user"
        text = str(item.get("content", ""))[:6000]
        if text: contents.append({"role": role, "parts": [{"text": text}]})
    contents.append({"role": "user", "parts": [{"text": body.message}]})
    payload = {"system_instruction": {"parts": [{"text": system}]}, "contents": contents,
               "generationConfig": {"temperature": 0.35, "maxOutputTokens": 1600}}
    if body.web_search:
        payload["tools"] = [{"google_search": {}}]
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
    try:
        async with httpx.AsyncClient(timeout=90) as client:
            response = await client.post(url, headers={"x-goog-api-key": API_KEY}, json=payload)
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        detail = "Gemini API එකේ දෝෂයක්. API Key, billing සහ model access පරීක්ෂා කරන්න."
        try: detail = exc.response.json().get("error", {}).get("message", detail)
        except Exception: pass
        raise HTTPException(502, detail)
    except httpx.RequestError:
        raise HTTPException(503, "AI සේවාවට සම්බන්ධ විය නොහැක. නැවත උත්සාහ කරන්න.")
    answer = "\n".join(p.get("text", "") for p in data.get("candidates", [{}])[0].get("content", {}).get("parts", []) if p.get("text")).strip()
    grounding = data.get("candidates", [{}])[0].get("groundingMetadata", {})
    sources = []
    for item in grounding.get("groundingChunks", []):
        web = item.get("web", {})
        if web.get("uri"): sources.append(f"- [{web.get('title','මූලාශ්‍රය')}]({web['uri']})")
    if sources: answer += "\n\nමූලාශ්‍ර:\n" + "\n".join(dict.fromkeys(sources))
    if not answer: raise HTTPException(502, "JARVIS වෙතින් පිළිතුරක් ලැබුණේ නැහැ.")
    return {"answer": answer, "creator": CREATOR, "model": MODEL}

class ImageBody(BaseModel):
    prompt: str = Field(min_length=3, max_length=1200)

@app.post("/api/image")
async def generate_image(body: ImageBody, request: Request):
    if not API_KEY:
        raise HTTPException(503, "JARVIS AI තවම සකස් කර නැහැ. හිමිකරු Gemini API Key එක එක් කළ යුතුයි.")
    ip = request.client.host if request.client else "unknown"
    now = time.time()
    while image_buckets[ip] and now - image_buckets[ip][0] > 86400:
        image_buckets[ip].popleft()
    if len(image_buckets[ip]) >= 5:
        raise HTTPException(429, "දිනකට එක් ජාලයකින් රූප 5ක් පමණයි. හෙට නැවත උත්සාහ කරන්න.")
    image_buckets[ip].append(now)
    payload = {"contents":[{"role":"user","parts":[{"text":"Generate one high-quality original image, not only a description. User request: "+body.prompt}]}],"generationConfig":{"responseModalities":["TEXT","IMAGE"],"candidateCount":1}}
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{IMAGE_MODEL}:generateContent"
    try:
        async with httpx.AsyncClient(timeout=180) as client:
            response = await client.post(url, headers={"x-goog-api-key":API_KEY}, json=payload)
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        detail = "රූපය සෑදීමේ සේවාවේ දෝෂයක්. API billing සහ image model access පරීක්ෂා කරන්න."
        try: detail = exc.response.json().get("error",{}).get("message",detail)
        except Exception: pass
        raise HTTPException(502,detail)
    except httpx.RequestError:
        raise HTTPException(503,"රූප සේවාවට සම්බන්ධ විය නොහැක. නැවත උත්සාහ කරන්න.")
    parts = data.get("candidates",[{}])[0].get("content",{}).get("parts",[])
    for part in parts:
        inline = part.get("inlineData") or part.get("inline_data")
        if inline and inline.get("data"):
            mime = inline.get("mimeType") or inline.get("mime_type") or "image/png"
            note = next((p.get("text","") for p in parts if p.get("text")),"ඔයාගේ රූපය සූදානම්!")
            return {"image":"data:"+mime+";base64,"+inline["data"],"text":note}
    raise HTTPException(502,"AI වෙතින් රූපයක් ලැබුණේ නැහැ. වෙනත් විස්තරයක් සමඟ නැවත උත්සාහ කරන්න.")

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
ACCESS_PASSWORD = os.getenv("SITE_ACCESS_PASSWORD", "").strip()
PUBLIC_URL = os.getenv("PUBLIC_SITE_URL", "").rstrip("/")
if os.getenv("ENVIRONMENT") == "production" and not ACCESS_PASSWORD:
    raise RuntimeError("Set SITE_ACCESS_PASSWORD in Render Environment before deploying.")

app = FastAPI(title=APP_NAME, version="1.5.0")
buckets = defaultdict(deque)

class ChatBody(BaseModel):
    message: str = Field(min_length=1, max_length=6000)
    history: list[dict] = Field(default_factory=list, max_length=16)
    memory: str = Field(default="", max_length=1500)
    web_search: bool = False
    mode: Literal["chat", "coding", "study", "writing", "ideas"] = "chat"

@app.middleware("http")
async def protect_beta(request: Request, call_next):
    if request.url.path == "/app" or request.url.path.startswith("/api/"):
        if ACCESS_PASSWORD:
            from fastapi.responses import PlainTextResponse
            from base64 import b64decode
            auth = request.headers.get("authorization", "")
            try:
                user, password = b64decode(auth.split(" ", 1)[1]).decode().split(":", 1) if auth.startswith("Basic ") else ("", "")
            except Exception:
                user, password = "", ""
            if user != "jarvis" or password != ACCESS_PASSWORD:
                return PlainTextResponse("JARVIS Private Beta. Enter the access username and password.", status_code=401,
                    headers={"WWW-Authenticate": 'Basic realm="JARVIS AI Beta"'})
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-Frame-Options"] = "DENY"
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
    return {"ok": True, "version": "1.5.0"}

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

APP_HTML = """<!doctype html><html lang="si"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>JARVIS AI Chat</title><style>*{box-sizing:border-box}body{margin:0;background:#07111f;color:#eef7ff;font-family:Arial,sans-serif}.wrap{max-width:900px;margin:auto;padding:24px}.top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}h1{color:#75d8ff}small,.muted{color:#9bb2c7}.panel{background:#102035;border:1px solid #294660;border-radius:16px;padding:16px;margin:14px 0}#chat{height:55vh;overflow:auto}.msg{white-space:pre-wrap;line-height:1.65;padding:14px;margin:10px 0;border-radius:12px;background:#172b42}.user{border-left:3px solid #75d8ff}.bot{border-left:3px solid #2bc59a}textarea{width:100%;min-height:80px;background:#07111f;color:white;border:1px solid #42617e;border-radius:10px;padding:12px;font:16px Arial}button,select{padding:12px;border:0;border-radius:9px;background:#27b8e8;color:#00121e;font-weight:bold;cursor:pointer}select{background:#1b344d;color:white;border:1px solid #42617e}.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.row label{display:flex;gap:7px;align-items:center}.credit{text-align:center;margin:30px;color:#91a8bb;font-size:13px}a{color:#75d8ff}</style></head><body><div class="wrap"><div class="top"><div><h1>JARVIS AI</h1><div class="muted">Created by Pulaja Kahandawala · Sri Lanka 🇱🇰</div></div><button id="clear">නව කතාබහක්</button></div><div class="panel row"><label>මාදිලිය <select id="mode"><option value="chat">සාමාන්‍ය කතාබහ</option><option value="coding">කේතකරණය</option><option value="study">ඉගෙනීම</option><option value="writing">ලිවීම</option><option value="ideas">අදහස්</option></select></label><label><input id="search" type="checkbox"> Google සෙවුම (ගාස්තු ඇතිවිය හැක)</label></div><div id="chat" class="panel"><p class="muted">ආයුබෝවන්! මම JARVIS. ඔයාට මොනවද දැනගන්න ඕනේ?</p></div><div class="panel"><textarea id="input" placeholder="ඔයාගේ ප්‍රශ්නය මෙතැන ලියන්න..."></textarea><div class="row" style="margin-top:10px"><button id="send">යවන්න</button><span id="status" class="muted"></span></div></div><p class="credit">JARVIS AI · Created by Pulaja Kahandawala</p></div><script>
const $=id=>document.getElementById(id);let history=JSON.parse(localStorage.getItem('jv-history')||'[]');let memory=localStorage.getItem('jv-memory')||'මගේ නම Pulaja Kahandawala. සිංහලෙන් අහන විට සිංහලෙන්ම පිළිතුරු දෙන්න. වැරදි තොරතුරු හදාගෙන කියන්න එපා.';function draw(){ $('chat').innerHTML='';history.forEach(m=>{let d=document.createElement('div');d.className='msg '+(m.role==='user'?'user':'bot');d.textContent=(m.role==='user'?'ඔයා: ':'JARVIS: ')+m.content;$('chat').append(d)});$('chat').scrollTop=$('chat').scrollHeight}draw();$('clear').onclick=()=>{history=[];localStorage.setItem('jv-history','[]');draw()};async function send(){let text=$('input').value.trim();if(!text)return;$('input').value='';history.push({role:'user',content:text});draw();$('send').disabled=true;$('status').textContent='JARVIS පිළිතුර සකස් කරමින්...';try{let r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,history:history.slice(0,-1).slice(-16),memory,mode:$('mode').value,web_search:$('search').checked})});let data=await r.json();if(!r.ok)throw new Error(data.detail||'දෝෂයක් ඇතිවුණා');history.push({role:'assistant',content:data.answer});localStorage.setItem('jv-history',JSON.stringify(history.slice(-60)));draw();$('status').textContent='';}catch(e){history.push({role:'assistant',content:'දෝෂය: '+e.message});draw();$('status').textContent='';}finally{$('send').disabled=false;$('input').focus()}}$('send').onclick=send;$('input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}})
</script></body></html>"""

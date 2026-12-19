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
    return HTMLResponse("""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>JARVIS AI by Pulaja Kahandawala | Sinhala AI Assistant</title><meta name="description" content="Try JARVIS AI, a Sinhala-first AI assistant from Sri Lanka for chat, learning, coding, writing, ideas and AI image creation. Created by Pulaja Kahandawala."><meta name="keywords" content="JARVIS AI, Pulaja Kahandawala, Sinhala AI, Sri Lanka AI assistant, Singlish AI, AI image generator, coding assistant"><meta name="author" content="Pulaja Kahandawala"><meta name="robots" content="index,follow,max-image-preview:large"><meta property="og:type" content="website"><meta property="og:title" content="JARVIS AI by Pulaja Kahandawala"><meta property="og:description" content="A Sinhala-first AI assistant from Sri Lanka. Chat, learn, code, write and create images."><meta property="og:site_name" content="JARVIS AI"><meta name="twitter:card" content="summary"><style>*{box-sizing:border-box}body{margin:0;background:#07111f;color:#edf6ff;font-family:Arial,sans-serif}main{max-width:900px;margin:auto;padding:70px 24px}small{color:#71d7ff;letter-spacing:3px}h1{font-size:clamp(42px,8vw,76px);margin:16px 0;color:#75d8ff}p{font-size:19px;line-height:1.7;color:#c2d3e5}.btn{display:inline-block;background:#27b8e8;color:#00121e;padding:15px 24px;border-radius:12px;text-decoration:none;font-weight:bold;margin:18px 0}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-top:40px}.card{background:#101f32;border:1px solid #28445e;border-radius:16px;padding:22px}.credit{margin-top:65px;font-size:14px;color:#8fa8bd}</style></head><body><main><small>INDEPENDENT AI PROJECT · SRI LANKA</small><h1>JARVIS AI</h1><p>Your AI companion for asking questions, learning, coding, writing and exploring ideas. Sinhala-first answers with English support.</p><a class="btn" href="/app">Open JARVIS AI</a><section class="cards"><div class="card"><h2>✦ AI Chat</h2><p>Ask everyday questions and learn new things.</p></div><div class="card"><h2>⌘ Coding</h2><p>Understand code and build projects step by step.</p></div><div class="card"><h2>▤ Study</h2><p>Learn lessons with clear explanations.</p></div><div class="card"><h2>✎ Writing</h2><p>Draft, improve and translate writing.</p></div><div class="card"><h2>⌕ Web Search</h2><p>Check current information with Google Search grounding when enabled.</p></div></section><section class="card" style="margin-top:18px"><h2>සිංහල AI සහායකයා</h2><p>JARVIS AI යනු ශ්‍රී ලංකාවේ නිර්මාණය කළ ස්වාධීන AI සහායක ව්‍යාපෘතියකි. සිංහල, Singlish සහ English භාෂාවලින් ප්‍රශ්න අසන්න. පාඩම් ඉගෙනගන්න, වැඩසටහන් කේත ලියන්න, ලිපි සකස් කරන්න සහ AI රූප නිර්මාණය කරන්න.</p><p><a href="/app" style="color:#75d8ff">JARVIS AI භාවිත කරන්න</a></p></section><p class="credit">Created by Pulaja Kahandawala · Sri Lanka 🇱🇰<br>JARVIS AI is an independent project and does not claim ownership of third-party AI models.</p></main><script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication","name":"JARVIS AI","applicationCategory":"UtilitiesApplication","operatingSystem":"Web","description":"Sinhala-first AI assistant for chat, learning, coding, writing and AI image creation.","creator":{"@type":"Person","name":"Pulaja Kahandawala"},"inLanguage":["si","en"]}</script></body></html>""")

@app.get("/app", response_class=HTMLResponse)
async def app_page():
    return HTMLResponse(APP_HTML)

@app.get("/healthz")
async def healthz():
    return {"ok": True, "version": "2.0.0"}

@app.get("/robots.txt", response_class=PlainTextResponse)
async def robots(request: Request):
    origin = PUBLIC_URL or str(request.base_url).rstrip("/")
    return PlainTextResponse(f"User-agent: *\nAllow: /\nAllow: /app\nDisallow: /api/\nSitemap: {origin}/sitemap.xml\n")

@app.get("/sitemap.xml")
async def sitemap(request: Request):
    origin = PUBLIC_URL or str(request.base_url).rstrip("/")
    return Response(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{origin}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url><url><loc>{origin}/app</loc><changefreq>monthly</changefreq><priority>0.8</priority></url></urlset>', media_type="application/xml")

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
    day_now = time.time()
    while daily_buckets[ip] and day_now - daily_buckets[ip][0] > 86400:
        daily_buckets[ip].popleft()
    if len(daily_buckets[ip]) >= 100:
        raise HTTPException(429, "අද භාවිත සීමාවට පැමිණ තිබෙනවා. හෙට නැවත උත්සාහ කරන්න.")
    daily_buckets[ip].append(day_now)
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

APP_HTML = """<!doctype html><html lang="si"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Use JARVIS AI | Sinhala AI Chat, Coding and Image Creator</title><meta name="description" content="Open JARVIS AI to chat in Sinhala, Singlish or English, study, code, write and generate AI images. Created by Pulaja Kahandawala, Sri Lanka."><meta name="robots" content="index,follow">
<style>*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 15% 0%,#153653,transparent 40%),#06101d;color:#eef8ff;font-family:Arial,sans-serif}.shell{max-width:1000px;margin:auto;padding:18px}.top{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #28445e;padding-bottom:15px}.brand{display:flex;gap:12px;align-items:center}.logo{background:linear-gradient(140deg,#8aeaff,#1685bb);color:#03111d;border-radius:14px;padding:12px;font-weight:bold;font-size:22px}h1{margin:0;color:#83e6ff}.muted{color:#9bb2c7;font-size:12px}.hero{text-align:center;padding:24px 5px}.hero h2{font-size:clamp(25px,5vw,40px)}.tools,.actions{display:flex;justify-content:center;align-items:center;gap:9px;flex-wrap:wrap;margin:12px}.tools select,.tools label{background:#10253a;border:1px solid #31516b;border-radius:10px;color:white;padding:10px}.chat{height:52vh;min-height:300px;overflow:auto;background:#091827;border:1px solid #23415b;border-radius:17px;padding:14px}.welcome{text-align:center;color:#9bb2c7;padding:25px}.welcome h3{color:white}.quick{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.quick button{background:#102940;color:#dff6ff;border:1px solid #31516b;border-radius:20px;padding:9px;cursor:pointer}.msg{max-width:90%;padding:12px;margin:10px 0;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6}.user{margin-left:auto;background:#16415e}.bot{background:#10263b;border:1px solid #2a4962}.who{display:block;color:#83e6ff;font-size:11px;font-weight:bold;margin-bottom:5px}.generated{width:100%;max-width:620px;border-radius:12px;margin-top:8px}.composer,.memory{margin-top:12px;padding:12px;border:1px solid #23415b;border-radius:14px;background:#0c1c2d}.composer textarea,.memory textarea,.memory input{width:100%;min-height:60px;background:transparent;color:white;border:0;outline:0;font-size:16px}.memory input,.memory textarea{background:#071421;border:1px solid #31516b;border-radius:8px;padding:9px;margin-top:8px}.btn{background:linear-gradient(135deg,#83e6ff,#38a9d9);color:#04111d;border:0;border-radius:10px;padding:11px 16px;font-weight:bold;cursor:pointer}.secondary{background:#102b43;color:#e4f7ff;border:1px solid #31516b}.status{font-size:12px;color:#9bb2c7;margin-top:8px}.footer{text-align:center;color:#7892a9;font-size:12px;margin:20px}button:disabled{opacity:.5}@media(max-width:600px){.shell{padding:10px}.chat{height:50vh}.msg{max-width:98%}}</style></head><body><div class="shell">
<header class="top"><div class="brand"><div class="logo">J</div><div><h1>JARVIS AI</h1><div class="muted">Created by Pulaja Kahandawala · Sri Lanka 🇱🇰</div></div></div><button class="btn secondary" id="clear">＋ අලුත් කතාබහ</button></header>
<section class="hero"><div class="muted">YOUR SMART AI COMPANION</div><h2 id="greeting">ආයුබෝවන්! මම JARVIS ✦</h2><p class="muted">කතා කරන්න · ඉගෙනගන්න · රූප හදන්න · අලුත් දේ සොයන්න</p></section>
<div class="tools"><select id="mode"><option value="chat">✦ සාමාන්‍ය කතාබහ</option><option value="coding">⌘ Coding</option><option value="study">▤ පාඩම්</option><option value="writing">✎ ලිවීම</option><option value="ideas">☼ අදහස්</option></select><label><input id="search" type="checkbox"> 🌐 Google Search</label></div>
<main id="chat" class="chat"><div class="welcome" id="welcome"><div style="font-size:34px;color:#83e6ff">✧</div><h3>ඔයාට අද මොනවද කරන්න ඕනේ?</h3><div class="quick"><button data-q="මට පාඩමක් සරලව කියලා දෙන්න.">📚 පාඩමක්</button><button data-q="මට අලුත් නිර්මාණ අදහසක් දෙන්න.">💡 අදහසක්</button><button data-q="Python game එකක් හදමු.">💻 Coding</button><button data-q="ලස්සන AI රූපයක් හදන්න ඕනේ.">🎨 රූපයක්</button></div></div></main>
<section class="composer"><textarea id="input" placeholder="JARVIS ට පණිවිඩයක් ලියන්න... සිංහල / Singlish / English"></textarea><div class="actions"><span class="muted">Enter = යවන්න</span><span style="flex:1"></span><button class="btn secondary" id="image">🎨 රූපයක් හදන්න</button><button class="btn" id="send">යවන්න ➤</button></div><div class="status" id="status"></div></section>
<details class="memory"><summary>👤 මගේ නම සහ මතකය</summary><input id="name" placeholder="ඔයාගේ නම"><textarea id="memory" placeholder="JARVIS මතක තබාගත යුතු දේ"></textarea><button class="btn" id="save">සුරකින්න</button></details>
<footer class="footer">JARVIS AI · <b>Created by Pulaja Kahandawala</b> · Sri Lanka 🇱🇰<br>AI පිළිතුරු වැරදි විය හැක. රූප සෑදීම සඳහා API ගාස්තු අය විය හැක.</footer></div>
<script>const $=x=>document.getElementById(x);let name=localStorage.getItem("jv-name")||"";if(!name){let first=window.prompt("JARVIS AI වෙත සාදරයෙන් පිළිගනිමු! ඔබේ නම කුමක්ද?");if(first){name=first.trim().slice(0,50);localStorage.setItem("jv-name",name)}}let memory=localStorage.getItem("jv-memory")||"";let history=JSON.parse(localStorage.getItem("jv-history")||"[]");$("name").value=name;$("memory").value=memory;function greet(){$("greeting").textContent=name?"ආයුබෝවන්, "+name+"! මම JARVIS ✦":"ආයුබෝවන්! මම JARVIS ✦"}greet();function save(){name=$("name").value.trim().slice(0,50);memory=$("memory").value.trim().slice(0,1500);localStorage.setItem("jv-name",name);localStorage.setItem("jv-memory",memory);greet();$("status").textContent="විස්තර සුරැකුවා."}$("save").onclick=save;
function draw(){let c=$("chat");c.innerHTML="";if(!history.length){c.innerHTML=$("welcome").outerHTML;c.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{$("input").value=b.dataset.q});return}history.forEach(m=>{let d=document.createElement("div");d.className="msg "+(m.role==="user"?"user":"bot");let w=document.createElement("span");w.className="who";w.textContent=m.role==="user"?(name||"ඔයා"):"JARVIS";d.append(w);if(m.content){let t=document.createElement("div");t.textContent=m.content;d.append(t)}if(m.image){let im=document.createElement("img");im.className="generated";im.src=m.image;im.alt="JARVIS AI generated image";d.append(im)}c.append(d)});c.scrollTop=c.scrollHeight}draw();$("clear").onclick=()=>{history=[];localStorage.setItem("jv-history","[]");draw()};
async function send(){let q=$("input").value.trim();if(!q)return;$("input").value="";history.push({role:"user",content:q});draw();$("send").disabled=true;$("status").textContent="JARVIS පිළිතුර සකස් කරනවා...";try{let r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:q,history:history.slice(0,-1).slice(-16),memory:(name?"User name: "+name+". ":"")+memory,mode:$("mode").value,web_search:$("search").checked})});let d=await r.json();if(!r.ok)throw Error(d.detail||"දෝෂයක්");history.push({role:"assistant",content:d.answer});history=history.slice(-50);localStorage.setItem("jv-history",JSON.stringify(history));draw();$("status").textContent=""}catch(e){history.push({role:"assistant",content:"දෝෂය: "+e.message});draw();$("status").textContent=""}finally{$("send").disabled=false}}
async function makeImage(){let q=$("input").value.trim();if(!q){$("status").textContent="මුලින්ම රූපය විස්තර කරන්න.";return}history.push({role:"user",content:"🎨 රූපයක් හදන්න: "+q});draw();$("image").disabled=true;$("status").textContent="🎨 JARVIS රූපය හදනවා. ටිකක් ඉන්න...";try{let r=await fetch("/api/image",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:q})});let d=await r.json();if(!r.ok)throw Error(d.detail||"රූපය සෑදිය නොහැක");history.push({role:"assistant",content:d.text||"රූපය සූදානම්!",image:d.image});history=history.slice(-30);localStorage.setItem("jv-history",JSON.stringify(history));$("input").value="";draw();$("status").textContent="රූපය සූදානම්!"}catch(e){history.push({role:"assistant",content:"රූපය සෑදීමේ දෝෂය: "+e.message});draw();$("status").textContent=""}finally{$("image").disabled=false}}$("send").onclick=send;$("image").onclick=makeImage;$("input").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}});</script></body></html>"""
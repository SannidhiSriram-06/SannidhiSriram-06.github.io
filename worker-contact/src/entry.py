"""Cloudflare Python Worker: thin glue between the HTTP request and gateway.handle()."""
import json

from pyodide.http import pyfetch
from workers import Response, WorkerEntrypoint

from gateway import Config, RateLimiter, handle, origin_ok

limiter = RateLimiter()


async def http(method, url, headers, body):
    r = await pyfetch(url, method=method, headers=headers, body=body)
    return r.status, await r.string()


class Default(WorkerEntrypoint):
    async def fetch(self, request):
        env = self.env
        allowed_origin = getattr(env, "ALLOWED_ORIGIN", None)
        origin = request.headers.get("Origin") or ""
        cors = {
            "Access-Control-Allow-Origin": origin if allowed_origin and origin_ok(origin, allowed_origin) else (allowed_origin or "null"),
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
            "Vary": "Origin",
            "Content-Type": "application/json",
        }

        def reply(status, obj):
            return Response(json.dumps(obj), status=status, headers=cors)

        if request.method == "OPTIONS":
            return Response("", status=204 if allowed_origin and origin_ok(origin, allowed_origin) else 403, headers=cors)

        groq_key, formspree_url = getattr(env, "GROQ_API_KEY", None), getattr(env, "FORMSPREE_URL", None)
        if not (groq_key and formspree_url and allowed_origin):
            print(json.dumps({"status": 500, "code": "misconfigured"}))
            return reply(500, {"ok": False, "error": "server_error", "message": "The contact form is not set up yet."})

        cfg = Config(groq_key=groq_key, formspree_url=formspree_url, allowed_origin=allowed_origin,
                     model=getattr(env, "MODEL", None) or "openai/gpt-oss-20b",
                     contact_email=getattr(env, "CONTACT_EMAIL", None) or "sannidhisriram8@gmail.com")
        status, body = await handle(request.method, origin, request.headers.get("CF-Connecting-IP") or "unknown",
                                    await request.text(), cfg, http, limiter)
        return reply(status, body)

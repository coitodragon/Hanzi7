# python3 tools/scene_shot.py in.html out.png  — screenshot a contact sheet
import sys, asyncio
from playwright.async_api import async_playwright
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1500, 'height': 900})
        await pg.goto('file://' + __import__('os').path.abspath(sys.argv[1])); await pg.wait_for_timeout(300)
        await pg.screenshot(path=sys.argv[2], full_page=True); await b.close()
asyncio.run(m())

"""Usage : pip install lupa ; node ../../scripts/run-ts.mjs fixtures.ts ; python run.py

Teste le plugin KOReader « Sablier » hors de KOReader : modules de KOReader simulés, faux connecteur.

Vérifie : chargement, première ouverture (adresse), appairage (attente, clé reçue), écran principal pour
chaque situation (texte, boutons), actions envoyées, liste choisie, ajout, clé refusée → nouvel appairage,
coupure réseau, actualisation automatique.
"""
import json, os, sys
from lupa import luajit21 as lupa

HERE = os.path.dirname(os.path.abspath(__file__))
FIX = json.load(open(os.path.join(HERE, "fixtures.json")))
PLUGIN = os.path.join(HERE, "..", "sablier.koplugin").replace("\\", "/")
lua = lupa.LuaRuntime(unpack_returned_tuples=True)
fails = []

def check(cond, msg):
    print(("OK   " if cond else "ÉCHEC ") + msg)
    if not cond: fails.append(msg)

def to_py(v):
    if lupa.lua_type(v) == "table":
        keys = list(v.keys())
        if keys and all(isinstance(k, int) for k in keys) and sorted(keys) == list(range(1, len(keys) + 1)):
            return [to_py(v[k]) for k in sorted(keys)]
        return {k: to_py(v[k]) for k in keys}
    return v

def to_lua(v):
    if isinstance(v, dict): return lua.table_from({k: to_lua(x) for k, x in v.items() if x is not None})
    if isinstance(v, list): return lua.table_from([to_lua(x) for x in v])
    return v

# ---------------------------------------------------------------- faux connecteur
server = {"view": "idle", "pending": 2, "requests": [], "down": False, "reject_key": False}
def handle(method, url, headers, body):
    path = url.split("workers.dev", 1)[1]
    data = json.loads(body) if body else None
    server["requests"].append((method, path, data, dict(headers)))
    if server["down"]: return None, "timeout"
    if path == "/kobo/api/appairer": return 200, json.dumps({"code": "482719", "secret": "s3cr3t", "url": "https://x.workers.dev/kobo", "expires_in": 600})
    if path == "/kobo/api/appairer/attendre":
        if data.get("secret") != "s3cr3t": return 404, json.dumps({"error": {"code": "code_expire", "message": "Code inconnu"}})
        if server["pending"] > 0:
            server["pending"] -= 1
            return 200, json.dumps({"pending": True})
        return 200, json.dumps({"key": "cle-123"})
    if headers.get("Authorization") != "Bearer cle-123" or server["reject_key"]:
        return 401, json.dumps({"error": {"code": "cle_inconnue", "message": "Liseuse non connectée"}})
    if path == "/kobo/api/etat": return 200, json.dumps(FIX[server["view"]])
    if path == "/kobo/api/action":
        v = dict(FIX[server["view"]]); v["changed"] = True
        return 200, json.dumps(v)
    if path == "/kobo/api/oublier": return 200, json.dumps({"ok": True})
    return 404, "{}"

lua.globals().py_http = lambda m, u, h, b: handle(m, u, to_py(h), b)
lua.globals().py_json_encode = lambda t: json.dumps(to_py(t))
def dec(s):
    v = json.loads(s)
    return to_lua(v)
lua.globals().py_json_decode = dec

lua.execute(r'''
package.path = "''' + PLUGIN + r'''/?.lua;" .. package.path
shown, closed, scheduled, settings_store = {}, {}, {}, {}
local function widget(kind)
  local W = {}
  function W:new(o) o = o or {}; o.kind = kind; setmetatable(o, { __index = self }); return o end
  function W:getInputText() return self.typed or "" end
  function W:onShowKeyboard() end
  return W
end
package.preload["gettext"] = function() return function(s) return s end end
package.preload["ui/widget/buttondialog"] = function() return widget("ButtonDialog") end
package.preload["ui/widget/confirmbox"] = function() return widget("ConfirmBox") end
package.preload["ui/widget/infomessage"] = function() return widget("InfoMessage") end
package.preload["ui/widget/inputdialog"] = function() return widget("InputDialog") end
package.preload["datastorage"] = function() return { getSettingsDir = function() return "/settings" end } end
package.preload["luasettings"] = function() return { open = function(_, path)
  return { readSetting = function(_, k) return settings_store[k] end, saveSetting = function(_, k, v) settings_store[k] = v end, flush = function() end } end } end
package.preload["ui/network/manager"] = function() return { runWhenOnline = function(_, cb) cb() end } end
package.preload["ui/uimanager"] = function() return {
  show = function(_, w) table.insert(shown, w) end,
  close = function(_, w) table.insert(closed, w); w.closed = true end,
  scheduleIn = function(_, sec, fn) table.insert(scheduled, { sec = sec, fn = fn }) end,
  unschedule = function(_, fn) for i = #scheduled, 1, -1 do if scheduled[i].fn == fn then table.remove(scheduled, i) end end end,
} end
package.preload["ui/widget/container/widgetcontainer"] = function()
  local WC = {}
  function WC:extend(o) o = o or {}; setmetatable(o, { __index = self }); return o end
  function WC:new(o) o = o or {}; setmetatable(o, { __index = self }); if o.init then o:init() end; return o end
  return WC
end
package.preload["json"] = function() return { encode = py_json_encode, decode = py_json_decode } end
package.preload["logger"] = function() return { warn = function() end, info = function() end } end
package.preload["socketutil"] = function() return { LARGE_BLOCK_TIMEOUT = 10, LARGE_TOTAL_TIMEOUT = 30, set_timeout = function() end, reset_timeout = function() end } end
package.preload["socket"] = function() return { skip = function(n, ...) return select(n + 1, ...) end } end
package.preload["ltn12"] = function() return {
  source = { string = function(s) local done = false; return function() if done then return nil end; done = true; return s end end },
  sink = { table = function(t) return function(chunk) if chunk then table.insert(t, chunk) end; return 1 end end },
} end
package.preload["socket.http"] = function() return { request = function(req)
  local body = nil
  if req.source then local parts = {}; while true do local c = req.source(); if not c then break end; table.insert(parts, c) end; body = table.concat(parts) end
  local code, text = py_http(req.method, req.url, req.headers, body)
  if code == nil then return nil, text end
  req.sink(text)
  return 1, code, {}, "HTTP " .. code
end } end
Sablier = dofile("''' + PLUGIN + r'''/main.lua")
function last(kind) for i = #shown, 1, -1 do if shown[i].kind == kind and not shown[i].closed then return shown[i] end end end
function runScheduled() local s = scheduled; scheduled = {}; for _, x in ipairs(s) do x.fn() end end
function press(dialog, label)
  for _, row in ipairs(dialog.buttons) do for _, b in ipairs(row) do
    if b.text == label or (b.text and b.text:find(label, 1, true)) then
      if b.enabled == false then return "désactivé" end
      b.callback(); return true end end end
  return false
end
function labels(dialog) local out = {}; for _, row in ipairs(dialog.buttons) do for _, b in ipairs(row) do table.insert(out, b.text .. (b.enabled == false and "(off)" or "")) end end; return table.concat(out, " | ") end
''')
G = lua.globals()

# ---------------------------------------------------------------- scénario
menu = lua.eval("{}")
ui = lua.eval("{ menu = { registerToMainMenu = function(_, p) registered = p end } }")
plugin = lua.eval("function(ui) return Sablier:new{ ui = ui, path = '" + PLUGIN + "' } end")(ui)
check(lua.eval("function(p) return registered == p end")(plugin), "le plugin s'inscrit dans le menu principal")
plugin.addToMainMenu(plugin, menu)
check(menu["sablier"] is not None and menu["sablier"]["text"] == "Sablier", "entrée « Sablier » dans le menu (Outils)")

# 1. pas d'adresse : on la demande
menu["sablier"]["callback"]()
ask = G.last("InputDialog")
check(ask is not None and "Adresse" in ask.title, "premier lancement : demande l'adresse du connecteur")
ask.typed = " x.workers.dev/mcp "
lua.eval("function(d) for _, b in ipairs(d.buttons[1]) do if b.text == 'Valider' then b.callback() end end end")(ask)
check(G.settings_store["url"] == "https://x.workers.dev", "adresse nettoyée (https ajouté, /mcp retiré) et gardée")

# 2. appairage
info = G.last("InfoMessage")
check(info is not None and "482 719" in info.text and "x.workers.dev/kobo" in info.text, "appairage : code et adresse affichés")
G.runScheduled(); G.runScheduled()
check(G.settings_store["key"] is None, "en attente tant que le code n'est pas tapé")
G.runScheduled()
check(G.settings_store["key"] == "cle-123", "clé reçue et gardée")
check(info.closed is True, "le message d'appairage se ferme")
main = G.last("ButtonDialog")
check(main is not None, "écran principal affiché après l'appairage")
print("\n--- écran (pas démarrée) ---\n" + main.title + "\n--- " + G.labels(main) + "\n")
check("pas démarrée" in main.title and "À faire :" in main.title and "14:00  Mails (20 min)" in main.title, "pas démarrée : liste des tâches avec heures")
check("Terminer(off)" in G.labels(main) and "Démarrer" in G.labels(main), "pas démarrée : « Démarrer », « Terminer » désactivé")
check("… 2 de plus" in main.title, "file limitée à 5 lignes, le reste compté (7 tâches)")

# 3. en cours
server["view"] = "running"
check(G.press(main, "Démarrer") is True, "Démarrer envoie l'action")
req = server["requests"][-1]
check(req[1] == "/kobo/api/action" and req[2] == {"action": "basculer", "list_id": "main"}, "action « basculer » sur la liste ouverte")
main2 = G.last("ButtonDialog")
print("--- écran (en cours) ---\n" + main2.title + "\n--- " + G.labels(main2) + "\n")
check(main.closed is True and main2 is not main, "l'écran est remplacé, pas empilé")
check("Mails" in main2.title and "fin à 14:20" in main2.title and "reste 15 min" in main2.title, "en cours : heure de fin et temps restant")
check("Pause" in G.labels(main2), "en cours : bouton Pause")

# 4. en pause, dépassement, retard
for v, expect in [("paused", "finirait à"), ("over", "dépassé de 5 min"), ("late", "en retard")]:
    server["view"] = v
    G.press(G.last("ButtonDialog"), "Actualiser")
    d = G.last("ButtonDialog")
    print(f"--- écran ({v}) ---\n" + d.title + "\n")
    check(expect in d.title, f"{v} : « {expect} »")

# 5. actualisation automatique : une seule programmée à la fois
n = len([x for x in G.scheduled.values()])
check(n == 1, f"une seule actualisation programmée ({n})")
before = len(server["requests"])
G.runScheduled()
check(len(server["requests"]) == before + 1 and server["requests"][-1][1] == "/kobo/api/etat", "actualisation toutes les minutes")

# 6. changer de liste
G.press(G.last("ButtonDialog"), "Listes")
picker = G.last("ButtonDialog")
check("Ouvrir une liste" in picker.title and "Maison" in G.labels(picker), "choix de la liste")
G.press(picker, "Maison")
req = server["requests"][-1]
check(req[2]["action"] == "ouvrir" and req[2]["list_id"] != "main", "ouvrir la liste choisie")

# 7. ajouter
G.press(G.last("ButtonDialog"), "Ajouter")
add = G.last("InputDialog")
add.typed = "Linge 20m"
lua.eval("function(d) for _, b in ipairs(d.buttons[1]) do if b.text == 'Ajouter' then b.callback() end end end")(add)
req = server["requests"][-1]
check(req[2]["action"] == "ajouter" and req[2]["title"] == "Linge 20m", "ajout avec durée dans le titre")

# 8. coupure réseau
server["down"] = True
G.press(G.last("ButtonDialog"), "Actualiser")
err = G.last("InfoMessage")
check(err is not None and "Pas de connexion" in err.text, "coupure réseau : message clair")
server["down"] = False

# 9. clé refusée : nouvel appairage
server["reject_key"] = True; server["pending"] = 0
G.plugin = plugin
lua.execute("plugin:refresh()".replace("plugin", "G_plugin")) if False else plugin.refresh(plugin)
check(G.settings_store["key"] is None, "clé refusée : oubliée")
info2 = G.last("InfoMessage")
check(info2 is not None and "482 719" in info2.text, "clé refusée : nouvel appairage proposé")

print("\n" + ("TOUT VA BIEN" if not fails else f"{len(fails)} ÉCHEC(S)"))
sys.exit(1 if fails else 0)

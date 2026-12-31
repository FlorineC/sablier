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
    if path.split("?")[0] == "/kobo/api/etat": return 200, json.dumps({**FIX[server["view"]], **({"lost": True} if server.get("lost") else {})})
    if path == "/kobo/api/action":
        v = dict(FIX[server["view"]]); v["changed"] = True; v["version"] = "1798700000123"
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
package.preload["sablier_screen"] = function()
  local S = {}
  function S:new(o) o.kind = "Screen"; setmetatable(o, { __index = self }); return o end
  function S:update(view, list) self.view = view; self.list = list; self.updates = (self.updates or 0) + 1; self.history = self.history or {}; table.insert(self.history, { pending = view.pending == true, active = list.active and list.active.title or "", running = list.running == true }) end
  return S
end
package.preload["datastorage"] = function() return { getSettingsDir = function() return "/settings" end } end
package.preload["luasettings"] = function() return { open = function(_, path)
  return { readSetting = function(_, k) return settings_store[k] end, isTrue = function(_, k) return settings_store[k] == true end, flipNilOrFalse = function(_, k) settings_store[k] = not settings_store[k] end, saveSetting = function(_, k, v) settings_store[k] = v end, flush = function() end } end } end
online = true
standby_prevented = 0
registered_actions = {}
package.preload["dispatcher"] = function() return { registerAction = function(_, name, spec) registered_actions[name] = spec end } end
package.preload["ui/elements/filemanager_menu_order"] = function() return { tools = { "read_timer", "calibre" } } end
package.preload["ui/elements/reader_menu_order"] = function() return { tools = { "read_timer", "calibre" } } end
clock = 0
function later() clock = clock + 5000 end -- le temps de lire l'écran
package.preload["ui/time"] = function() return {
  now = function() clock = clock + 250; return clock end,
  since = function(t) clock = clock + 250; return clock - t end,
  to_ms = function(t) return t end,
  ms = function(m) return m end,
} end
package.preload["pluginshare"] = function() return {} end
package.preload["ui/network/manager"] = function() return { runWhenOnline = function(_, cb) cb() end, isOnline = function() return online end } end
package.preload["ui/uimanager"] = function() return {
  show = function(_, w) table.insert(shown, w) end,
  close = function(_, w) table.insert(closed, w); w.closed = true end,
  forceRePaint = function() end,
  preventStandby = function() standby_prevented = standby_prevented + 1 end,
  allowStandby = function() standby_prevented = standby_prevented - 1 end,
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
check(menu["sablier"] is not None and menu["sablier"]["text"] == "Sablier", "entrée « Sablier » dans le menu Outils")
fm = lua.eval('require("ui/elements/filemanager_menu_order")')
rd = lua.eval('require("ui/elements/reader_menu_order")')
check(fm.tools[1] == "sablier" and fm.tools[2].startswith("---") and fm.tools[3] == "read_timer" and rd.tools[1] == "sablier", "Sablier en tête des Outils, suivi d'un séparateur")
plugin.addToMainMenu(plugin, menu)
check(len([v for v in fm.tools.values() if v == "sablier"]) == 1, "pas de doublon si le menu est reconstruit")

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
screen = G.last("Screen")
check(screen is not None and screen.list.name == "Ma liste", "écran Sablier affiché après l'appairage, liste ouverte")
check(screen.covers_fullscreen is not False, "plein écran")

# actions de l'écran
server["view"] = "running"
G.later(); screen.actions.basculer()
req = server["requests"][-1]
check(req[1] == "/kobo/api/action" and req[2] == {"action": "basculer", "list_id": "main", "task_id": FIX["idle"]["lists"][0]["queue"][0]["id"]}, "Démarrer : action « basculer » sur la liste ouverte et la tâche affichée")
check(lua.eval("function(a, b) return a == b end")(G.last("Screen"), screen) and screen.list.active.title == "Mails", "l'écran est mis à jour, pas empilé")
G.later(); screen.actions.terminer()
check(server["requests"][-1][2]["action"] == "terminer", "Terminer")
check(server["requests"][-1][2]["task_id"] == FIX["running"]["lists"][0]["active"]["id"], "Terminer vise la tâche affichée")
check(server["requests"][-1][2]["apres"] == "1798700000123", "l'écriture précédente est attendue avant l'action suivante")
G.later(); screen.actions.passer()
check(server["requests"][-1][2]["action"] == "passer", "Passer")

# actualisation automatique : une seule programmée à la fois
n = len([x for x in G.scheduled.values()])
check(n == 1, f"une seule actualisation programmée ({n})")
before = len(server["requests"])
G.runScheduled()
check(len(server["requests"]) == before + 1 and server["requests"][-1][1] == "/kobo/api/etat?apres=1798700000123", "actualisation toutes les minutes, après l'écriture en attente")
plugin.refresh(plugin)
check(server["requests"][-1][1] == "/kobo/api/etat", "écriture arrivée : plus rien à attendre")
server["down"] = True; G.later(); screen.actions.terminer(); server["down"] = False
server["lost"] = True; plugin.refresh(plugin); server["lost"] = False
check("pas été enregistrée" in G.last("InfoMessage").text, "écriture perdue : message")

# appui resté en attente pendant l'échange (l'écran ne répond pas) : traité juste après, il viserait la tâche suivante
n = lambda: len([r for r in server["requests"] if r[1] == "/kobo/api/action"])
G.later(); before = n()
screen.actions.terminer(); screen.actions.terminer()
check(n() == before + 1, "appui doublé pendant l'échange : ignoré")
G.later(); screen.actions.terminer()
check(n() == before + 2, "appui suivant, une fois l'écran à jour : pris en compte")

# réponse perdue : l'appui refait vise toujours la même tâche ; l'actualisation automatique continue
G.later(); server["down"] = True; screen.actions.terminer(); server["down"] = False
lost_id = server["requests"][-1][2]["task_id"]
G.later(); screen.actions.terminer()
check(server["requests"][-1][2]["task_id"] == lost_id, "réponse perdue : l'appui refait vise la même tâche")
errors = len(list(G.shown.values()))
server["down"] = True; G.runScheduled(); server["down"] = False
check(len(list(G.shown.values())) == errors, "… sans message à chaque minute")
check(len(list(G.scheduled.values())) == 1, "actualisation automatique en échec : réessayée une minute après")

# veille : empêchée tant que l'écran est ouvert ; au réveil, actualisation
PS = lua.eval('require("pluginshare")')
check(PS.pause_auto_suspend is True and G.standby_prevented == 1, "pas de mise en veille automatique tant que Sablier est ouvert")
G.online = False
before = len(server["requests"])
G.runScheduled()
check(len(server["requests"]) == before and len(list(G.scheduled.values())) == 1, "Wi-Fi coupée : pas d'actualisation automatique (ni de question), réessai plus tard")
G.online = True
G.scheduled = lua.table()
plugin.onResume(plugin)
G.runScheduled()
check(server["requests"][-1][1].split("?")[0] == "/kobo/api/etat", "au réveil : écran actualisé")

# 6. changer de liste
screen.actions.listes()
picker = G.last("ButtonDialog")
check("Ouvrir une liste" in picker.title and "Maison" in G.labels(picker), "choix de la liste")
G.press(picker, "Maison")
req = server["requests"][-1]
check(req[2]["action"] == "ouvrir" and req[2]["list_id"] != "main", "ouvrir la liste choisie")

# 7. ajouter
screen.actions.ajouter()
add = G.last("InputDialog")
add.typed = "Linge 20m"
lua.eval("function(d) for _, b in ipairs(d.buttons[1]) do if b.text == 'Ajouter' then b.callback() end end end")(add)
req = server["requests"][-1]
check(req[2]["action"] == "ajouter" and req[2]["title"] == "Linge 20m", "ajout avec durée dans le titre")

# menu « ··· »
screen.actions.menu()
m = G.last("ButtonDialog")
check("Déconnecter cette liseuse" in G.labels(m) and "Fermer Sablier" in G.labels(m), "menu ··· : déconnecter, fermer")
print("   chrono : " + m.title.replace("\n", " / "))
check("Dernier échange" in m.title and "en tout" in m.title and "Wi-Fi" in m.title and "affichage" in m.title, "menu ··· : durées du dernier échange (Wi-Fi, échange, affichage)")
G.press(m, "Annuler")
G.later(); screen.actions.terminer()
screen.actions.menu()
G.press(G.last("ButtonDialog"), "Fermer Sablier")
check(PS.pause_auto_suspend is False and G.standby_prevented == 0, "Sablier fermé : mise en veille habituelle rétablie")
# Sablier fermé puis rouvert ailleurs (KOReader crée une autre instance à l'ouverture d'un livre)
other = lua.eval("function(ui) return Sablier:new{ ui = ui, path = '" + PLUGIN + "' } end")(ui)
other.open(other)
check(server["requests"][-1][1] == "/kobo/api/etat?apres=1798700000123", "rouvert depuis un livre : l'écriture en cours est attendue")
other.closeMain(other)
G.later(); screen.actions.basculer()  # rouvre l'écran (comme une action après fermeture)
screen = G.last("Screen")

# 8. coupure réseau
server["down"] = True
screen.actions.actualiser()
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

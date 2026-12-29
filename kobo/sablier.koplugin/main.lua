--[[
Sablier sur liseuse : un plugin KOReader qui affiche tes listes Sablier et agit dessus.

Il parle à l'API « liseuse » du connecteur Sablier (connector/src/kobo.ts) :
  - appairage : le plugin affiche un code, Florine le tape sur <connecteur>/kobo depuis un ordinateur ou
    un téléphone, puis le plugin reçoit sa clé (gardée dans settings/sablier.lua) ;
  - GET  /kobo/api/etat   : les listes, prêtes à afficher ;
  - POST /kobo/api/action : basculer, terminer, passer, ajouter, ouvrir.

Écran pensé pour l'encre électronique : pas de minuteur qui défile, l'heure de fin ; actualisation
toutes les minutes tant que l'écran est ouvert, et à chaque action.
]]
local ButtonDialog = require("ui/widget/buttondialog")
local ConfirmBox = require("ui/widget/confirmbox")
local DataStorage = require("datastorage")
local InfoMessage = require("ui/widget/infomessage")
local InputDialog = require("ui/widget/inputdialog")
local LuaSettings = require("luasettings")
local NetworkMgr = require("ui/network/manager")
local PluginShare = require("pluginshare")
local UIManager = require("ui/uimanager")
local WidgetContainer = require("ui/widget/container/widgetcontainer")
local SablierScreen = require("sablier_screen")
local http = require("socket.http")
local json = require("json")
local logger = require("logger")
local ltn12 = require("ltn12")
local socket = require("socket")
local socketutil = require("socketutil")
local time = require("ui/time")
local _ = require("gettext")

local REFRESH_SEC = 60
local PAIR_POLL_SEC = 3

local Sablier = WidgetContainer:extend{
    name = "sablier",
    is_doc_only = false,
}

-- ------------------------------------------------------------------ outils
-- Les bibliothèques JSON représentent parfois « null » par une valeur spéciale : on ne garde que les vrais types.
local function str(v) return type(v) == "string" and v or nil end
local function tbl(v) return type(v) == "table" and v or nil end
local function num(v) return type(v) == "number" and v or nil end

local function trimUrl(url)
    url = (url or ""):gsub("%s+", ""):gsub("/+$", ""):gsub("/mcp$", ""):gsub("/kobo$", "")
    if url ~= "" and not url:match("^https?://") then url = "https://" .. url end
    return url
end

-- ------------------------------------------------------------------ démarrage
function Sablier:init()
    self.settings = LuaSettings:open(DataStorage:getSettingsDir() .. "/sablier.lua")
    local ok, cfg = pcall(dofile, self.path .. "/config.lua")
    self.url = trimUrl(self.settings:readSetting("url") or (ok and type(cfg) == "table" and cfg.url) or "")
    self.key = self.settings:readSetting("key")
    self.ui.menu:registerToMainMenu(self)
end

-- « Sablier » en tête du menu Outils (explorateur de fichiers et lecture), suivi d'un séparateur
local SEPARATOR = "----------------------------"
local function putFirstInTools(module)
    local ok, order = pcall(require, module)
    local tools = ok and type(order) == "table" and order.tools
    if type(tools) ~= "table" or tools[1] == "sablier" then return end
    for i = #tools, 1, -1 do
        if tools[i] == "sablier" then table.remove(tools, i) end
    end
    table.insert(tools, 1, SEPARATOR)
    table.insert(tools, 1, "sablier")
end

function Sablier:addToMainMenu(menu_items)
    putFirstInTools("ui/elements/filemanager_menu_order")
    putFirstInTools("ui/elements/reader_menu_order")
    menu_items.sablier = {
        text = _("Sablier"),
        sorting_hint = "tools",
        callback = function() self:open() end,
    }
end

function Sablier:save()
    self.settings:saveSetting("url", self.url)
    self.settings:saveSetting("key", self.key)
    self.settings:flush()
end

-- Ouvre Sablier : adresse du connecteur, puis appairage, puis l'écran principal.
function Sablier:open()
    if self.url == "" then return self:askUrl() end
    NetworkMgr:runWhenOnline(function()
        if not self.key then return self:pair() end
        self:refresh()
    end)
end

function Sablier:askUrl()
    local dialog
    dialog = InputDialog:new{
        title = _("Adresse du connecteur Sablier"),
        input = self.url ~= "" and self.url or "https://",
        input_hint = "https://sablier-connecteur.….workers.dev",
        description = _("La même adresse que le connecteur dans Claude, sans /mcp."),
        buttons = {{
            { text = _("Annuler"), id = "close", callback = function() UIManager:close(dialog) end },
            { text = _("Valider"), is_enter_default = true, callback = function()
                self.url = trimUrl(dialog:getInputText())
                UIManager:close(dialog)
                if self.url == "" then return end
                self:save()
                self:open()
            end },
        }},
    }
    UIManager:show(dialog)
    dialog:onShowKeyboard()
end

-- ------------------------------------------------------------------ réseau
-- Renvoie (données) ou (nil, message d'erreur, code HTTP).
function Sablier:request(method, path, body)
    local sink = {}
    local headers = { ["Accept"] = "application/json" }
    local source
    if method == "POST" then
        local data = json.encode(body or {})
        source = ltn12.source.string(data)
        headers["Content-Type"] = "application/json"
        headers["Content-Length"] = tostring(#data)
    end
    if self.key then headers["Authorization"] = "Bearer " .. self.key end
    socketutil:set_timeout(socketutil.LARGE_BLOCK_TIMEOUT, socketutil.LARGE_TOTAL_TIMEOUT)
    local code = socket.skip(1, http.request{
        url = self.url .. path,
        method = method,
        headers = headers,
        source = source,
        sink = ltn12.sink.table(sink),
    })
    socketutil:reset_timeout()
    if type(code) ~= "number" then
        logger.warn("Sablier : pas de réponse", path, code)
        return nil, _("Pas de connexion au connecteur") .. " (" .. tostring(code) .. ")"
    end
    local ok, data = pcall(json.decode, table.concat(sink))
    if not ok then data = nil end
    if code >= 200 and code < 300 and tbl(data) then return data end
    local err = tbl(data) and tbl(data.error)
    return nil, (err and str(err.message)) or (_("Erreur du connecteur") .. " " .. code), code
end

function Sablier:showError(message)
    UIManager:show(InfoMessage:new{ text = message })
end

-- ------------------------------------------------------------------ appairage
function Sablier:pair()
    local start, err = self:request("POST", "/kobo/api/appairer")
    if not start then return self:showError(err) end
    local code = str(start.code) or ""
    local shown = code:sub(1, 3) .. " " .. code:sub(4)
    local waiting = true
    local box = InfoMessage:new{
        text = _("Sur ton ordinateur ou ton téléphone, ouvre :") .. "\n" .. (str(start.url) or (self.url .. "/kobo"))
            .. "\n\n" .. _("et tape le code :") .. "\n" .. shown
            .. "\n\n" .. _("(valable 10 minutes ; touche l'écran pour annuler)"),
        dismiss_callback = function() waiting = false end,
    }
    UIManager:show(box)
    local deadline = os.time() + (num(start.expires_in) or 600)
    local poll
    poll = function()
        if not waiting then return end
        local r, poll_err, status = self:request("POST", "/kobo/api/appairer/attendre", { code = code, secret = start.secret })
        if r and str(r.key) then
            waiting = false
            UIManager:close(box)
            self.key = r.key
            self:save()
            return self:refresh()
        end
        -- code expiré côté connecteur, ou délai passé (une coupure réseau passagère, elle, est réessayée)
        if status == 404 or os.time() > deadline then
            waiting = false
            UIManager:close(box)
            return self:showError(_("Code expiré : relance Sablier pour en avoir un nouveau."))
        end
        UIManager:scheduleIn(PAIR_POLL_SEC, poll)
    end
    UIManager:scheduleIn(PAIR_POLL_SEC, poll)
end

function Sablier:forget()
    UIManager:show(ConfirmBox:new{
        text = _("Déconnecter cette liseuse de Sablier ? Il faudra refaire l'appairage."),
        ok_text = _("Déconnecter"),
        ok_callback = function()
            self:request("POST", "/kobo/api/oublier")
            self.key = nil
            self:save()
            self:closeMain()
        end,
    })
end

-- ------------------------------------------------------------------ écran principal
function Sablier:openList(view)
    local lists = tbl(view.lists) or {}
    for __, l in ipairs(lists) do
        if l.id == self.list_id then return l end
    end
    for __, l in ipairs(lists) do
        if l.open == true then return l end
    end
    return lists[1]
end

-- Tant que l'écran Sablier est ouvert, la liseuse ne se met pas en veille toute seule (sinon la Wi-Fi
-- se coupe et l'écran n'est plus à jour) ; elle reprend sa mise en veille habituelle à la fermeture.
function Sablier:keepAwake(on)
    if on == (self.awake or false) then return end
    self.awake = on
    PluginShare.pause_auto_suspend = on
    if on then UIManager:preventStandby() else UIManager:allowStandby() end
end

function Sablier:closeMain()
    UIManager:unschedule(self.auto_refresh)
    self:keepAwake(false)
    if self.screen then
        UIManager:close(self.screen)
        self.screen = nil
    end
end

-- Au réveil (bouton marche, couverture) : Wi-Fi rallumée si besoin, puis écran actualisé.
function Sablier:onResume()
    if self.screen then UIManager:scheduleIn(1, function() self:refresh() end) end
end

-- Affiche la vue : ouvre l'écran Sablier, ou le met à jour s'il est déjà ouvert.
function Sablier:show(view)
    local l = self:openList(view)
    if not l then return self:showError(_("Aucune liste.")) end
    self.list_id = l.id
    self.view = view
    if self.screen then
        self.screen:update(view, l)
    else
        self.screen = SablierScreen:new{
            view = view,
            list = l,
            actions = {
                basculer = function() self:act("basculer") end,
                terminer = function() self:act("terminer") end,
                passer = function() self:act("passer") end,
                ajouter = function() self:askTask() end,
                listes = function() self:chooseList(self.view) end,
                actualiser = function() self:refresh() end,
                menu = function() self:moreMenu() end,
                fermer = function() self:closeMain() end,
            },
        }
        UIManager:show(self.screen)
    end
    self:keepAwake(true)
    UIManager:unschedule(self.auto_refresh)
    -- actualisation régulière : seulement si la Wi-Fi est là (pas de question toutes les minutes)
    self.auto_refresh = self.auto_refresh or function()
        if not self.screen then return end
        if NetworkMgr:isOnline() then return self:refresh() end
        UIManager:scheduleIn(REFRESH_SEC, self.auto_refresh)
    end
    UIManager:scheduleIn(REFRESH_SEC, self.auto_refresh)
end

function Sablier:moreMenu()
    local menu
    menu = ButtonDialog:new{
        title = self.last_chrono and (_("Dernier échange") .. "\n" .. self.last_chrono) or _("Pas encore d'échange chronométré."),
        title_align = "left",
        buttons = {
            {{ text = _("Déconnecter cette liseuse"), callback = function() UIManager:close(menu); self:forget() end }},
            {{ text = _("Fermer Sablier"), callback = function() UIManager:close(menu); self:closeMain() end }},
            {{ text = _("Annuler"), callback = function() UIManager:close(menu) end }},
        },
    }
    UIManager:show(menu)
end

function Sablier:handle(view, err, code)
    if view then return self:show(view) end
    if code == 401 then
        self.key = nil
        self:save()
        self:closeMain()
        return self:pair()
    end
    self:showError(err)
end

-- Chronomètre de chaque échange avec le connecteur : où passent les secondes sur la liseuse ?
-- Écrit dans le journal de KOReader (crash.log) et affiché dans le menu « ··· ».
local function seconds(fts) return (string.format("%.1f s", time.to_ms(fts) / 1000):gsub("%.", ",")) end

function Sablier:exchange(name, method, path, body)
    local t0 = time.now()
    -- Wi-Fi coupée (veille, économie d'énergie) : KOReader la rallume avant (ou le propose).
    NetworkMgr:runWhenOnline(function()
        local online = time.since(t0)
        local t1 = time.now()
        local view, err, code = self:request(method, path, body)
        local http = time.since(t1)
        local t2 = time.now()
        self:handle(view, err, code)
        if view then UIManager:forceRePaint() end
        local server = view and num(view.server_ms)
        self.last_chrono = string.format("%s : %s en tout — Wi-Fi %s · échange %s%s · affichage %s",
            name, seconds(time.since(t0)), seconds(online), seconds(http),
            server and (" (dont connecteur " .. seconds(time.ms(server)) .. ")") or "", seconds(time.since(t2)))
        logger.info("Sablier chrono", self.last_chrono)
    end)
end

function Sablier:refresh()
    self:exchange("actualiser", "GET", "/kobo/api/etat")
end

function Sablier:act(action, extra)
    local body = { action = action, list_id = self.list_id }
    for k, v in pairs(extra or {}) do body[k] = v end
    self:exchange(action, "POST", "/kobo/api/action", body)
end

function Sablier:askTask()
    local dialog
    dialog = InputDialog:new{
        title = _("Nouvelle tâche"),
        input_hint = _("Titre (et durée : « Linge 20m »)"),
        buttons = {{
            { text = _("Annuler"), id = "close", callback = function() UIManager:close(dialog) end },
            { text = _("Ajouter"), is_enter_default = true, callback = function()
                local title = dialog:getInputText()
                UIManager:close(dialog)
                if title and title:match("%S") then self:act("ajouter", { title = title }) end
            end },
        }},
    }
    UIManager:show(dialog)
    dialog:onShowKeyboard()
end

function Sablier:chooseList(view)
    local picker
    local buttons = {}
    for __, l in ipairs(tbl(view.lists) or {}) do
        local mark = l.running == true and ("  · " .. _("en cours")) or ""
        table.insert(buttons, {{
            text = (l.id == self.list_id and "● " or "") .. (str(l.name) or "") .. mark,
            callback = function()
                UIManager:close(picker)
                self.list_id = l.id
                self:act("ouvrir")
            end,
        }})
    end
    table.insert(buttons, {{ text = _("Annuler"), callback = function() UIManager:close(picker) end }})
    picker = ButtonDialog:new{ title = _("Ouvrir une liste"), buttons = buttons }
    UIManager:show(picker)
end

return Sablier

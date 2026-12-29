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
local UIManager = require("ui/uimanager")
local WidgetContainer = require("ui/widget/container/widgetcontainer")
local http = require("socket.http")
local json = require("json")
local logger = require("logger")
local ltn12 = require("ltn12")
local socket = require("socket")
local socketutil = require("socketutil")
local _ = require("gettext")

local REFRESH_SEC = 60
local PAIR_POLL_SEC = 3
local QUEUE_SHOWN = 5

local Sablier = WidgetContainer:extend{
    name = "sablier",
    is_doc_only = false,
}

-- ------------------------------------------------------------------ outils
-- Les bibliothèques JSON représentent parfois « null » par une valeur spéciale : on ne garde que les vrais types.
local function str(v) return type(v) == "string" and v or nil end
local function tbl(v) return type(v) == "table" and v or nil end
local function num(v) return type(v) == "number" and v or nil end

local function minutesText(sec)
    local m = math.floor(math.abs(sec) / 60 + 0.5)
    if m >= 60 then
        local h, r = math.floor(m / 60), m % 60
        return r > 0 and string.format("%d h %02d", h, r) or string.format("%d h", h)
    end
    return string.format("%d min", m)
end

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

function Sablier:addToMainMenu(menu_items)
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

-- Le texte de l'écran : la tâche en cours en grand, puis les suivantes avec leur heure.
function Sablier:describe(view, l)
    local lines = {}
    local state = l.running == true and _("en cours") or (tbl(l.active) and _("en pause") or _("pas démarrée"))
    table.insert(lines, (str(l.name) or "") .. " — " .. state .. "   " .. (str(view.now) or ""))
    table.insert(lines, "")
    local a = tbl(l.active)
    if a then
        table.insert(lines, str(a.title) or "")
        local rem = num(a.remaining_sec) or 0
        if rem < 0 then
            table.insert(lines, _("dépassé de") .. " " .. minutesText(rem))
        elseif l.running == true then
            table.insert(lines, _("fin à") .. " " .. (str(a["end"]) or "?") .. " · " .. _("reste") .. " " .. minutesText(rem))
        else
            table.insert(lines, _("reste") .. " " .. minutesText(rem) .. " · " .. _("finirait à") .. " " .. (str(a["end"]) or "?"))
        end
    else
        table.insert(lines, _("Aucune tâche en cours."))
    end
    if str(l.finish_by) then
        table.insert(lines, _("Fin voulue") .. " " .. l.finish_by .. (l.late == true and (" — " .. _("en retard")) or ""))
    end
    local queue = tbl(l.queue) or {}
    if #queue > 0 then
        table.insert(lines, "")
        table.insert(lines, a and _("Ensuite :") or _("À faire :"))
        for i = 1, math.min(#queue, QUEUE_SHOWN) do
            local t = queue[i]
            table.insert(lines, (str(t.start) or "") .. "  " .. (str(t.title) or "") .. " (" .. minutesText(num(t.remaining_sec) or 0) .. ")")
        end
        local more = #queue - QUEUE_SHOWN + (num(l.more) or 0)
        if more > 0 then table.insert(lines, "… " .. more .. " " .. _("de plus")) end
    end
    if str(l["end"]) then
        table.insert(lines, "")
        table.insert(lines, _("Fin de la liste vers") .. " " .. l["end"])
    end
    return table.concat(lines, "\n")
end

function Sablier:closeMain()
    UIManager:unschedule(self.auto_refresh)
    if self.dialog then
        UIManager:close(self.dialog)
        self.dialog = nil
    end
end

function Sablier:show(view)
    self:closeMain()
    local l = self:openList(view)
    if not l then return self:showError(_("Aucune liste.")) end
    self.list_id = l.id
    local has_task = tbl(l.active) or #(tbl(l.queue) or {}) > 0
    local play = l.running == true and _("Pause") or (tbl(l.active) and _("Reprendre") or _("Démarrer"))
    self.dialog = ButtonDialog:new{
        title = self:describe(view, l),
        title_align = "left",
        buttons = {
            {
                { text = play, enabled = has_task and true or false, callback = function() self:act("basculer") end },
                { text = _("Terminer"), enabled = tbl(l.active) and true or false, callback = function() self:act("terminer") end },
                { text = _("Passer"), enabled = #(tbl(l.queue) or {}) > 0 and true or false, callback = function() self:act("passer") end },
            },
            {
                { text = _("Ajouter"), callback = function() self:askTask() end },
                { text = _("Listes"), callback = function() self:chooseList(view) end },
                { text = _("Actualiser"), callback = function() self:refresh() end },
            },
            {
                { text = _("Déconnecter"), callback = function() self:forget() end },
                { text = _("Fermer"), callback = function() self:closeMain() end },
            },
        },
    }
    UIManager:show(self.dialog)
    self.auto_refresh = self.auto_refresh or function() if self.dialog then self:refresh() end end
    UIManager:scheduleIn(REFRESH_SEC, self.auto_refresh)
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

function Sablier:refresh()
    self:handle(self:request("GET", "/kobo/api/etat"))
end

function Sablier:act(action, extra)
    local body = { action = action, list_id = self.list_id }
    for k, v in pairs(extra or {}) do body[k] = v end
    self:handle(self:request("POST", "/kobo/api/action", body))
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

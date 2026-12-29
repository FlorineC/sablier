--[[
L'écran Sablier, plein écran, sur le modèle de l'appli : en haut la liste ouverte, puis la carte
« Maintenant » (état, titre, grand temps restant, barre de progression, heure de fin, boutons), puis la
file des tâches suivantes avec leurs heures, et une barre d'actions en bas.

Noir et blanc, traits nets, gros boutons : pensé pour l'encre électronique (Kobo Mini, 600 × 800).
L'écran ne fait qu'afficher : les actions sont des fonctions données par main.lua.
]]
local Blitbuffer = require("ffi/blitbuffer")
local Button = require("ui/widget/button")
local Device = require("device")
local Font = require("ui/font")
local FrameContainer = require("ui/widget/container/framecontainer")
local Geom = require("ui/geometry")
local HorizontalGroup = require("ui/widget/horizontalgroup")
local HorizontalSpan = require("ui/widget/horizontalspan")
local InputContainer = require("ui/widget/container/inputcontainer")
local LeftContainer = require("ui/widget/container/leftcontainer")
local LineWidget = require("ui/widget/linewidget")
local OverlapGroup = require("ui/widget/overlapgroup")
local ProgressWidget = require("ui/widget/progresswidget")
local RightContainer = require("ui/widget/container/rightcontainer")
local Size = require("ui/size")
local TextBoxWidget = require("ui/widget/textboxwidget")
local TextWidget = require("ui/widget/textwidget")
local UIManager = require("ui/uimanager")
local VerticalGroup = require("ui/widget/verticalgroup")
local VerticalSpan = require("ui/widget/verticalspan")
local _ = require("gettext")
local Screen = Device.screen

local BLACK, WHITE, GRAY = Blitbuffer.COLOR_BLACK, Blitbuffer.COLOR_WHITE, Blitbuffer.COLOR_DARK_GRAY

local function str(v) return type(v) == "string" and v or nil end
local function tbl(v) return type(v) == "table" and v or nil end
local function num(v) return type(v) == "number" and v or nil end

-- « 15 min », « 1 h 05 »
local function duration(sec)
    local m = math.floor(math.abs(sec) / 60 + 0.5)
    if m >= 60 then
        local h, r = math.floor(m / 60), m % 60
        return r > 0 and string.format("%d h %02d", h, r) or string.format("%d h", h)
    end
    return string.format("%d min", m)
end

local SablierScreen = InputContainer:extend{
    view = nil, -- la vue de l'API (/kobo/api/etat)
    list = nil, -- la liste affichée (une des listes de la vue)
    actions = nil, -- { basculer, terminer, passer, ajouter, listes, actualiser, menu, fermer }
    covers_fullscreen = true,
}

function SablierScreen:init()
    self.width = Screen:getWidth()
    self.height = Screen:getHeight()
    self.dimen = Geom:new{ x = 0, y = 0, w = self.width, h = self.height }
    if Device:hasKeys() then
        self.key_events = { Close = { { Device.input.group.Back } } }
    end
    self:build()
end

function SablierScreen:onClose()
    if self.actions.fermer then self.actions.fermer() end
    return true
end

-- Bouton arrondi, comme ceux de l'appli
function SablierScreen:button(text, callback, opts)
    opts = opts or {}
    return Button:new{
        text = text,
        callback = callback,
        enabled = opts.enabled ~= false,
        width = opts.width,
        bordersize = opts.primary and Size.border.thick or Size.border.button,
        radius = Size.radius.button,
        padding = Size.padding.button,
        padding_v = Screen:scaleBySize(opts.tall or 14),
        margin = 0,
        text_font_face = "cfont",
        text_font_size = opts.size or 22,
        text_font_bold = opts.primary or false,
        background = WHITE,
        show_parent = self,
    }
end

-- Boutons répartis sur toute la largeur : specs = { { texte, action, options }, … }
function SablierScreen:row(specs, width)
    local gap = Size.padding.default
    local each = math.floor((width - gap * (#specs - 1)) / #specs)
    local group = HorizontalGroup:new{}
    for i, spec in ipairs(specs) do
        local opts = spec[3] or {}
        opts.width = each
        table.insert(group, self:button(spec[1], spec[2], opts))
        if i < #specs then table.insert(group, HorizontalSpan:new{ width = gap }) end
    end
    return group
end

function SablierScreen:build()
    local view, l, act = self.view, self.list, self.actions
    local margin = Size.padding.large
    local inner = self.width - 2 * margin
    local body = VerticalGroup:new{ align = "left" }

    -- en-tête : liste ouverte (touchable) et heure
    local header = OverlapGroup:new{
        dimen = Geom:new{ w = inner, h = Screen:scaleBySize(44) },
        LeftContainer:new{
            dimen = Geom:new{ w = inner, h = Screen:scaleBySize(44) },
            Button:new{
                text = (str(l.name) or "") .. "  ▾",
                callback = act.listes,
                bordersize = 0, padding = 0, margin = 0,
                text_font_face = "tfont", text_font_size = 22, text_font_bold = true,
                show_parent = self,
            },
        },
        RightContainer:new{
            dimen = Geom:new{ w = inner, h = Screen:scaleBySize(44) },
            TextWidget:new{ text = str(view.now) or "", face = Font:getFace("cfont", 20) },
        },
    }
    table.insert(body, header)
    table.insert(body, LineWidget:new{ dimen = Geom:new{ w = inner, h = Size.line.thick }, background = BLACK })
    table.insert(body, VerticalSpan:new{ width = Size.padding.large })

    -- carte « Maintenant »
    local a = tbl(l.active)
    local next_task = (not a) and tbl(l.queue) and l.queue[1] or nil
    local shown = a or next_task
    local card_w = inner
    local pad = Size.padding.large
    local text_w = card_w - 2 * pad - 2 * Size.border.thick
    local card = VerticalGroup:new{ align = "left" }
    local label
    if a then
        label = l.running == true and _("EN COURS") or _("EN PAUSE")
        if (num(a.remaining_sec) or 0) <= 0 then label = _("TEMPS ÉCOULÉ") end
    else
        label = shown and _("PROCHAINE") or _("RIEN À FAIRE")
    end
    table.insert(card, TextWidget:new{ text = label, face = Font:getFace("cfont", 15), bold = true, fgcolor = GRAY })
    table.insert(card, VerticalSpan:new{ width = Size.padding.small })
    if shown then
        table.insert(card, TextBoxWidget:new{
            text = str(shown.title) or "",
            face = Font:getFace("tfont", 40),
            bold = true,
            width = text_w,
            height_adjust = true,
            height = Screen:scaleBySize(110),
            height_overflow_show_ellipsis = true,
        })
        table.insert(card, VerticalSpan:new{ width = Size.padding.default })
        -- grand temps restant
        local rem = num(shown.remaining_sec) or 0
        local big = rem < 0 and ("+" .. duration(rem)) or duration(rem)
        table.insert(card, TextWidget:new{ text = big, face = Font:getFace("tfont", 52), bold = true })
        -- progression
        local total = (num(shown.minutes) or 0) * 60
        if a and total > 0 then
            local pct = math.max(0, math.min(1, 1 - math.max(0, rem) / total))
            table.insert(card, VerticalSpan:new{ width = Size.padding.small })
            table.insert(card, ProgressWidget:new{
                width = text_w, height = Screen:scaleBySize(12), percentage = pct,
                margin_h = 0, margin_v = 0, radius = Screen:scaleBySize(6),
                bordersize = Size.border.thin, fillcolor = BLACK, bgcolor = WHITE,
            })
        end
        table.insert(card, VerticalSpan:new{ width = Size.padding.default })
        local info
        if a and l.running == true and rem > 0 then
            info = _("fin à") .. " " .. (str(a["end"]) or "?") .. "  ·  " .. _("prévu") .. " " .. duration(total)
        elseif a and rem > 0 then
            info = _("finirait à") .. " " .. (str(a["end"]) or "?") .. "  ·  " .. _("prévu") .. " " .. duration(total)
        elseif a then
            info = _("dépassé") .. "  ·  " .. _("prévu") .. " " .. duration(total)
        else
            info = _("de") .. " " .. (str(shown.start) or "?") .. " " .. _("à") .. " " .. (str(shown["end"]) or "?")
        end
        table.insert(card, TextWidget:new{ text = info, face = Font:getFace("cfont", 18), max_width = text_w })
        table.insert(card, VerticalSpan:new{ width = Size.padding.large })
        local play = l.running == true and _("Pause") or (a and _("Reprendre") or _("Démarrer"))
        table.insert(card, self:row({
            { play, act.basculer, { primary = true, size = 26, tall = 20 } },
            { _("Terminer"), act.terminer, { enabled = a ~= nil, size = 24, tall = 20 } },
            { _("Passer"), act.passer, { enabled = #(tbl(l.queue) or {}) > (a and 0 or 1), size = 24, tall = 20 } },
        }, text_w))
    else
        table.insert(card, TextWidget:new{ text = _("La liste est vide."), face = Font:getFace("cfont", 20) })
    end
    table.insert(body, FrameContainer:new{
        width = card_w,
        bordersize = Size.border.thick,
        radius = Size.radius.window,
        padding = pad,
        background = WHITE,
        card,
    })

    -- heure de fin voulue
    if str(l.finish_by) then
        table.insert(body, VerticalSpan:new{ width = Size.padding.default })
        local late = l.late == true and ("  —  " .. _("en retard")) or ""
        table.insert(body, TextWidget:new{ text = "⏱ " .. _("Fin voulue") .. " " .. l.finish_by .. late, face = Font:getFace("cfont", 18), bold = l.late == true, max_width = inner })
    end

    -- file d'attente
    local queue = tbl(l.queue) or {}
    local first = a and 1 or 2
    local footer_h = Screen:scaleBySize(64)
    local used = body:getSize().h + Size.padding.large * 2
    body:resetLayout()
    local row_h = Screen:scaleBySize(46)
    local room = math.max(0, math.floor((self.height - used - footer_h - Screen:scaleBySize(40)) / row_h))
    if #queue >= first then
        table.insert(body, VerticalSpan:new{ width = Size.padding.large })
        table.insert(body, TextWidget:new{ text = _("ENSUITE"), face = Font:getFace("cfont", 15), bold = true, fgcolor = GRAY })
        table.insert(body, VerticalSpan:new{ width = Size.padding.small })
        local shown_rows = 0
        for i = first, #queue do
            if shown_rows >= room then break end
            local t = queue[i]
            local time_w = Screen:scaleBySize(62)
            local dur_w = Screen:scaleBySize(80)
            table.insert(body, LineWidget:new{ dimen = Geom:new{ w = inner, h = Size.line.thin }, background = GRAY })
            table.insert(body, OverlapGroup:new{
                dimen = Geom:new{ w = inner, h = row_h },
                LeftContainer:new{
                    dimen = Geom:new{ w = inner, h = row_h },
                    HorizontalGroup:new{
                        TextWidget:new{ text = str(t.start) or "", face = Font:getFace("cfont", 17), fgcolor = GRAY, max_width = time_w },
                        HorizontalSpan:new{ width = time_w - TextWidget:new{ text = str(t.start) or "", face = Font:getFace("cfont", 17) }:getSize().w },
                        TextWidget:new{ text = str(t.title) or "", face = Font:getFace("cfont", 19), max_width = inner - time_w - dur_w },
                    },
                },
                RightContainer:new{
                    dimen = Geom:new{ w = inner, h = row_h },
                    TextWidget:new{ text = duration(num(t.remaining_sec) or 0), face = Font:getFace("cfont", 17) },
                },
            })
            shown_rows = shown_rows + 1
        end
        local more = (#queue - first + 1 - shown_rows) + (num(l.more) or 0)
        if more > 0 then
            table.insert(body, LineWidget:new{ dimen = Geom:new{ w = inner, h = Size.line.thin }, background = GRAY })
            table.insert(body, VerticalSpan:new{ width = Size.padding.small })
            table.insert(body, TextWidget:new{ text = "+ " .. more .. " " .. (more > 1 and _("autres tâches") or _("autre tâche")) .. (str(l["end"]) and ("  ·  " .. _("fin vers") .. " " .. l["end"]) or ""), face = Font:getFace("cfont", 16), fgcolor = GRAY })
        elseif str(l["end"]) then
            table.insert(body, LineWidget:new{ dimen = Geom:new{ w = inner, h = Size.line.thin }, background = GRAY })
            table.insert(body, VerticalSpan:new{ width = Size.padding.small })
            table.insert(body, TextWidget:new{ text = _("Fin de la liste vers") .. " " .. l["end"], face = Font:getFace("cfont", 16), fgcolor = GRAY })
        end
    end

    -- barre du bas
    local footer = self:row({
        { "+ " .. _("Ajouter"), act.ajouter },
        { _("Actualiser"), act.actualiser },
        { "···", act.menu, { size = 20 } },
    }, inner)
    -- la barre du bas collée en bas de l'écran
    local top = Size.padding.default
    local spacer = math.max(0, self.height - top - body:getSize().h - footer:getSize().h - margin)
    body:resetLayout()
    self[1] = FrameContainer:new{
        width = self.width, height = self.height,
        bordersize = 0, margin = 0,
        padding = 0, padding_left = margin, padding_right = margin, padding_top = top,
        background = WHITE,
        VerticalGroup:new{ align = "left", body, VerticalSpan:new{ width = spacer }, footer },
    }
end

-- Nouvelle vue (actualisation, action) : on reconstruit et on rafraîchit l'écran.
function SablierScreen:update(view, list)
    self.view, self.list = view, list
    self:build()
    UIManager:setDirty(self, "ui")
end

function SablierScreen:onShow()
    UIManager:setDirty(self, "full")
    return true
end

return SablierScreen

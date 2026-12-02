-- HUD principal: pérolas, profundidade, oxigênio, carga, alertas, notificações,
-- banners de zona/espécie nova e a tela de resultado do mergulho.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local GameConfig = require(Shared.Config.GameConfig)
local Creatures = require(Shared.Config.Creatures)
local Mutations = require(Shared.Config.Mutations)
local Zones = require(Shared.Config.Zones)
local Format = require(Shared.Format)
local Remotes = require(Shared.Remotes)
local World = require(Shared.World)

local Kit = require(script.Parent.Parent.UI.Kit)
local Panels = require(script.Parent.Panels)
local Sfx = require(script.Parent.Sfx)

local player = Players.LocalPlayer
local Colors = Kit.Colors
local ICON = GameConfig.CurrencyIcon

local HUD = {}

local root: Frame
local refs: { [string]: any } = {}
local displayedPearls = Instance.new("NumberValue")
local lastZoneId: string? = nil
local bannerToken = 0
local alarmTimer = 0

local function tween(instance: Instance, time: number, props: { [string]: any }, style: Enum.EasingStyle?, direction: Enum.EasingDirection?)
	local t = TweenService:Create(instance, TweenInfo.new(time, style or Enum.EasingStyle.Quad, direction or Enum.EasingDirection.Out), props)
	t:Play()
	return t
end

local function isDiving(): boolean
	return player:GetAttribute("Diving") == true
end

local function currentDepth(): number
	local character = player.Character
	local rootPart = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not rootPart then
		return 0
	end
	return math.max(0, World.DepthOf(rootPart.Position.Y))
end

---------------------------------------------------------------------------
-- Construção
---------------------------------------------------------------------------

local function buildPearls()
	local pill = Kit.new("Frame", {
		Name = "Pearls",
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, 10),
		Size = UDim2.fromOffset(250, 54),
		BackgroundColor3 = Colors.Panel,
		BackgroundTransparency = 0.15,
		Parent = root,
	}, { Kit.corner(27), Kit.stroke(Colors.Gold, 2, 0.2) })
	refs.PearlsPill = pill
	refs.PearlsLabel = Kit.label({
		Size = UDim2.fromScale(1, 1),
		Text = ICON .. " 0",
		Font = Kit.TitleFont,
		TextSize = 32,
		TextColor3 = Colors.Gold,
		Outline = "thick",
		Parent = pill,
	})

	displayedPearls.Value = player:GetAttribute("Pearls") or 0
	displayedPearls.Changed:Connect(function(value)
		refs.PearlsLabel.Text = ICON .. " " .. Format.Short(math.floor(value + 0.5))
	end)
	refs.PearlsLabel.Text = ICON .. " " .. Format.Short(displayedPearls.Value)

	player:GetAttributeChangedSignal("Pearls"):Connect(function()
		local target = player:GetAttribute("Pearls") or 0
		local gained = target > displayedPearls.Value
		tween(displayedPearls, 0.8, { Value = target }, Enum.EasingStyle.Quart)
		if gained then
			Kit.pop(pill, 0.12)
		end
	end)

	-- Faixa do evento
	local eventPill = Kit.new("Frame", {
		Name = "Event",
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, 72),
		Size = UDim2.fromOffset(460, 38),
		BackgroundColor3 = Color3.fromRGB(150, 15, 35),
		BackgroundTransparency = 0.1,
		Visible = false,
		Parent = root,
	}, { Kit.corner(19), Kit.stroke(Color3.fromRGB(255, 90, 110), 2) })
	refs.EventPill = eventPill
	refs.EventLabel = Kit.label({
		Size = UDim2.fromScale(1, 1),
		Font = Kit.TitleFont,
		TextSize = 21,
		Parent = eventPill,
	})
end

local function buildDepthPanel()
	local panel = Kit.new("Frame", {
		Name = "Depth",
		Position = UDim2.fromOffset(18, 10),
		Size = UDim2.fromOffset(320, 120),
		BackgroundTransparency = 1,
		Parent = root,
	})
	refs.DepthLabel = Kit.label({
		Size = UDim2.new(1, 0, 0, 58),
		Text = "Ilha",
		Font = Kit.TitleFont,
		TextSize = 52,
		TextXAlignment = Enum.TextXAlignment.Left,
		Outline = "thick",
		Parent = panel,
	})
	refs.ZoneLabel = Kit.label({
		Position = UDim2.fromOffset(2, 58),
		Size = UDim2.new(1, 0, 0, 28),
		Text = "",
		Font = Kit.TitleFont,
		TextSize = 24,
		TextXAlignment = Enum.TextXAlignment.Left,
		Parent = panel,
	})
	refs.RecordLabel = Kit.label({
		Position = UDim2.fromOffset(2, 88),
		Size = UDim2.new(1, 0, 0, 22),
		Text = "",
		TextSize = 17,
		TextColor3 = Colors.Muted,
		TextXAlignment = Enum.TextXAlignment.Left,
		Parent = panel,
	})
end

local function buildDepthMeter()
	local meter = Kit.new("Frame", {
		Name = "DepthMeter",
		AnchorPoint = Vector2.new(1, 0.5),
		Position = UDim2.new(1, -30, 0.5, 0),
		Size = UDim2.new(0, 16, 0.6, 0),
		BackgroundColor3 = Colors.Panel,
		BackgroundTransparency = 0.2,
		Visible = false,
		Parent = root,
	}, { Kit.corner(8), Kit.stroke(Color3.new(1, 1, 1), 1.5, 0.6) })
	refs.Meter = meter

	for _, zone in Zones.List do
		Kit.new("Frame", {
			Position = UDim2.fromScale(0, zone.Min / GameConfig.WorldDepth),
			Size = UDim2.fromScale(1, (zone.Max - zone.Min) / GameConfig.WorldDepth),
			BackgroundColor3 = zone.Accent,
			BackgroundTransparency = 0.35,
			BorderSizePixel = 0,
			Parent = meter,
		})
	end

	refs.LimitLine = Kit.new("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Size = UDim2.new(1, 16, 0, 4),
		BackgroundColor3 = Colors.Red,
		BorderSizePixel = 0,
		Parent = meter,
	})
	Kit.label({
		AnchorPoint = Vector2.new(1, 0.5),
		Position = UDim2.new(0, -6, 0.5, 0),
		Size = UDim2.fromOffset(80, 20),
		Text = "LIMITE",
		TextSize = 14,
		TextColor3 = Colors.Red,
		TextXAlignment = Enum.TextXAlignment.Right,
		Parent = refs.LimitLine,
	})

	refs.Marker = Kit.new("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Size = UDim2.new(1, 22, 0, 6),
		BackgroundColor3 = Color3.new(1, 1, 1),
		BorderSizePixel = 0,
		Parent = meter,
	}, { Kit.corner(3) })
	refs.MarkerLabel = Kit.label({
		AnchorPoint = Vector2.new(1, 0.5),
		Position = UDim2.new(0, -8, 0.5, 0),
		Size = UDim2.fromOffset(90, 24),
		TextSize = 18,
		Font = Kit.TitleFont,
		TextXAlignment = Enum.TextXAlignment.Right,
		Parent = refs.Marker,
	})
end

local function buildBars()
	local group = Kit.new("Frame", {
		Name = "Bars",
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -22),
		Size = UDim2.fromOffset(500, 88),
		BackgroundTransparency = 1,
		Visible = false,
		Parent = root,
	})
	refs.Bars = group

	local o2Back = Kit.new("Frame", {
		Size = UDim2.new(1, 0, 0, 34),
		BackgroundColor3 = Colors.Panel,
		BackgroundTransparency = 0.15,
		Parent = group,
	}, { Kit.corner(17), Kit.stroke(Color3.new(1, 1, 1), 2, 0.5) })
	refs.O2Fill = Kit.new("Frame", {
		Size = UDim2.fromScale(1, 1),
		BackgroundColor3 = Colors.Cyan,
		Parent = o2Back,
	}, {
		Kit.corner(17),
		Kit.new("UIGradient", { Color = ColorSequence.new(Color3.new(1, 1, 1), Color3.fromRGB(190, 190, 190)), Rotation = 90 }),
	})
	refs.O2Label = Kit.label({
		Size = UDim2.fromScale(1, 1),
		Font = Kit.TitleFont,
		TextSize = 22,
		Outline = "thick",
		Parent = o2Back,
	})

	refs.CargoLabel = Kit.label({
		Position = UDim2.fromOffset(6, 42),
		Size = UDim2.new(0.45, 0, 0, 32),
		Font = Kit.TitleFont,
		TextSize = 26,
		TextXAlignment = Enum.TextXAlignment.Left,
		Outline = "thick",
		Parent = group,
	})

	local hullBack = Kit.new("Frame", {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, 0, 0, 46),
		Size = UDim2.new(0.5, 0, 0, 24),
		BackgroundColor3 = Colors.Panel,
		BackgroundTransparency = 0.15,
		Parent = group,
	}, { Kit.corner(12), Kit.stroke(Color3.new(1, 1, 1), 1.5, 0.5) })
	refs.HullFill = Kit.new("Frame", {
		Size = UDim2.fromScale(1, 1),
		BackgroundColor3 = Color3.fromRGB(160, 170, 190),
		Parent = hullBack,
	}, { Kit.corner(12) })
	refs.HullLabel = Kit.label({
		Size = UDim2.fromScale(1, 1),
		TextSize = 15,
		Outline = "thick",
		Parent = hullBack,
	})

	refs.Warning = Kit.label({
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.24),
		Size = UDim2.fromOffset(800, 50),
		Font = Kit.TitleFont,
		TextSize = 38,
		TextColor3 = Colors.Red,
		Outline = "thick",
		Visible = false,
		Parent = root,
	})

	refs.Vignette = Kit.new("Frame", {
		Name = "DangerVignette",
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromScale(1.2, 1.2),
		BackgroundColor3 = Colors.Red,
		BackgroundTransparency = 1,
		ZIndex = 0,
		Parent = root,
	}, {
		Kit.new("UIGradient", {
			Transparency = NumberSequence.new({
				NumberSequenceKeypoint.new(0, 0),
				NumberSequenceKeypoint.new(0.3, 1),
				NumberSequenceKeypoint.new(0.7, 1),
				NumberSequenceKeypoint.new(1, 0),
			}),
		}),
	})
end

local function buildMenu()
	local menu = Kit.new("Frame", {
		Name = "Menu",
		AnchorPoint = Vector2.new(0, 0.5),
		Position = UDim2.new(0, 18, 0.5, 0),
		Size = UDim2.fromOffset(240, 220),
		BackgroundTransparency = 1,
		Parent = root,
	}, {
		Kit.new("UIListLayout", { Padding = UDim.new(0, 12), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	refs.Menu = menu

	local dive = Kit.button("🌊 MERGULHAR", Colors.Green, UDim2.fromOffset(240, 74), function()
		Panels.Close()
		Remotes.RequestDive:FireServer()
	end, 32)
	dive.LayoutOrder = 1
	dive.Parent = menu
	refs.DiveButton = dive

	local shop = Kit.button("🛒 LOJA", Colors.Amber, UDim2.fromOffset(240, 56), function()
		Panels.Toggle("Shop")
	end, 26)
	shop.LayoutOrder = 2
	shop.Parent = menu

	local bestiary = Kit.button("📖 BESTIÁRIO", Colors.Purple, UDim2.fromOffset(240, 56), function()
		Panels.Toggle("Bestiary")
	end, 26)
	bestiary.LayoutOrder = 3
	bestiary.Parent = menu
end

local function buildFeedback()
	refs.Toasts = Kit.new("Frame", {
		Name = "Toasts",
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -18, 0, 12),
		Size = UDim2.fromOffset(360, 420),
		BackgroundTransparency = 1,
		Parent = root,
	}, {
		Kit.new("UIListLayout", { Padding = UDim.new(0, 8), SortOrder = Enum.SortOrder.LayoutOrder, HorizontalAlignment = Enum.HorizontalAlignment.Right }),
	})

	local banner = Kit.new("Frame", {
		Name = "Banner",
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.36),
		Size = UDim2.fromOffset(900, 120),
		BackgroundTransparency = 1,
		Visible = false,
		Parent = root,
	})
	refs.Banner = banner
	refs.BannerTitle = Kit.label({
		Size = UDim2.new(1, 0, 0, 72),
		Font = Kit.TitleFont,
		TextSize = 64,
		Outline = "thick",
		Parent = banner,
	})
	refs.BannerSubtitle = Kit.label({
		Position = UDim2.fromOffset(0, 74),
		Size = UDim2.new(1, 0, 0, 34),
		Font = Kit.TitleFont,
		TextSize = 28,
		Outline = "thick",
		Parent = banner,
	})
end

---------------------------------------------------------------------------
-- Feedback
---------------------------------------------------------------------------

function HUD.Toast(text: string, color: Color3?, duration: number?)
	local accent = color or Colors.Cyan
	local container = refs.Toasts
	local existing = {}
	for _, child in container:GetChildren() do
		if child:IsA("Frame") then
			table.insert(existing, child)
		end
	end
	if #existing >= 6 then
		existing[1]:Destroy()
	end

	local slot = Kit.new("Frame", {
		Size = UDim2.fromOffset(360, 46),
		BackgroundTransparency = 1,
		LayoutOrder = math.floor(os.clock() * 100),
		Parent = container,
	})
	local card = Kit.new("Frame", {
		Position = UDim2.fromOffset(380, 0),
		Size = UDim2.fromScale(1, 1),
		BackgroundColor3 = Colors.Panel,
		BackgroundTransparency = 0.1,
		Parent = slot,
	}, {
		Kit.corner(12),
		Kit.stroke(accent, 2, 0.1),
		Kit.new("Frame", { Size = UDim2.new(0, 6, 1, 0), BackgroundColor3 = accent, BorderSizePixel = 0 }, { Kit.corner(3) }),
	})
	Kit.label({
		Position = UDim2.fromOffset(16, 0),
		Size = UDim2.new(1, -24, 1, 0),
		Text = text,
		TextSize = 18,
		TextXAlignment = Enum.TextXAlignment.Left,
		TextTruncate = Enum.TextTruncate.AtEnd,
		Parent = card,
	})
	tween(card, 0.3, { Position = UDim2.fromOffset(0, 0) }, Enum.EasingStyle.Back)
	task.delay(duration or 3.5, function()
		if slot.Parent then
			tween(card, 0.25, { Position = UDim2.fromOffset(380, 0) }, Enum.EasingStyle.Quad, Enum.EasingDirection.In).Completed:Wait()
			slot:Destroy()
		end
	end)
end

function HUD.Banner(title: string, subtitle: string?, color: Color3?)
	bannerToken += 1
	local token = bannerToken
	local banner = refs.Banner
	refs.BannerTitle.Text = title
	refs.BannerTitle.TextColor3 = color or Colors.Text
	refs.BannerSubtitle.Text = subtitle or ""
	refs.BannerTitle.TextTransparency = 1
	refs.BannerSubtitle.TextTransparency = 1
	banner.Visible = true
	Kit.pop(banner, 0.3)
	tween(refs.BannerTitle, 0.25, { TextTransparency = 0 })
	tween(refs.BannerSubtitle, 0.25, { TextTransparency = 0 })
	task.delay(2.4, function()
		if token ~= bannerToken then
			return
		end
		tween(refs.BannerTitle, 0.5, { TextTransparency = 1 })
		tween(refs.BannerSubtitle, 0.5, { TextTransparency = 1 }).Completed:Wait()
		if token == bannerToken then
			banner.Visible = false
		end
	end)
end

local function creatureText(id: string, mutation: string?): string
	local def = Creatures.Get(id)
	if not def then
		return id
	end
	local text = ('<font color="%s">%s</font>'):format(Kit.hex(Creatures.RarityColor(def)), def.Name)
	if mutation and Mutations.Defs[mutation] then
		local mut = Mutations.Defs[mutation]
		text = ('<font color="%s">[%s]</font> '):format(Kit.hex(mut.Color), mut.Name) .. text
	end
	return text
end

local function onCatch(data)
	local def = Creatures.Get(data.Id)
	if not def then
		return
	end
	local rarityColor = Creatures.RarityColor(def)
	HUD.Toast(("+ %s  <font color=\"%s\">%s %s</font>"):format(creatureText(data.Id, data.Mutation), Kit.hex(Colors.Gold), ICON, Format.Short(data.Value)), rarityColor)
	Kit.pop(refs.CargoLabel, 0.25)

	local rarityOrder = Creatures.Rarities[def.Rarity].Order
	if data.IsNew then
		HUD.Banner("NOVA ESPÉCIE!", ("%s  •  bônus %s %s"):format(def.Name, ICON, Format.Short(data.Bonus)), rarityColor)
		Sfx.Play("NewSpecies", 0.8)
	elseif data.Mutation then
		local mut = Mutations.Defs[data.Mutation]
		HUD.Banner(("%s %s!"):format(def.Name:upper(), mut.Name:upper()), ("valor x%d"):format(mut.Multiplier), mut.Color)
		Sfx.Play("CatchRare", 0.8)
	elseif rarityOrder >= 4 then
		HUD.Banner(def.Rarity:upper() .. "!", def.Name, rarityColor)
		Sfx.Play("CatchRare", 0.8)
	else
		Sfx.Play("Catch", 0.6)
	end
end

local function onNotify(text: string, kind: string)
	if kind == "event" then
		HUD.Banner(GameConfig.Event.Name .. "!", "Mutações mais comuns e capturas valendo mais!", Color3.fromRGB(255, 70, 90))
		HUD.Toast(text, Color3.fromRGB(255, 70, 90), 6)
		Sfx.Play("EventStart", 0.8)
	elseif kind == "warn" then
		HUD.Toast(text, Colors.Amber)
	else
		HUD.Toast(text, Colors.Cyan)
	end
end

---------------------------------------------------------------------------
-- Tela de resultado do mergulho
---------------------------------------------------------------------------

local FAIL_TEXT = {
	oxygen = { "SEM OXIGÊNIO!", "Melhore o Tanque de Oxigênio na Loja." },
	pressure = { "O CASCO IMPLODIU!", "Melhore o Casco Reforçado para ir mais fundo." },
	died = { "VOCÊ DESMAIOU!", "Tente de novo!" },
	lost = { "SUBMARINO PERDIDO!", "Tente de novo!" },
}

local function buildResult()
	local panel, body = Kit.panel(root, "RESULTADO", UDim2.fromOffset(500, 470), Colors.Cyan, function()
		refs.Result.Visible = false
	end)
	refs.Result = panel
	refs.ResultHeader = panel:FindFirstChild("Header")
	refs.ResultHeaderFill = panel:FindFirstChild("HeaderFill")

	refs.ResultTitle = Kit.label({
		Size = UDim2.new(1, 0, 0, 44),
		Font = Kit.TitleFont,
		TextSize = 38,
		Outline = "thick",
		Parent = body,
	})
	refs.ResultSubtitle = Kit.label({
		Position = UDim2.fromOffset(0, 44),
		Size = UDim2.new(1, 0, 0, 26),
		TextSize = 18,
		TextColor3 = Colors.Muted,
		Parent = body,
	})
	refs.ResultList = Kit.new("ScrollingFrame", {
		Position = UDim2.fromOffset(0, 78),
		Size = UDim2.new(1, 0, 0, 170),
		BackgroundColor3 = Colors.PanelLight,
		BackgroundTransparency = 0.3,
		BorderSizePixel = 0,
		ScrollBarThickness = 6,
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		CanvasSize = UDim2.new(),
		Parent = body,
	}, {
		Kit.corner(12),
		Kit.padding(8),
		Kit.new("UIListLayout", { Padding = UDim.new(0, 4), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	refs.ResultTotal = Kit.label({
		Position = UDim2.fromOffset(0, 256),
		Size = UDim2.new(1, 0, 0, 50),
		Font = Kit.TitleFont,
		TextSize = 44,
		TextColor3 = Colors.Gold,
		Outline = "thick",
		Parent = body,
	})

	local again = Kit.button("🌊 MERGULHAR DE NOVO", Colors.Green, UDim2.new(0.62, -6, 0, 62), function()
		panel.Visible = false
		Remotes.RequestDive:FireServer()
	end, 24)
	again.AnchorPoint = Vector2.new(0, 1)
	again.Position = UDim2.new(0, 0, 1, 0)
	again.Parent = body

	local shop = Kit.button("🛒 LOJA", Colors.Amber, UDim2.new(0.38, -6, 0, 62), function()
		panel.Visible = false
		Panels.Open("Shop")
	end, 24)
	shop.AnchorPoint = Vector2.new(1, 1)
	shop.Position = UDim2.new(1, 0, 1, 0)
	shop.Parent = body
end

local function showResult(result)
	Panels.Close()
	local panel = refs.Result
	for _, child in refs.ResultList:GetChildren() do
		if child:IsA("TextLabel") then
			child:Destroy()
		end
	end

	if result.Success then
		refs.ResultHeader.BackgroundColor3 = Colors.Cyan
		refs.ResultHeaderFill.BackgroundColor3 = Colors.Cyan:Lerp(Color3.new(0, 0, 0), 0.25)
		refs.ResultTitle.Text = "VOCÊ VOLTOU!"
		refs.ResultTitle.TextColor3 = Colors.Green
		refs.ResultSubtitle.Text = ("Profundidade máxima: %s m"):format(Format.Thousands(result.Deepest))

		-- Agrupa itens iguais
		local groups, order = {}, {}
		for _, item in result.Items do
			local key = item.Id .. ":" .. (item.Mutation or "")
			if not groups[key] then
				groups[key] = { Id = item.Id, Mutation = item.Mutation, Count = 0, Value = 0 }
				table.insert(order, key)
			end
			groups[key].Count += 1
			groups[key].Value += item.Value
		end
		table.sort(order, function(a, b)
			return groups[a].Value > groups[b].Value
		end)
		for index, key in order do
			local group = groups[key]
			Kit.label({
				Size = UDim2.new(1, 0, 0, 26),
				Text = ("%dx %s  <font color=\"%s\">%s %s</font>"):format(group.Count, creatureText(group.Id, group.Mutation), Kit.hex(Colors.Gold), ICON, Format.Short(group.Value)),
				TextSize = 18,
				TextXAlignment = Enum.TextXAlignment.Left,
				LayoutOrder = index,
				Parent = refs.ResultList,
			})
		end
		if #order == 0 then
			Kit.label({ Size = UDim2.new(1, 0, 0, 26), Text = "Nenhuma criatura desta vez.", TextColor3 = Colors.Muted, TextSize = 18, Parent = refs.ResultList })
		end

		local counter = Instance.new("NumberValue")
		counter.Changed:Connect(function(value)
			refs.ResultTotal.Text = ("+%s %s"):format(ICON, Format.Thousands(math.floor(value)))
		end)
		refs.ResultTotal.Text = "+" .. ICON .. " 0"
		refs.ResultTotal.TextSize = 44
		refs.ResultTotal.TextColor3 = Colors.Gold
		Kit.showPanel(panel)
		task.delay(0.3, function()
			tween(counter, 1.2, { Value = result.Total }, Enum.EasingStyle.Quart)
			if result.Total > 0 then
				Sfx.Play("Sell", 0.8)
			end
			task.delay(1.3, function()
				Kit.pop(refs.ResultTotal, 0.2)
				counter:Destroy()
			end)
		end)
	else
		local text = FAIL_TEXT[result.Reason] or FAIL_TEXT.lost
		refs.ResultHeader.BackgroundColor3 = Colors.Red
		refs.ResultHeaderFill.BackgroundColor3 = Colors.Red:Lerp(Color3.new(0, 0, 0), 0.25)
		refs.ResultTitle.Text = text[1]
		refs.ResultTitle.TextColor3 = Colors.Red
		refs.ResultSubtitle.Text = text[2]
		Kit.label({
			Size = UDim2.new(1, 0, 0, 60),
			Text = if result.Lost > 0
				then ("Você perdeu <b>%d</b> criatura%s que estava%s no porão."):format(result.Lost, if result.Lost == 1 then "" else "s", if result.Lost == 1 then "" else "m")
				else "Seu porão estava vazio.",
			TextWrapped = true,
			TextSize = 20,
			Parent = refs.ResultList,
		})
		refs.ResultTotal.Text = ("Recorde deste mergulho: %s m"):format(Format.Thousands(result.Deepest))
		refs.ResultTotal.TextSize = 26
		refs.ResultTotal.TextColor3 = Colors.Muted
		Kit.showPanel(panel)
		Sfx.Play("Fail", 0.8)
	end
end

---------------------------------------------------------------------------
-- Atualização por frame
---------------------------------------------------------------------------

local function update(dt: number)
	local diving = isDiving()
	local depth = currentDepth()
	local record = player:GetAttribute("Deepest") or 0

	-- Evento
	local eventId = Workspace:GetAttribute("EventId")
	refs.EventPill.Visible = eventId ~= nil
	if eventId then
		local endsAt = Workspace:GetAttribute("EventEndsAt") or 0
		refs.EventLabel.Text = ("🌊 %s  •  mutações %dx  •  %s"):format(GameConfig.Event.Name, GameConfig.Event.LuckMultiplier, Format.Time(endsAt - Workspace:GetServerTimeNow()))
	end

	if not diving then
		refs.DepthLabel.Text = "🏝️ Ilha"
		refs.ZoneLabel.Text = ""
		refs.RecordLabel.Text = ("Recorde: %s m"):format(Format.Thousands(record))
		refs.Warning.Visible = false
		refs.Vignette.BackgroundTransparency = 1
		lastZoneId = nil
		return
	end

	-- Profundidade e zona
	local zone = Zones.AtDepth(depth)
	refs.DepthLabel.Text = ("%s m"):format(Format.Thousands(depth))
	refs.ZoneLabel.Text = zone.Name
	refs.ZoneLabel.TextColor3 = zone.Accent
	refs.RecordLabel.Text = ("Recorde: %s m"):format(Format.Thousands(math.max(record, depth)))
	if lastZoneId ~= zone.Id then
		if lastZoneId ~= nil then
			HUD.Banner(zone.Name:upper(), ("%s m"):format(Format.Thousands(zone.Min)), zone.Accent)
			Sfx.Play("ZoneEnter", 0.7)
		end
		lastZoneId = zone.Id
	end

	-- Medidor lateral
	local maxDepth = player:GetAttribute("MaxDepth") or 0
	refs.Marker.Position = UDim2.fromScale(0.5, math.clamp(depth / GameConfig.WorldDepth, 0, 1))
	refs.MarkerLabel.Text = ("%dm"):format(math.floor(depth))
	refs.LimitLine.Position = UDim2.fromScale(0.5, math.clamp(maxDepth / GameConfig.WorldDepth, 0, 1))

	-- Oxigênio
	local oxygen = player:GetAttribute("Oxygen") or 0
	local maxOxygen = player:GetAttribute("MaxOxygen") or 1
	local o2Ratio = math.clamp(oxygen / maxOxygen, 0, 1)
	refs.O2Fill.Size = UDim2.fromScale(o2Ratio, 1)
	refs.O2Fill.Visible = o2Ratio > 0.01
	refs.O2Fill.BackgroundColor3 = if o2Ratio > 0.5 then Colors.Cyan elseif o2Ratio > 0.25 then Colors.Amber else Colors.Red
	refs.O2Label.Text = ("🫧 O₂  %ds"):format(math.ceil(oxygen))

	-- Carga
	local cargo = player:GetAttribute("CargoCount") or 0
	local cargoMax = player:GetAttribute("CargoMax") or 0
	refs.CargoLabel.Text = ("📦 %d/%d"):format(cargo, cargoMax)
	refs.CargoLabel.TextColor3 = if cargo >= cargoMax then Colors.Amber else Colors.Text

	-- Casco
	local hull = player:GetAttribute("Hull") or 1
	refs.HullFill.Size = UDim2.fromScale(math.clamp(hull, 0, 1), 1)
	refs.HullFill.BackgroundColor3 = if hull < 1 then Colors.Red else Color3.fromRGB(160, 170, 190)
	refs.HullLabel.Text = ("🛡️ Casco %d%%  •  limite %sm"):format(math.floor(hull * 100), Format.Thousands(maxDepth))

	-- Alertas
	local now = os.clock()
	local warning: string? = nil
	if depth > maxDepth then
		warning = "⚠ PRESSÃO! O CASCO VAI IMPLODIR — SUBA!"
	elseif o2Ratio < 0.25 then
		warning = "⚠ OXIGÊNIO ACABANDO — SUBA!"
	end
	refs.Warning.Visible = warning ~= nil
	if warning then
		refs.Warning.Text = warning
		local pulse = (math.sin(now * 10) + 1) / 2
		refs.Warning.TextTransparency = pulse * 0.6
		refs.Vignette.BackgroundTransparency = 0.55 + pulse * 0.35
		alarmTimer -= dt
		if alarmTimer <= 0 then
			alarmTimer = 1
			Sfx.Play("Alarm", 0.5)
		end
	else
		refs.Vignette.BackgroundTransparency = 1
		alarmTimer = 0
	end
end

local function onDivingChanged()
	local diving = isDiving()
	refs.Menu.Visible = not diving
	refs.Bars.Visible = diving
	refs.Meter.Visible = diving
	Sfx.SetLoop("UnderwaterLoop", diving, 0.4)
	Sfx.SetLoop("SurfaceMusic", not diving, 0.3)
	if diving then
		Panels.Close()
		refs.Result.Visible = false
		HUD.Toast("Segure <b>E</b> perto de uma criatura para capturar!", Colors.Cyan, 4)
	end
end

function HUD.Init(rootFrame: Frame)
	root = rootFrame
	buildPearls()
	buildDepthPanel()
	buildDepthMeter()
	buildBars()
	buildMenu()
	buildFeedback()
	buildResult()

	-- Pulso suave no botão de mergulhar para chamar atenção
	task.spawn(function()
		local scale = refs.DiveButton:FindFirstChild("PopScale")
		while true do
			task.wait(2.5)
			if refs.Menu.Visible and scale and scale.Scale == 1 then
				Kit.pop(refs.DiveButton, 0.06)
			end
		end
	end)

	Remotes.CatchResult.OnClientEvent:Connect(onCatch)
	Remotes.DiveResult.OnClientEvent:Connect(showResult)
	Remotes.Notify.OnClientEvent:Connect(onNotify)
	player:GetAttributeChangedSignal("Diving"):Connect(onDivingChanged)
	onDivingChanged()
	RunService.RenderStepped:Connect(update)
end

return HUD

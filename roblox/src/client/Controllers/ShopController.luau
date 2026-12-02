-- Loja de melhorias do submarino.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local GameConfig = require(Shared.Config.GameConfig)
local Upgrades = require(Shared.Config.Upgrades)
local Format = require(Shared.Format)
local Remotes = require(Shared.Remotes)

local Kit = require(script.Parent.Parent.UI.Kit)
local Panels = require(script.Parent.Panels)
local Sfx = require(script.Parent.Sfx)
local HUD = require(script.Parent.HUDController)

local player = Players.LocalPlayer
local Colors = Kit.Colors
local ICON = GameConfig.CurrencyIcon

local ShopController = {}

local panel: Frame
local rows: { [string]: { Frame: Frame, Level: TextLabel, Stat: TextLabel, Buy: TextButton } } = {}
local buying = false

local function formatValue(id: string, value: number): string
	local def = Upgrades.Defs[id]
	return Format.Thousands(value) .. def.Unit
end

local function refresh()
	local pearls = player:GetAttribute("Pearls") or 0
	for id, row in rows do
		local level = player:GetAttribute("Up_" .. id) or 1
		local maxLevel = Upgrades.MaxLevel(id)
		local cost = Upgrades.GetNextCost(id, level)
		row.Level.Text = ("Nível %d/%d"):format(level, maxLevel)
		if cost then
			row.Stat.Text = ("%s  →  <font color=\"%s\">%s</font>"):format(
				formatValue(id, Upgrades.GetValue(id, level)),
				Kit.hex(Colors.Green),
				formatValue(id, Upgrades.GetValue(id, level + 1))
			)
			row.Buy.Text = ICON .. " " .. Format.Short(cost)
			local affordable = pearls >= cost
			row.Buy.BackgroundColor3 = if affordable then Colors.Green else Colors.Gray
			row.Buy.AutoButtonColor = false
		else
			row.Stat.Text = formatValue(id, Upgrades.GetValue(id, level)) .. "  (máximo)"
			row.Buy.Text = "MÁX"
			row.Buy.BackgroundColor3 = Colors.Purple
		end
	end
end

local function purchase(id: string)
	if buying then
		return
	end
	buying = true
	local ok, result = Remotes.BuyUpgrade:InvokeServer(id)
	buying = false
	local row = rows[id]
	if ok then
		Sfx.Play("Buy", 0.8)
		Kit.pop(row.Frame, 0.08)
		HUD.Toast(("%s agora no nível %d!"):format(Upgrades.Defs[id].Name, result), Colors.Green)
	else
		HUD.Toast(tostring(result), Colors.Amber)
		Kit.pop(row.Buy, 0.1)
	end
	refresh()
end

local function buildRow(id: string, index: number, parent: Instance)
	local def = Upgrades.Defs[id]
	local frame = Kit.new("Frame", {
		Name = id,
		Size = UDim2.new(1, 0, 0, 74),
		BackgroundColor3 = Colors.PanelLight,
		BackgroundTransparency = 0.2,
		LayoutOrder = index,
		Parent = parent,
	}, { Kit.corner(14) })
	Kit.label({
		Size = UDim2.fromOffset(64, 74),
		Text = def.Icon,
		TextSize = 38,
		Outline = false,
		Parent = frame,
	})
	Kit.label({
		Position = UDim2.fromOffset(66, 6),
		Size = UDim2.new(1, -240, 0, 26),
		Text = def.Name,
		Font = Kit.TitleFont,
		TextSize = 24,
		TextXAlignment = Enum.TextXAlignment.Left,
		Parent = frame,
	})
	local level = Kit.label({
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -170, 0, 8),
		Size = UDim2.fromOffset(110, 22),
		TextSize = 15,
		TextColor3 = Colors.Muted,
		TextXAlignment = Enum.TextXAlignment.Right,
		Parent = frame,
	})
	Kit.label({
		Position = UDim2.fromOffset(66, 32),
		Size = UDim2.new(1, -240, 0, 18),
		Text = def.Description,
		TextSize = 14,
		TextColor3 = Colors.Muted,
		TextXAlignment = Enum.TextXAlignment.Left,
		Outline = false,
		Parent = frame,
	})
	local stat = Kit.label({
		Position = UDim2.fromOffset(66, 50),
		Size = UDim2.new(1, -240, 0, 20),
		TextSize = 17,
		TextXAlignment = Enum.TextXAlignment.Left,
		Parent = frame,
	})
	local buy = Kit.button("", Colors.Green, UDim2.fromOffset(150, 52), function()
		purchase(id)
	end, 22)
	buy.AnchorPoint = Vector2.new(1, 0.5)
	buy.Position = UDim2.new(1, -12, 0.5, 0)
	buy.Parent = frame
	rows[id] = { Frame = frame, Level = level, Stat = stat, Buy = buy }
end

function ShopController.Open()
	if player:GetAttribute("Diving") then
		HUD.Toast("Volte para a superfície para usar a loja.", Colors.Amber)
		return
	end
	refresh()
	Kit.showPanel(panel)
end

function ShopController.Close()
	Kit.hidePanel(panel)
end

function ShopController.Init(root: Frame)
	local body
	panel, body = Kit.panel(root, "🛒 LOJA DO SUBMARINO", UDim2.fromOffset(640, 520), Colors.Amber, function()
		Panels.Close("Shop")
	end)
	local list = Kit.new("ScrollingFrame", {
		Size = UDim2.fromScale(1, 1),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 6,
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		CanvasSize = UDim2.new(),
		Parent = body,
	}, {
		Kit.new("UIListLayout", { Padding = UDim.new(0, 10), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	for index, id in Upgrades.Order do
		buildRow(id, index, list)
	end

	Panels.Register("Shop", ShopController.Open, ShopController.Close)

	player:GetAttributeChangedSignal("Pearls"):Connect(refresh)
	for _, id in Upgrades.Order do
		player:GetAttributeChangedSignal("Up_" .. id):Connect(refresh)
	end

	-- Barraca da loja na ilha
	local map = workspace:WaitForChild("Map")
	local booth = map:FindFirstChild("Shop", true)
	local prompt = booth and booth:FindFirstChild("ShopPrompt")
	if prompt then
		(prompt :: ProximityPrompt).Triggered:Connect(function()
			Panels.Open("Shop")
		end)
	end
	refresh()
end

return ShopController

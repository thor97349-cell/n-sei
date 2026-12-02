-- Bestiário: todas as espécies, quais você já pegou e quais mutações já encontrou.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Creatures = require(Shared.Config.Creatures)
local Mutations = require(Shared.Config.Mutations)
local Zones = require(Shared.Config.Zones)
local Format = require(Shared.Format)
local Remotes = require(Shared.Remotes)

local Kit = require(script.Parent.Parent.UI.Kit)
local Panels = require(script.Parent.Panels)

local Colors = Kit.Colors

local BestiaryController = {}

local panel: Frame
local progressLabel: TextLabel
local cards: { [string]: { Name: TextLabel, Info: TextLabel, Dots: { [string]: Frame }, Stroke: UIStroke } } = {}
local bestiary: { [string]: any } = {}

local function refresh()
	local found = 0
	for _, def in Creatures.List do
		local entry = bestiary[def.Id]
		local card = cards[def.Id]
		local rarityColor = Creatures.RarityColor(def)
		if entry then
			found += 1
			card.Name.Text = def.Name
			card.Name.TextColor3 = rarityColor
			card.Info.Text = ("%s  •  x%s"):format(def.Rarity, Format.Short(entry.Count))
			card.Stroke.Transparency = 0
		else
			card.Name.Text = "???"
			card.Name.TextColor3 = Colors.Muted
			card.Info.Text = def.Rarity .. (if def.EventOnly then "  •  evento" else "")
			card.Stroke.Transparency = 0.7
		end
		for mutationId, dot in card.Dots do
			local has = entry and entry.Mutations and entry.Mutations[mutationId]
			dot.BackgroundTransparency = if has then 0 else 0.85
		end
	end
	progressLabel.Text = ("Espécies descobertas: <b>%d/%d</b>"):format(found, #Creatures.List)
end

local function buildCard(def, parent: Instance)
	local rarityColor = Creatures.RarityColor(def)
	local zone = Zones.Get(def.Zone)
	local stroke = Kit.stroke(rarityColor, 2, 0.7)
	local card = Kit.new("Frame", {
		Name = def.Id,
		BackgroundColor3 = Colors.PanelLight,
		BackgroundTransparency = 0.15,
		LayoutOrder = def.Index,
		Parent = parent,
	}, { Kit.corner(12), stroke })
	Kit.new("Frame", {
		Size = UDim2.new(1, 0, 0, 6),
		BackgroundColor3 = zone.Accent,
		BorderSizePixel = 0,
		Parent = card,
	}, { Kit.corner(3) })
	local name = Kit.label({
		Position = UDim2.fromOffset(8, 12),
		Size = UDim2.new(1, -16, 0, 40),
		Font = Kit.TitleFont,
		TextSize = 19,
		TextWrapped = true,
		Parent = card,
	})
	local info = Kit.label({
		Position = UDim2.fromOffset(8, 54),
		Size = UDim2.new(1, -16, 0, 18),
		TextSize = 13,
		TextColor3 = Colors.Muted,
		Outline = false,
		Parent = card,
	})
	Kit.label({
		Position = UDim2.fromOffset(8, 72),
		Size = UDim2.new(1, -16, 0, 16),
		Text = zone.Name,
		TextSize = 12,
		TextColor3 = zone.Accent,
		Outline = false,
		Parent = card,
	})
	local dotsFrame = Kit.new("Frame", {
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -8),
		Size = UDim2.fromOffset(4 * 22, 16),
		BackgroundTransparency = 1,
		Parent = card,
	}, {
		Kit.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 6), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	local dots = {}
	for index = #Mutations.Order, 1, -1 do
		local mutationId = Mutations.Order[index]
		dots[mutationId] = Kit.new("Frame", {
			Size = UDim2.fromOffset(16, 16),
			BackgroundColor3 = Mutations.Defs[mutationId].Color,
			LayoutOrder = #Mutations.Order - index,
			Parent = dotsFrame,
		}, { Kit.corner(8) })
	end
	cards[def.Id] = { Name = name, Info = info, Dots = dots, Stroke = stroke }
end

function BestiaryController.Open()
	refresh()
	Kit.showPanel(panel)
end

function BestiaryController.Close()
	Kit.hidePanel(panel)
end

function BestiaryController.Init(root: Frame)
	local body
	panel, body = Kit.panel(root, "📖 BESTIÁRIO", UDim2.fromOffset(720, 540), Colors.Purple, function()
		Panels.Close("Bestiary")
	end)

	progressLabel = Kit.label({
		Size = UDim2.new(1, 0, 0, 26),
		TextSize = 20,
		TextXAlignment = Enum.TextXAlignment.Left,
		Parent = body,
	})
	local legend = {}
	for index = #Mutations.Order, 1, -1 do
		local mutation = Mutations.Defs[Mutations.Order[index]]
		table.insert(legend, ('<font color="%s">●</font> %s'):format(Kit.hex(mutation.Color), mutation.Name))
	end
	Kit.label({
		Position = UDim2.fromOffset(0, 28),
		Size = UDim2.new(1, 0, 0, 20),
		Text = "Mutações: " .. table.concat(legend, "   "),
		TextSize = 15,
		TextColor3 = Colors.Muted,
		TextXAlignment = Enum.TextXAlignment.Left,
		Outline = false,
		Parent = body,
	})

	local grid = Kit.new("ScrollingFrame", {
		Position = UDim2.fromOffset(0, 56),
		Size = UDim2.new(1, 0, 1, -56),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 6,
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		CanvasSize = UDim2.new(),
		Parent = body,
	}, {
		Kit.new("UIGridLayout", {
			CellSize = UDim2.fromOffset(160, 118),
			CellPadding = UDim2.fromOffset(10, 10),
			SortOrder = Enum.SortOrder.LayoutOrder,
		}),
	})
	for _, def in Creatures.List do
		buildCard(def, grid)
	end

	Panels.Register("Bestiary", BestiaryController.Open, BestiaryController.Close)

	Remotes.BestiarySync.OnClientEvent:Connect(function(data)
		bestiary = data or {}
		if panel.Visible then
			refresh()
		end
	end)
	task.spawn(function()
		local ok, data = pcall(function()
			return Remotes.GetBestiary:InvokeServer()
		end)
		if ok and type(data) == "table" then
			bestiary = data
		end
		refresh()
	end)

	local map = workspace:WaitForChild("Map")
	local booth = map:FindFirstChild("Bestiary", true)
	local prompt = booth and booth:FindFirstChild("BestiaryPrompt")
	if prompt then
		(prompt :: ProximityPrompt).Triggered:Connect(function()
			Panels.Open("Bestiary")
		end)
	end
	refresh()
end

return BestiaryController

-- Gera o mapa inteiro por código: ilha, píer, o fosso de 2.600 m e a decoração de cada zona.
-- Serve para jogar já. Depois você pode trocar partes por modelos do Blender/Studio.

local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local GameConfig = require(Shared.Config.GameConfig)
local Zones = require(Shared.Config.Zones)
local World = require(Shared.World)

local WorldBuilder = {}

local ROW_HEIGHT = 26
local BLOCKS_PER_RING = 30
local WALL_THICKNESS = 34

local rng = Random.new(20261202) -- semente fixa: o mapa é sempre igual

local function part(props: { [string]: any }, parent: Instance): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	for key, value in props do
		(p :: any)[key] = value
	end
	p.Parent = parent
	return p
end

local function vary(color: Color3, amount: number): Color3
	local h, s, v = color:ToHSV()
	return Color3.fromHSV(h, s, math.clamp(v + rng:NextNumber(-amount, amount), 0, 1))
end

local function buildShaft(parent: Folder)
	local walls = Instance.new("Folder")
	walls.Name = "Walls"
	walls.Parent = parent

	local topY = 2
	local rows = math.ceil(GameConfig.WorldDepth / ROW_HEIGHT) + 1
	for row = 0, rows do
		local centerDepth = row * ROW_HEIGHT - topY + ROW_HEIGHT / 2
		local zone = Zones.AtDepth(math.max(centerDepth, 0))
		local radius = World.RadiusAt(math.max(centerDepth, 0))
		local angleOffset = (row % 2) * (math.pi / BLOCKS_PER_RING)
		local segmentWidth = 2 * math.pi * (radius + WALL_THICKNESS / 2) / BLOCKS_PER_RING * 1.5
		for i = 1, BLOCKS_PER_RING do
			local angle = angleOffset + (i / BLOCKS_PER_RING) * math.pi * 2
			local inset = rng:NextNumber(-3, 4)
			local r = radius + WALL_THICKNESS / 2 - inset
			local height = ROW_HEIGHT + rng:NextNumber(4, 12)
			local y = topY - row * ROW_HEIGHT - ROW_HEIGHT / 2
			if row == 0 then
				height = ROW_HEIGHT
				y = topY - ROW_HEIGHT / 2
			end
			local position = Vector3.new(math.cos(angle) * r, y, math.sin(angle) * r)
			local cf = CFrame.lookAt(position, Vector3.new(0, y, 0))
				* CFrame.Angles(rng:NextNumber(-0.12, 0.12), 0, rng:NextNumber(-0.12, 0.12))
			part({
				Name = "Rock",
				Size = Vector3.new(segmentWidth, height, WALL_THICKNESS + rng:NextNumber(0, 8)),
				CFrame = cf,
				Color = vary(zone.Wall, 0.06),
				Material = zone.WallMaterial,
				CastShadow = false,
			}, walls)
		end
	end

	-- Chão do fosso
	local bottomY = World.YAt(GameConfig.WorldDepth)
	part({
		Name = "Floor",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(20, 420, 420),
		CFrame = CFrame.new(0, bottomY - 10, 0) * CFrame.Angles(0, 0, math.rad(90)),
		Color = Color3.fromRGB(20, 18, 36),
		Material = Enum.Material.Glacier,
	}, walls)
end

local DECOR = {}

function DECOR.Recife(parent: Instance, position: Vector3, inward: Vector3)
	local colors = { Color3.fromRGB(255, 120, 150), Color3.fromRGB(255, 180, 70), Color3.fromRGB(120, 230, 210), Color3.fromRGB(190, 120, 255) }
	for i = 1, rng:NextInteger(2, 4) do
		local size = rng:NextNumber(2, 5)
		part({
			Name = "Coral",
			Shape = Enum.PartType.Ball,
			Size = Vector3.one * size,
			Position = position + inward * rng:NextNumber(0, 4) + Vector3.new(rng:NextNumber(-4, 4), i * 1.5, rng:NextNumber(-4, 4)),
			Color = colors[rng:NextInteger(1, #colors)],
			Material = Enum.Material.SmoothPlastic,
			CanCollide = false,
			CastShadow = false,
		}, parent)
	end
end

function DECOR.Kelp(parent: Instance, position: Vector3, inward: Vector3)
	for _ = 1, rng:NextInteger(2, 4) do
		local height = rng:NextNumber(18, 45)
		local base = position + inward * rng:NextNumber(2, 10) + Vector3.new(rng:NextNumber(-5, 5), 0, rng:NextNumber(-5, 5))
		part({
			Name = "Kelp",
			Size = Vector3.new(0.6, height, 2.2),
			CFrame = CFrame.new(base + Vector3.new(0, height / 2, 0)) * CFrame.Angles(rng:NextNumber(-0.15, 0.15), rng:NextNumber(0, 6), rng:NextNumber(-0.15, 0.15)),
			Color = Color3.fromRGB(rng:NextInteger(40, 80), rng:NextInteger(120, 170), rng:NextInteger(40, 70)),
			Material = Enum.Material.Grass,
			CanCollide = false,
			CastShadow = false,
		}, parent)
	end
end

function DECOR.Crepusculo(parent: Instance, position: Vector3, inward: Vector3)
	part({
		Name = "Ledge",
		Size = Vector3.new(rng:NextNumber(10, 22), rng:NextNumber(3, 6), rng:NextNumber(8, 14)),
		CFrame = CFrame.lookAt(position + inward * 3, position + inward * 10) * CFrame.Angles(rng:NextNumber(-0.2, 0.2), 0, rng:NextNumber(-0.2, 0.2)),
		Color = Color3.fromRGB(60, 72, 100),
		Material = Enum.Material.Slate,
		CastShadow = false,
	}, parent)
	if rng:NextNumber() < 0.5 then
		part({
			Name = "GlowMoss",
			Shape = Enum.PartType.Ball,
			Size = Vector3.one * rng:NextNumber(0.8, 1.6),
			Position = position + inward * 5 + Vector3.new(0, 3, 0),
			Color = Color3.fromRGB(80, 170, 255),
			Material = Enum.Material.Neon,
			CanCollide = false,
			CastShadow = false,
		}, parent)
	end
end

function DECOR.MeiaNoite(parent: Instance, position: Vector3, inward: Vector3)
	for _ = 1, rng:NextInteger(2, 5) do
		local stem = rng:NextNumber(1.5, 4)
		local base = position + inward * rng:NextNumber(1, 5) + Vector3.new(rng:NextNumber(-4, 4), 0, rng:NextNumber(-4, 4))
		part({
			Name = "MushroomStem",
			Size = Vector3.new(0.5, stem, 0.5),
			Position = base + Vector3.new(0, stem / 2, 0),
			Color = Color3.fromRGB(200, 190, 220),
			Material = Enum.Material.SmoothPlastic,
			CanCollide = false,
			CastShadow = false,
		}, parent)
		part({
			Name = "MushroomCap",
			Shape = Enum.PartType.Ball,
			Size = Vector3.one * rng:NextNumber(1.2, 2.4),
			Position = base + Vector3.new(0, stem, 0),
			Color = Color3.fromRGB(190, 90, 255),
			Material = Enum.Material.Neon,
			CanCollide = false,
			CastShadow = false,
		}, parent)
	end
end

function DECOR.Abismo(parent: Instance, position: Vector3, inward: Vector3)
	-- costelas de um esqueleto gigante saindo da parede
	local base = position + inward * 2
	for i = 0, rng:NextInteger(2, 4) do
		part({
			Name = "Rib",
			Size = Vector3.new(1.4, 1.4, rng:NextNumber(14, 24)),
			CFrame = CFrame.lookAt(base + Vector3.new(0, i * 4, 0), base + inward * 10 + Vector3.new(0, i * 4 + 6, 0)),
			Color = Color3.fromRGB(215, 205, 185),
			Material = Enum.Material.SmoothPlastic,
			CanCollide = false,
			CastShadow = false,
		}, parent)
	end
end

function DECOR.Fenda(parent: Instance, position: Vector3, inward: Vector3)
	local colors = { Color3.fromRGB(120, 255, 255), Color3.fromRGB(180, 120, 255), Color3.fromRGB(255, 120, 220) }
	local color = colors[rng:NextInteger(1, #colors)]
	for _ = 1, rng:NextInteger(2, 4) do
		local length = rng:NextNumber(5, 14)
		local origin = position + inward * rng:NextNumber(0, 4) + Vector3.new(rng:NextNumber(-4, 4), rng:NextNumber(-4, 4), rng:NextNumber(-4, 4))
		local direction = (inward + Vector3.new(rng:NextNumber(-0.6, 0.6), rng:NextNumber(0.2, 1), rng:NextNumber(-0.6, 0.6))).Unit
		part({
			Name = "Crystal",
			Size = Vector3.new(rng:NextNumber(1.2, 2.6), rng:NextNumber(1.2, 2.6), length),
			CFrame = CFrame.lookAt(origin + direction * length / 2, origin + direction * length),
			Color = color,
			Material = Enum.Material.Neon,
			Transparency = 0.15,
			CanCollide = false,
			CastShadow = false,
		}, parent)
	end
end

local function buildDecor(parent: Folder)
	local decor = Instance.new("Folder")
	decor.Name = "Decor"
	decor.Parent = parent

	local step = 9
	for depth = 12, GameConfig.WorldDepth - 10, step do
		local zone = Zones.AtDepth(depth)
		local builder = DECOR[zone.Id]
		if builder and rng:NextNumber() < 0.85 then
			local angle = rng:NextNumber(0, math.pi * 2)
			local radius = World.RadiusAt(depth)
			local outward = Vector3.new(math.cos(angle), 0, math.sin(angle))
			local position = outward * (radius + 1) + Vector3.new(0, World.YAt(depth), 0)
			builder(decor, position, -outward)
		end
	end

	-- Coração cristalino no fundo
	local bottomY = World.YAt(GameConfig.WorldDepth)
	for i = 1, 14 do
		local angle = i / 14 * math.pi * 2
		local length = rng:NextNumber(18, 40)
		local origin = Vector3.new(math.cos(angle) * 20, bottomY, math.sin(angle) * 20)
		local direction = (Vector3.new(math.cos(angle) * 0.5, 1, math.sin(angle) * 0.5)).Unit
		part({
			Name = "GiantCrystal",
			Size = Vector3.new(5, 5, length),
			CFrame = CFrame.lookAt(origin + direction * length / 2, origin + direction * length),
			Color = if i % 2 == 0 then Color3.fromRGB(120, 255, 255) else Color3.fromRGB(200, 120, 255),
			Material = Enum.Material.Neon,
			Transparency = 0.1,
			CanCollide = false,
		}, decor)
	end
end

local function buildIsland(parent: Folder)
	local island = Instance.new("Folder")
	island.Name = "Island"
	island.Parent = parent

	local center = GameConfig.IslandCenter

	-- Mar (só visual)
	part({
		Name = "OceanSurface",
		Size = Vector3.new(4000, 1, 4000),
		Position = Vector3.new(0, GameConfig.SurfaceY - 0.5, 0),
		Color = Color3.fromRGB(35, 130, 200),
		Material = Enum.Material.Glass,
		Transparency = 0.45,
		CanCollide = false,
		CanQuery = false,
		CanTouch = false,
		CastShadow = false,
	}, island)

	-- Areia da ilha
	part({
		Name = "Sand",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(10, 190, 190),
		CFrame = CFrame.new(center + Vector3.new(0, -1, 25)) * CFrame.Angles(0, 0, math.rad(90)),
		Color = Color3.fromRGB(240, 220, 160),
		Material = Enum.Material.Sand,
	}, island)
	part({
		Name = "Grass",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(2, 120, 120),
		CFrame = CFrame.new(center + Vector3.new(0, 4.2, 40)) * CFrame.Angles(0, 0, math.rad(90)),
		Color = Color3.fromRGB(110, 190, 90),
		Material = Enum.Material.Grass,
	}, island)

	-- Palmeiras
	for i = 1, 7 do
		local angle = i / 7 * math.pi * 2
		local base = center + Vector3.new(math.cos(angle) * 50, 4, 40 + math.sin(angle) * 50)
		local height = rng:NextNumber(16, 24)
		local lean = CFrame.Angles(rng:NextNumber(-0.2, 0.2), 0, rng:NextNumber(-0.2, 0.2))
		local trunkCF = CFrame.new(base) * lean * CFrame.new(0, height / 2, 0)
		part({ Name = "Trunk", Size = Vector3.new(1.6, height, 1.6), CFrame = trunkCF, Color = Color3.fromRGB(140, 100, 60), Material = Enum.Material.Wood }, island)
		local top = (trunkCF * CFrame.new(0, height / 2, 0)).Position
		for leaf = 1, 6 do
			local leafAngle = leaf / 6 * math.pi * 2
			part({
				Name = "Leaf",
				Size = Vector3.new(2.5, 0.4, 10),
				CFrame = CFrame.new(top) * CFrame.Angles(0, leafAngle, 0) * CFrame.Angles(math.rad(-20), 0, 0) * CFrame.new(0, 0, -5),
				Color = Color3.fromRGB(70, 170, 70),
				Material = Enum.Material.Grass,
				CanCollide = false,
			}, island)
		end
	end

	-- Píer até a plataforma de mergulho
	local platform = GameConfig.DivePlatformCenter
	local pierStart = center.Z - 63
	local pierEnd = platform.Z + 10
	local pierLength = pierStart - pierEnd
	part({
		Name = "Pier",
		Size = Vector3.new(14, 1, pierLength),
		Position = Vector3.new(0, platform.Y, pierEnd + pierLength / 2),
		Color = Color3.fromRGB(150, 105, 65),
		Material = Enum.Material.WoodPlanks,
	}, island)
	for z = pierEnd, pierStart, 12 do
		for _, side in { -1, 1 } do
			part({ Name = "Post", Size = Vector3.new(1, 18, 1), Position = Vector3.new(side * 7.5, platform.Y - 7, z), Color = Color3.fromRGB(110, 75, 45), Material = Enum.Material.Wood }, island)
			part({ Name = "Rail", Size = Vector3.new(0.5, 3, 0.5), Position = Vector3.new(side * 7.5, platform.Y + 2, z), Color = Color3.fromRGB(110, 75, 45), Material = Enum.Material.Wood }, island)
		end
	end
	for _, side in { -1, 1 } do
		part({ Name = "Railing", Size = Vector3.new(0.5, 0.5, pierLength), Position = Vector3.new(side * 7.5, platform.Y + 3.5, pierEnd + pierLength / 2), Color = Color3.fromRGB(110, 75, 45), Material = Enum.Material.Wood }, island)
	end

	-- Plataforma de mergulho
	local divePad = part({
		Name = "DivePlatform",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(1, 30, 30),
		CFrame = CFrame.new(platform) * CFrame.Angles(0, 0, math.rad(90)),
		Color = Color3.fromRGB(60, 70, 90),
		Material = Enum.Material.DiamondPlate,
	}, island)
	part({
		Name = "DiveRing",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(0.2, 16, 16),
		CFrame = CFrame.new(platform + Vector3.new(0, 0.55, 0)) * CFrame.Angles(0, 0, math.rad(90)),
		Color = Color3.fromRGB(80, 230, 255),
		Material = Enum.Material.Neon,
		CanCollide = false,
	}, island)
	local prompt = Instance.new("ProximityPrompt")
	prompt.Name = "DivePrompt"
	prompt.ActionText = "Mergulhar"
	prompt.ObjectText = "Submarino"
	prompt.KeyboardKeyCode = Enum.KeyCode.E
	prompt.MaxActivationDistance = 16
	prompt.RequiresLineOfSight = false
	prompt.Parent = divePad

	-- Barracas (Loja e Bestiário)
	local function booth(name: string, label: string, color: Color3, position: Vector3)
		local base = part({ Name = name, Size = Vector3.new(14, 7, 8), Position = position + Vector3.new(0, 3.5, 0), Color = Color3.fromRGB(230, 220, 200), Material = Enum.Material.WoodPlanks }, island)
		part({ Name = "Roof", Size = Vector3.new(17, 1, 11), CFrame = CFrame.new(position + Vector3.new(0, 9, 0)) * CFrame.Angles(math.rad(-10), 0, 0), Color = color, Material = Enum.Material.Fabric }, island)
		local sign = part({ Name = "Sign", Size = Vector3.new(12, 3, 0.4), Position = position + Vector3.new(0, 11.5, 1), Color = Color3.fromRGB(30, 35, 50) }, island)
		local gui = Instance.new("SurfaceGui")
		gui.Face = Enum.NormalId.Back
		gui.PixelsPerStud = 40
		gui.Parent = sign
		local text = Instance.new("TextLabel")
		text.Size = UDim2.fromScale(1, 1)
		text.BackgroundTransparency = 1
		text.Font = Enum.Font.FredokaOne
		text.TextScaled = true
		text.TextColor3 = Color3.new(1, 1, 1)
		text.Text = label
		text.Parent = gui
		local boothPrompt = Instance.new("ProximityPrompt")
		boothPrompt.Name = name .. "Prompt"
		boothPrompt.ActionText = "Abrir"
		boothPrompt.ObjectText = label
		boothPrompt.MaxActivationDistance = 12
		boothPrompt.RequiresLineOfSight = false
		boothPrompt.Parent = base
		return base
	end
	booth("Shop", "LOJA DO SUBMARINO", Color3.fromRGB(255, 170, 40), center + Vector3.new(-30, 4.5, -25))
	booth("Bestiary", "BESTIÁRIO", Color3.fromRGB(170, 90, 255), center + Vector3.new(30, 4.5, -25))

	local spawn = Instance.new("SpawnLocation")
	spawn.Name = "Spawn"
	spawn.Anchored = true
	spawn.Neutral = true
	spawn.Duration = 0
	spawn.Size = Vector3.new(12, 1, 12)
	spawn.CFrame = GameConfig.SpawnCFrame * CFrame.new(0, -1, 0)
	spawn.Color = Color3.fromRGB(80, 230, 255)
	spawn.Material = Enum.Material.SmoothPlastic
	spawn.Transparency = 0.5
	spawn.Parent = island
end

local function setupLighting()
	for _, child in Lighting:GetChildren() do
		if child:IsA("Atmosphere") then
			child:Destroy() -- Atmosphere ignora a neblina que usamos para o efeito de profundidade
		end
	end
	Lighting.FogStart = 0
	Lighting.FogEnd = 2000

	local bloom = Lighting:FindFirstChild("Bloom") or Instance.new("BloomEffect")
	bloom.Name = "Bloom"
	bloom.Intensity = 0.9
	bloom.Size = 30
	bloom.Threshold = 0.9
	bloom.Parent = Lighting

	local cc = Lighting:FindFirstChild("DepthColor") or Instance.new("ColorCorrectionEffect")
	cc.Name = "DepthColor"
	cc.Parent = Lighting
end

function WorldBuilder.Build()
	local existing = workspace:FindFirstChild("Map")
	if existing then
		existing:Destroy()
	end
	local map = Instance.new("Folder")
	map.Name = "Map"

	buildShaft(map)
	buildDecor(map)
	buildIsland(map)
	setupLighting()

	map.Parent = workspace
	return map
end

return WorldBuilder

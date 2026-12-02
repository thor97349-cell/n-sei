-- Gera o mapa inteiro por código: ilha (Terrain), mar de verdade, píer, o fosso de 2.600 m
-- e a decoração de cada zona. Palmeiras e rochas usam os modelos do Blender se existirem.

local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Assets = require(Shared.Assets)
local Creatures = require(Shared.Config.Creatures)
local CreatureVisuals = require(Shared.CreatureVisuals)
local GameConfig = require(Shared.Config.GameConfig)
local Zones = require(Shared.Config.Zones)
local World = require(Shared.World)

local WorldBuilder = {}

local ROW_HEIGHT = 26
local BLOCKS_PER_RING = 30
local WALL_THICKNESS = 34
local TERRAIN_SHAFT_RADIUS = 116 -- raio do buraco no Terrain (topo do fosso)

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
		-- O topo do fosso (até ~48 m) é feito de Terrain; as paredes de peças começam abaixo.
		if topY - row * ROW_HEIGHT > -(GameConfig.TerrainWaterDepth + 8) then
			continue
		end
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
			local radius = if depth < 58 then TERRAIN_SHAFT_RADIUS - 1 else World.RadiusAt(depth)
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

local WOOD = Color3.fromRGB(150, 105, 65)
local WOOD_DARK = Color3.fromRGB(105, 72, 44)

-- Terreno: mar, fundo de areia, recife em volta do buraco, ilha com praia e morrinhos.
local function buildTerrain()
	local terrain = workspace.Terrain
	local surface = GameConfig.SurfaceY
	local waterDepth = GameConfig.TerrainWaterDepth
	local center = GameConfig.IslandCenter

	terrain:Clear()
	terrain.WaterColor = Color3.fromRGB(20, 140, 175)
	terrain.WaterTransparency = 0.8
	terrain.WaterReflectance = 0.6
	terrain.WaterWaveSize = 0.12
	terrain.WaterWaveSpeed = 9
	terrain:SetMaterialColor(Enum.Material.Sand, Color3.fromRGB(238, 216, 160))
	terrain:SetMaterialColor(Enum.Material.Grass, Color3.fromRGB(105, 180, 70))
	terrain:SetMaterialColor(Enum.Material.LeafyGrass, Color3.fromRGB(95, 172, 66))
	terrain:SetMaterialColor(Enum.Material.Rock, Color3.fromRGB(125, 120, 112))
	terrain:SetMaterialColor(Enum.Material.Slate, Color3.fromRGB(95, 100, 105))

	-- Mar e fundo de areia
	terrain:FillBlock(CFrame.new(0, surface - waterDepth / 2, 0), Vector3.new(1400, waterDepth, 1400), Enum.Material.Water)
	terrain:FillBlock(CFrame.new(0, surface - waterDepth - 8, 0), Vector3.new(1400, 16, 1400), Enum.Material.Sand)

	-- Recife em volta do abismo (fica logo abaixo da superfície, dá para ver pela água)
	terrain:FillCylinder(CFrame.new(0, surface - 30, 0), 52, 175, Enum.Material.Rock)
	for _ = 1, 46 do
		local angle = rng:NextNumber(0, math.pi * 2)
		local radius = rng:NextNumber(TERRAIN_SHAFT_RADIUS + 8, 172)
		local position = Vector3.new(math.cos(angle) * radius, surface - rng:NextNumber(3, 9), math.sin(angle) * radius)
		if not (math.abs(position.X) < 18 and position.Z > 0) then -- não bloquear o píer
			local material = if rng:NextNumber() < 0.6 then Enum.Material.Rock else Enum.Material.Slate
			terrain:FillBall(position, rng:NextNumber(5, 11), material)
		end
	end

	-- Ilha: base de areia com praia em rampa
	local islandTop = surface + 3
	terrain:FillCylinder(CFrame.new(center.X, (islandTop + surface - waterDepth - 12) / 2, center.Z), islandTop - (surface - waterDepth - 12), 92, Enum.Material.Sand)
	for i = 1, 30 do
		local angle = i / 30 * math.pi * 2
		terrain:FillBall(Vector3.new(center.X + math.cos(angle) * 90, islandTop - 22, center.Z + math.sin(angle) * 90), 22, Enum.Material.Sand)
	end
	-- Grama e morrinhos no fundo da ilha
	terrain:FillCylinder(CFrame.new(center.X, islandTop, center.Z + 18), 4, 58, Enum.Material.LeafyGrass)
	terrain:FillBall(Vector3.new(center.X + 30, islandTop - 16, center.Z + 52), 32, Enum.Material.Grass)
	terrain:FillBall(Vector3.new(center.X - 38, islandTop - 20, center.Z + 40), 28, Enum.Material.LeafyGrass)
	terrain:FillBall(Vector3.new(center.X - 5, islandTop - 26, center.Z + 75), 34, Enum.Material.Rock)

	-- O buraco do abismo: tira tudo e coloca só água no topo
	terrain:FillCylinder(CFrame.new(0, surface - 20, 0), 120, TERRAIN_SHAFT_RADIUS, Enum.Material.Air)
	terrain:FillCylinder(CFrame.new(0, surface - waterDepth / 2, 0), waterDepth, TERRAIN_SHAFT_RADIUS, Enum.Material.Water)
end

-- Altura do chão (Terrain) num ponto, para apoiar palmeiras e pedras.
local function groundAt(x: number, z: number, fallback: number): number
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { workspace.Terrain }
	params.IgnoreWater = true
	local hit = workspace:Raycast(Vector3.new(x, 120, z), Vector3.new(0, -240, 0), params)
	return if hit then hit.Position.Y else fallback
end

local function placeAsset(name: string, height: number, cf: CFrame, parent: Instance): boolean
	local model, frame = Assets.CloneScaled({ name }, height)
	if not model or not frame then
		return false
	end
	-- apoia a base do modelo no chão (cf = ponto no chão)
	local _, size = model:GetBoundingBox()
	local delta = (cf * CFrame.new(0, size.Y / 2, 0)) * frame:Inverse()
	for _, item in model:GetDescendants() do
		if item:IsA("BasePart") then
			item.CFrame = delta * item.CFrame
			item.Anchored = true
		end
	end
	model.Name = name
	model.Parent = parent
	return true
end

local function proceduralPalm(cf: CFrame, parent: Instance)
	local height = rng:NextNumber(18, 26)
	local segments = 7
	local lean = rng:NextNumber(0.05, 0.12)
	local current = cf
	for i = 1, segments do
		local length = height / segments
		local segment = current * CFrame.Angles(lean, 0, 0) * CFrame.new(0, length / 2, 0)
		part({
			Name = "Trunk",
			Size = Vector3.new(1.9 - i * 0.12, length + 0.4, 1.9 - i * 0.12),
			CFrame = segment,
			Color = if i % 2 == 0 then WOOD else WOOD_DARK,
			Material = Enum.Material.Wood,
		}, parent)
		current = segment * CFrame.new(0, length / 2, 0)
	end
	local top = current.Position
	for i = 1, 3 do
		local angle = i / 3 * math.pi * 2
		part({ Name = "Coconut", Shape = Enum.PartType.Ball, Size = Vector3.one * 1.2, Position = top + Vector3.new(math.cos(angle) * 0.8, -0.6, math.sin(angle) * 0.8), Color = Color3.fromRGB(110, 75, 40) }, parent)
	end
	for leaf = 1, 8 do
		local yaw = leaf / 8 * math.pi * 2
		local base = CFrame.new(top) * CFrame.Angles(0, yaw, 0)
		for k = 0, 2 do
			part({
				Name = "Leaf",
				Size = Vector3.new(3.2 - k * 0.8, 0.3, 4),
				CFrame = base * CFrame.new(0, -k * 1.1, -2 - k * 3.6) * CFrame.Angles(math.rad(-10 - k * 18), 0, 0),
				Color = if (leaf + k) % 2 == 0 then Color3.fromRGB(70, 170, 70) else Color3.fromRGB(50, 135, 55),
				Material = Enum.Material.Grass,
				CanCollide = false,
			}, parent)
		end
	end
end

local function surfaceLabel(target: BasePart, face: Enum.NormalId, text: string, color: Color3, pixels: number?)
	local gui = Instance.new("SurfaceGui")
	gui.Face = face
	gui.PixelsPerStud = pixels or 40
	gui.LightInfluence = 0
	gui.Parent = target
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.Font = Enum.Font.FredokaOne
	label.TextScaled = true
	label.TextColor3 = color
	label.Text = text
	label.Parent = gui
	local stroke = Instance.new("UIStroke")
	stroke.Thickness = 3
	stroke.Color = Color3.new(0, 0, 0)
	stroke.Parent = label
	return label
end

-- Barraca com toldo listrado. cf: centro do chão, com a frente (-Z) virada para o caminho.
local function booth(name: string, title: string, color: Color3, cf: CFrame, parent: Instance)
	local folder = Instance.new("Model")
	folder.Name = name .. "Booth"
	folder.Parent = parent
	part({ Name = "Floor", Size = Vector3.new(16, 1, 11), CFrame = cf * CFrame.new(0, 0.5, 0), Color = WOOD, Material = Enum.Material.WoodPlanks }, folder)
	local counter = part({ Name = name, Size = Vector3.new(14, 3.6, 2.2), CFrame = cf * CFrame.new(0, 2.8, -3.8), Color = Color3.fromRGB(240, 230, 210), Material = Enum.Material.WoodPlanks }, folder)
	part({ Name = "CounterTrim", Size = Vector3.new(14.3, 0.6, 2.5), CFrame = cf * CFrame.new(0, 4.8, -3.8), Color = color, Material = Enum.Material.SmoothPlastic }, folder)
	part({ Name = "BackWall", Size = Vector3.new(15, 10, 0.8), CFrame = cf * CFrame.new(0, 6, 4.8), Color = Color3.fromRGB(235, 225, 205), Material = Enum.Material.WoodPlanks }, folder)
	for _, x in { -7, 7 } do
		for _, z in { -5, 4.8 } do
			part({ Name = "Post", Size = Vector3.new(0.9, 11.5, 0.9), CFrame = cf * CFrame.new(x, 6.5, z), Color = WOOD_DARK, Material = Enum.Material.Wood }, folder)
		end
	end
	-- toldo listrado inclinado
	for i = 0, 6 do
		local x = -7.2 + i * 2.4
		part({
			Name = "Awning",
			Size = Vector3.new(2.4, 0.35, 12.5),
			CFrame = cf * CFrame.new(x, 12.4, -0.6) * CFrame.Angles(math.rad(-14), 0, 0),
			Color = if i % 2 == 0 then color else Color3.fromRGB(250, 250, 250),
			Material = Enum.Material.Fabric,
		}, folder)
	end
	local sign = part({ Name = "Sign", Size = Vector3.new(13, 3.4, 0.5), CFrame = cf * CFrame.new(0, 15.6, -5.6), Color = Color3.fromRGB(25, 30, 48) }, folder)
	part({ Name = "SignTrim", Size = Vector3.new(13.6, 4, 0.3), CFrame = cf * CFrame.new(0, 15.6, -5.3), Color = color, Material = Enum.Material.Neon }, folder)
	surfaceLabel(sign, Enum.NormalId.Front, title, Color3.new(1, 1, 1))
	-- círculo brilhante no chão para chamar a atenção
	part({
		Name = "Glow",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(0.2, 9, 9),
		CFrame = cf * CFrame.new(0, 0.15, -8.5) * CFrame.Angles(0, 0, math.rad(90)),
		Color = color,
		Material = Enum.Material.Neon,
		Transparency = 0.35,
		CanCollide = false,
	}, folder)
	local prompt = Instance.new("ProximityPrompt")
	prompt.Name = name .. "Prompt"
	prompt.ActionText = "Abrir"
	prompt.ObjectText = title
	prompt.MaxActivationDistance = 14
	prompt.RequiresLineOfSight = false
	prompt.Parent = counter
	return folder
end

local function buildIsland(parent: Folder)
	local island = Instance.new("Folder")
	island.Name = "Island"
	island.Parent = parent

	buildTerrain()

	local center = GameConfig.IslandCenter
	local deckY = GameConfig.DivePlatformCenter.Y

	-- Palmeiras (modelo do Blender se existir)
	local palms = Instance.new("Folder")
	palms.Name = "Palms"
	palms.Parent = island
	for i = 1, 11 do
		local angle = i / 11 * math.pi * 2 + rng:NextNumber(-0.15, 0.15)
		local radius = rng:NextNumber(60, 80)
		local x, z = center.X + math.cos(angle) * radius, center.Z + math.sin(angle) * radius
		local position = Vector3.new(x, groundAt(x, z, GameConfig.SurfaceY + 3), z)
		if not (math.abs(position.X) < 30 and position.Z < center.Z - 20) then -- deixa o caminho do píer livre
			local cf = CFrame.new(position) * CFrame.Angles(0, rng:NextNumber(0, math.pi * 2), 0)
			local name = if i % 2 == 0 then "Palmeira" else "Palmeira2"
			if not placeAsset(name, rng:NextNumber(20, 27), cf * CFrame.new(0, -1, 0), palms) then
				proceduralPalm(cf, palms)
			end
		end
	end

	-- Rochas na praia
	for i = 1, 14 do
		local angle = rng:NextNumber(0, math.pi * 2)
		local x, z = center.X + math.cos(angle) * 88, center.Z + math.sin(angle) * 88
		local position = Vector3.new(x, groundAt(x, z, GameConfig.SurfaceY), z)
		if not (math.abs(position.X) < 22 and position.Z < center.Z) then
			local cf = CFrame.new(position) * CFrame.Angles(0, rng:NextNumber(0, math.pi * 2), 0)
			if not placeAsset("Rocha" .. (i % 3 + 1), rng:NextNumber(6, 13), cf * CFrame.new(0, -1.5, 0), island) then
				workspace.Terrain:FillBall(position, rng:NextNumber(3, 6), Enum.Material.Rock)
			end
		end
	end

	-- Píer até a plataforma de mergulho
	local platform = GameConfig.DivePlatformCenter
	local pierStart = center.Z - 80
	local pierEnd = platform.Z + 10
	local pierLength = pierStart - pierEnd
	part({
		Name = "Pier",
		Size = Vector3.new(14, 1, pierLength),
		Position = Vector3.new(0, deckY, pierEnd + pierLength / 2),
		Color = WOOD,
		Material = Enum.Material.WoodPlanks,
	}, island)
	for z = pierEnd, pierStart, 12 do
		for _, side in { -1, 1 } do
			part({ Name = "Post", Size = Vector3.new(1.2, 26, 1.2), Position = Vector3.new(side * 7.5, deckY - 11, z), Color = WOOD_DARK, Material = Enum.Material.Wood }, island)
			part({ Name = "Rail", Size = Vector3.new(0.5, 3, 0.5), Position = Vector3.new(side * 7.5, deckY + 2, z), Color = WOOD_DARK, Material = Enum.Material.Wood }, island)
			part({ Name = "Lantern", Shape = Enum.PartType.Ball, Size = Vector3.one * 0.9, Position = Vector3.new(side * 7.5, deckY + 4, z), Color = Color3.fromRGB(255, 210, 120), Material = Enum.Material.Neon, CanCollide = false }, island)
		end
	end
	for _, side in { -1, 1 } do
		part({ Name = "Railing", Size = Vector3.new(0.5, 0.5, pierLength), Position = Vector3.new(side * 7.5, deckY + 3.4, pierEnd + pierLength / 2), Color = WOOD_DARK, Material = Enum.Material.Wood }, island)
	end

	-- Portal de entrada do píer
	local archZ = pierStart - 2
	for _, side in { -1, 1 } do
		part({ Name = "ArchPost", Size = Vector3.new(2, 18, 2), Position = Vector3.new(side * 9, deckY + 8.5, archZ), Color = WOOD_DARK, Material = Enum.Material.Wood }, island)
		part({ Name = "ArchTorch", Shape = Enum.PartType.Ball, Size = Vector3.one * 1.6, Position = Vector3.new(side * 9, deckY + 18.3, archZ), Color = Color3.fromRGB(90, 230, 255), Material = Enum.Material.Neon, CanCollide = false }, island)
	end
	local archSign = part({ Name = "ArchSign", Size = Vector3.new(22, 5, 1), Position = Vector3.new(0, deckY + 15, archZ), Color = Color3.fromRGB(15, 25, 50) }, island)
	part({ Name = "ArchTrim", Size = Vector3.new(23, 6, 0.6), Position = Vector3.new(0, deckY + 15, archZ), Color = Color3.fromRGB(80, 220, 255), Material = Enum.Material.Neon }, island)
	surfaceLabel(archSign, Enum.NormalId.Back, "⬇ O ABISMO ⬇", Color3.fromRGB(120, 235, 255))
	surfaceLabel(archSign, Enum.NormalId.Front, "VOLTE COM TESOUROS!", Color3.fromRGB(255, 220, 120))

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
		Size = Vector3.new(0.2, 18, 18),
		CFrame = CFrame.new(platform + Vector3.new(0, 0.55, 0)) * CFrame.Angles(0, 0, math.rad(90)),
		Color = Color3.fromRGB(80, 230, 255),
		Material = Enum.Material.Neon,
		CanCollide = false,
	}, island)
	part({
		Name = "DiveRingInner",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(0.25, 14, 14),
		CFrame = CFrame.new(platform + Vector3.new(0, 0.56, 0)) * CFrame.Angles(0, 0, math.rad(90)),
		Color = Color3.fromRGB(60, 70, 90),
		Material = Enum.Material.DiamondPlate,
		CanCollide = false,
	}, island)
	local beam = part({
		Name = "DiveBeacon",
		Size = Vector3.new(1, 1, 1),
		Position = platform + Vector3.new(0, 1, 0),
		Transparency = 1,
		CanCollide = false,
		CanQuery = false,
	}, island)
	local sparkle = Instance.new("ParticleEmitter")
	sparkle.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	sparkle.Color = ColorSequence.new(Color3.fromRGB(120, 235, 255))
	sparkle.LightEmission = 1
	sparkle.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.5), NumberSequenceKeypoint.new(1, 0) })
	sparkle.Lifetime = NumberRange.new(1.5, 2.5)
	sparkle.Speed = NumberRange.new(3, 6)
	sparkle.SpreadAngle = Vector2.new(30, 30)
	sparkle.Rate = 14
	sparkle.EmissionDirection = Enum.NormalId.Top
	sparkle.Parent = beam
	local prompt = Instance.new("ProximityPrompt")
	prompt.Name = "DivePrompt"
	prompt.ActionText = "Mergulhar"
	prompt.ObjectText = "Submarino"
	prompt.KeyboardKeyCode = Enum.KeyCode.E
	prompt.MaxActivationDistance = 16
	prompt.RequiresLineOfSight = false
	prompt.Parent = divePad

	-- Barracas viradas para o caminho
	local pathPoint = Vector3.new(0, GameConfig.SurfaceY + 3, center.Z - 62)
	local shopPos = Vector3.new(-26, GameConfig.SurfaceY + 3, center.Z - 62)
	local bestiaryPos = Vector3.new(26, GameConfig.SurfaceY + 3, center.Z - 62)
	booth("Shop", "🛒 LOJA", Color3.fromRGB(255, 165, 35), CFrame.lookAt(shopPos, pathPoint), island)
	booth("Bestiary", "📖 BESTIÁRIO", Color3.fromRGB(160, 90, 255), CFrame.lookAt(bestiaryPos, pathPoint), island)

	-- Bolhas subindo do abismo (dá para ver do píer)
	for i = 1, 6 do
		local angle = i / 6 * math.pi * 2 + 0.4
		local radius = rng:NextNumber(25, 85)
		local emitterPart = part({
			Name = "BubbleColumn",
			Size = Vector3.new(6, 1, 6),
			Position = Vector3.new(math.cos(angle) * radius, GameConfig.SurfaceY - GameConfig.TerrainWaterDepth + 2, math.sin(angle) * radius),
			Transparency = 1,
			CanCollide = false,
			CanQuery = false,
		}, island)
		local bubbles = Instance.new("ParticleEmitter")
		bubbles.Texture = "rbxasset://textures/particles/sparkles_main.dds"
		bubbles.Color = ColorSequence.new(Color3.fromRGB(225, 250, 255))
		bubbles.LightEmission = 0.6
		bubbles.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.4), NumberSequenceKeypoint.new(1, 0.9) })
		bubbles.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.2), NumberSequenceKeypoint.new(0.9, 0.4), NumberSequenceKeypoint.new(1, 1) })
		bubbles.Lifetime = NumberRange.new(5, 7)
		bubbles.Speed = NumberRange.new(5, 8)
		bubbles.SpreadAngle = Vector2.new(8, 8)
		bubbles.Rate = 8
		bubbles.EmissionDirection = Enum.NormalId.Top
		bubbles.Parent = emitterPart
	end

	-- A sombra gigante que nada em círculos embaixo do píer (o cliente anima)
	local leviathanDef = Creatures.Get("LeviataBebe")
	if leviathanDef then
		local shadowDef = table.clone(leviathanDef)
		shadowDef.Size = 9
		shadowDef.Glow = nil
		local shadow = CreatureVisuals.Build(shadowDef)
		for _, item in shadow:GetDescendants() do
			if item:IsA("BasePart") then
				if item:IsA("MeshPart") then
					item.TextureID = ""
				end
				item.Color = Color3.fromRGB(8, 14, 24)
				item.Material = Enum.Material.SmoothPlastic
				item.CanCollide = false
			elseif item:IsA("Light") then
				item:Destroy()
			end
		end
		shadow.Name = "GiantShadow"
		shadow:PivotTo(CFrame.new(70, GameConfig.SurfaceY - 30, 0))
		shadow.Parent = island
	end

	local spawn = Instance.new("SpawnLocation")
	spawn.Name = "Spawn"
	spawn.Anchored = true
	spawn.Neutral = true
	spawn.Duration = 0
	spawn.Size = Vector3.new(12, 1, 12)
	spawn.CFrame = GameConfig.SpawnCFrame * CFrame.new(0, -3.5, 0)
	spawn.Transparency = 1
	spawn.CanCollide = false
	spawn.Parent = island
end

local function setupLighting()
	for _, child in Lighting:GetChildren() do
		if child:IsA("Atmosphere") then
			child:Destroy() -- o cliente cria a sua (só na superfície), senão a neblina de profundidade não funciona
		end
	end
	Lighting.FogStart = 0
	Lighting.FogEnd = 2500
	Lighting.EnvironmentDiffuseScale = 1
	Lighting.EnvironmentSpecularScale = 1
	Lighting.ShadowSoftness = 0.2
	Lighting.GeographicLatitude = 20

	local bloom = Lighting:FindFirstChild("Bloom") or Instance.new("BloomEffect")
	bloom.Name = "Bloom"
	bloom.Intensity = 0.8
	bloom.Size = 28
	bloom.Threshold = 0.95
	bloom.Parent = Lighting

	local rays = Lighting:FindFirstChild("SunRays") or Instance.new("SunRaysEffect")
	rays.Name = "SunRays"
	rays.Intensity = 0.06
	rays.Spread = 0.6
	rays.Parent = Lighting

	local cc = Lighting:FindFirstChild("DepthColor") or Instance.new("ColorCorrectionEffect")
	cc.Name = "DepthColor"
	cc.Parent = Lighting

	local clouds = workspace.Terrain:FindFirstChildOfClass("Clouds") or Instance.new("Clouds")
	clouds.Cover = 0.55
	clouds.Density = 0.6
	clouds.Color = Color3.fromRGB(255, 255, 255)
	clouds.Parent = workspace.Terrain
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

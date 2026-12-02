-- Monta o visual das criaturas.
-- Se o modelo do Blender estiver em ReplicatedStorage > Assets (mesmo nome do Id), usa ele.
-- Senão, monta um modelo provisório com peças (bonito o bastante para testar).
-- Todo modelo sai com uma peça "Root" ancorada (PrimaryPart) virada para -Z.

local Mutations = require(script.Parent.Config.Mutations)
local Assets = require(script.Parent.Assets)

local CreatureVisuals = {}

local SPARKLE_TEXTURE = "rbxasset://textures/particles/sparkles_main.dds"
local WHITE = Color3.fromRGB(245, 245, 245)
local BLACK = Color3.fromRGB(15, 15, 20)

local function newPart(kind: string): BasePart
	local part = Instance.new("Part")
	if kind == "ball" then
		part.Shape = Enum.PartType.Ball
	elseif kind == "cylinder" then
		part.Shape = Enum.PartType.Cylinder
	elseif kind == "ellipsoid" then
		local mesh = Instance.new("SpecialMesh")
		mesh.MeshType = Enum.MeshType.Sphere
		mesh.Parent = part
	end
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	part.Material = Enum.Material.SmoothPlastic
	return part
end

-- Cria um "pincel" que adiciona peças relativas à Root, já na escala da criatura.
local function makeBuilder(model: Model, root: BasePart, scale: number)
	local function add(kind: string, size: Vector3, cf: CFrame, color: Color3, opts: { [string]: any }?): BasePart
		local part = newPart(kind)
		part.Size = size * scale
		part.CFrame = root.CFrame * (CFrame.new(cf.Position * scale) * cf.Rotation)
		part.Color = color
		if opts then
			if opts.Material then
				part.Material = opts.Material
			end
			if opts.Transparency then
				part.Transparency = opts.Transparency
			end
			if opts.Eye then
				part:SetAttribute("Eye", true)
			end
			if opts.Glow then
				part:SetAttribute("Glow", true)
			end
		end
		part.Parent = model
		return part
	end

	local function eyes(x: number, y: number, z: number, radius: number)
		for _, side in { -1, 1 } do
			add("ball", Vector3.one * radius, CFrame.new(x * side, y, z), WHITE, { Eye = true })
			add("ball", Vector3.one * radius * 0.55, CFrame.new((x + radius * 0.3) * side, y, z - radius * 0.3), BLACK, { Eye = true })
		end
	end

	return add, eyes
end

local function rot(x: number, y: number, z: number): CFrame
	return CFrame.Angles(math.rad(x), math.rad(y), math.rad(z))
end

local SHAPES = {}

function SHAPES.fish(add, eyes, def)
	local col = def.Color
	local accent = def.Glow or col:Lerp(WHITE, 0.35)
	local finOpts = if def.Glow then { Material = Enum.Material.Neon, Glow = true } else nil
	add("ellipsoid", Vector3.new(1.3, 1.6, 2.6), CFrame.new(0, 0, 0), col)
	add("ellipsoid", Vector3.new(1.32, 0.5, 1.8), CFrame.new(0, -0.35, -0.1), col:Lerp(WHITE, 0.5))
	add("ellipsoid", Vector3.new(0.18, 1.6, 1.1), CFrame.new(0, 0, 1.6), accent, finOpts)
	add("ellipsoid", Vector3.new(0.15, 0.9, 1.2), CFrame.new(0, 0.85, 0.2), accent, finOpts)
	add("ellipsoid", Vector3.new(0.8, 0.12, 0.5), CFrame.new(0.65, -0.2, -0.2) * rot(0, -25, -20), accent)
	add("ellipsoid", Vector3.new(0.8, 0.12, 0.5), CFrame.new(-0.65, -0.2, -0.2) * rot(0, 25, 20), accent)
	eyes(0.5, 0.25, -0.85, 0.36)
end

function SHAPES.angler(add, eyes, def)
	local col = def.Color
	add("ellipsoid", Vector3.new(1.6, 1.6, 2.2), CFrame.new(0, 0, 0), col)
	add("ellipsoid", Vector3.new(1.4, 0.4, 0.9), CFrame.new(0, -0.55, -0.85), Color3.fromRGB(30, 10, 15))
	for i = -2, 2 do
		add("ellipsoid", Vector3.new(0.12, 0.3, 0.12), CFrame.new(i * 0.22, -0.32, -1.05), WHITE)
	end
	add("ellipsoid", Vector3.new(0.18, 1.3, 1), CFrame.new(0, 0, 1.4), col:Lerp(WHITE, 0.2))
	add("cylinder", Vector3.new(1.4, 0.08, 0.08), CFrame.new(0, 1.15, -0.9) * rot(0, 90, -50), col)
	add("ball", Vector3.one * 0.45, CFrame.new(0, 1.45, -1.55), def.Glow or Color3.fromRGB(255, 240, 150), { Material = Enum.Material.Neon, Glow = true })
	eyes(0.55, 0.35, -0.75, 0.3)
end

function SHAPES.eel(add, eyes, def)
	local col = def.Color
	local segments = 6
	for i = 0, segments - 1 do
		local t = i / segments
		local w = 1 - t * 0.6
		add("ellipsoid", Vector3.new(0.85 * w, 0.95 * w, 1.5), CFrame.new(math.sin(i * 0.9) * 0.35, 0, i * 1.1), col)
		if def.Glow and i % 2 == 1 then
			for _, side in { -1, 1 } do
				add("ball", Vector3.one * 0.22, CFrame.new(math.sin(i * 0.9) * 0.35 + side * 0.4 * w, 0.1, i * 1.1), def.Glow, { Material = Enum.Material.Neon, Glow = true })
			end
		end
	end
	add("ellipsoid", Vector3.new(0.12, 0.9, 1.2), CFrame.new(math.sin(segments * 0.9) * 0.35, 0, segments * 1.1), col:Lerp(WHITE, 0.25))
	eyes(0.33, 0.2, -0.45, 0.25)
end

function SHAPES.jelly(add, _eyes, def)
	local col = def.Color
	local glowOpts = if def.Glow then { Material = Enum.Material.Neon, Glow = true } else nil
	add("ellipsoid", Vector3.new(2.2, 1.4, 2.2), CFrame.new(0, 0.5, 0), col, { Transparency = 0.25 })
	add("ellipsoid", Vector3.new(1.2, 0.8, 1.2), CFrame.new(0, 0.5, 0), def.Glow or col:Lerp(WHITE, 0.5), glowOpts)
	for i = 0, 7 do
		local angle = i / 8 * math.pi * 2
		local length = 2 + (i % 3) * 0.5
		add("cylinder", Vector3.new(length, 0.12, 0.12), CFrame.new(math.cos(angle) * 0.65, -length / 2, math.sin(angle) * 0.65) * rot(0, 0, 90), col:Lerp(WHITE, 0.3), glowOpts)
	end
end

function SHAPES.squid(add, eyes, def)
	local col = def.Color
	local opts = if def.Glass then { Material = Enum.Material.Glass, Transparency = 0.3 } else nil
	add("ellipsoid", Vector3.new(1.2, 1.2, 3), CFrame.new(0, 0, 0.9), col, opts)
	add("ellipsoid", Vector3.new(2, 0.15, 1), CFrame.new(0, 0, 2.2), col:Lerp(WHITE, 0.2), opts)
	add("ellipsoid", Vector3.new(1.1, 1.1, 1), CFrame.new(0, 0, -0.6), col, opts)
	for i = 0, 5 do
		local angle = i / 6 * math.pi * 2
		add("cylinder", Vector3.new(2.2, 0.16, 0.16), CFrame.new(math.cos(angle) * 0.35, math.sin(angle) * 0.35, -1.9) * rot(0, 90, 0), col:Lerp(WHITE, 0.15), opts)
	end
	eyes(0.5, 0.2, -0.75, 0.32)
end

function SHAPES.ray(add, eyes, def)
	local col = def.Color
	local opts = if def.Glass then { Material = Enum.Material.Glass, Transparency = 0.3 } else nil
	add("ellipsoid", Vector3.new(4, 0.45, 2.6), CFrame.new(0, 0, 0), col, opts)
	add("ellipsoid", Vector3.new(1.4, 0.6, 2), CFrame.new(0, 0.1, -0.1), col:Lerp(BLACK, 0.2), opts)
	add("cylinder", Vector3.new(3.2, 0.12, 0.12), CFrame.new(0, 0, 2.7) * rot(0, 90, 0), col:Lerp(BLACK, 0.3))
	for i = 1, 5 do
		add("ellipsoid", Vector3.new(0.35, 0.47, 0.35), CFrame.new(math.cos(i * 1.7) * 1.2, 0.02, math.sin(i * 2.3) * 0.7), col:Lerp(WHITE, 0.5))
	end
	eyes(0.35, 0.35, -0.75, 0.22)
end

function SHAPES.crab(add, eyes, def)
	local col = def.Color
	add("ellipsoid", Vector3.new(2.2, 1, 1.6), CFrame.new(0, 0, 0), col)
	for _, side in { -1, 1 } do
		add("ellipsoid", Vector3.new(0.9, 0.7, 1.1), CFrame.new(1.4 * side, 0.15, -1.1), col:Lerp(WHITE, 0.15))
		add("cylinder", Vector3.new(0.8, 0.2, 0.2), CFrame.new(1.1 * side, 0.05, -0.55) * rot(0, 50 * side, 0), col)
		for leg = -1, 1 do
			add("cylinder", Vector3.new(1.2, 0.14, 0.14), CFrame.new(1.25 * side, -0.35, leg * 0.45) * rot(0, 0, -35 * side), col:Lerp(BLACK, 0.2))
		end
	end
	add("cylinder", Vector3.new(0.5, 0.1, 0.1), CFrame.new(0.3, 0.6, -0.55) * rot(0, 0, 90), col)
	add("cylinder", Vector3.new(0.5, 0.1, 0.1), CFrame.new(-0.3, 0.6, -0.55) * rot(0, 0, 90), col)
	eyes(0.3, 0.9, -0.55, 0.28)
end

function SHAPES.star(add, _eyes, def)
	local col = def.Color
	add("ellipsoid", Vector3.new(1, 0.45, 1), CFrame.new(0, 0, 0), col)
	for i = 0, 4 do
		local angle = i * 72
		add("ellipsoid", Vector3.new(0.55, 0.3, 1.5), CFrame.Angles(0, math.rad(angle), 0) * CFrame.new(0, 0, -0.85), col)
		add("ball", Vector3.one * 0.18, CFrame.Angles(0, math.rad(angle), 0) * CFrame.new(0, 0.12, -0.7), col:Lerp(WHITE, 0.6))
	end
	add("ball", Vector3.one * 0.22, CFrame.new(0.15, 0.2, -0.1), WHITE, { Eye = true })
	add("ball", Vector3.one * 0.22, CFrame.new(-0.15, 0.2, -0.1), WHITE, { Eye = true })
end

function SHAPES.turtle(add, eyes, def)
	local col = def.Color
	add("ellipsoid", Vector3.new(2.4, 1.2, 2.8), CFrame.new(0, 0.2, 0), col:Lerp(Color3.fromRGB(120, 80, 40), 0.35))
	add("ellipsoid", Vector3.new(2.2, 0.5, 2.6), CFrame.new(0, -0.2, 0), col:Lerp(WHITE, 0.4))
	for i = 0, 5 do
		add("ellipsoid", Vector3.new(0.7, 0.3, 0.7), CFrame.new(math.cos(i) * 0.6, 0.75, math.sin(i * 1.3) * 0.7), col:Lerp(BLACK, 0.3))
	end
	add("ellipsoid", Vector3.new(0.8, 0.75, 1), CFrame.new(0, 0.1, -1.75), col)
	for _, side in { -1, 1 } do
		add("ellipsoid", Vector3.new(1.5, 0.18, 0.6), CFrame.new(1.4 * side, -0.1, -0.7) * rot(0, -20 * side, 0), col)
		add("ellipsoid", Vector3.new(0.9, 0.16, 0.5), CFrame.new(1.1 * side, -0.1, 1) * rot(0, 30 * side, 0), col)
	end
	eyes(0.3, 0.25, -2.05, 0.22)
end

function SHAPES.orb(add, _eyes, def)
	local col = def.Color
	add("ball", Vector3.one * 1.6, CFrame.new(0, 0, 0), col, { Material = Enum.Material.Neon, Glow = true })
	add("ball", Vector3.one * 2.4, CFrame.new(0, 0, 0), col:Lerp(WHITE, 0.3), { Material = Enum.Material.Glass, Transparency = 0.6 })
	for i = 0, 9 do
		local angle = i / 10 * math.pi * 2
		add("ball", Vector3.one * 0.3, CFrame.new(math.cos(angle) * 1.9, math.sin(angle * 2) * 0.3, math.sin(angle) * 1.9), WHITE, { Material = Enum.Material.Neon, Glow = true })
	end
end

function SHAPES.eye(add, _eyes, def)
	local col = def.Color
	add("ball", Vector3.one * 2, CFrame.new(0, 0, 0), Color3.fromRGB(235, 225, 215))
	add("ball", Vector3.one * 1, CFrame.new(0, 0, -0.62), col, { Eye = true })
	add("ball", Vector3.one * 0.5, CFrame.new(0, 0, -0.95), BLACK, { Eye = true })
	for i = 0, 4 do
		local angle = i / 5 * math.pi * 2
		add("cylinder", Vector3.new(2, 0.12, 0.12), CFrame.new(math.cos(angle) * 0.45, math.sin(angle) * 0.45, 1.6) * rot(0, 90, 0), col:Lerp(BLACK, 0.4))
	end
end

local function weldToRoot(model: Model, root: BasePart)
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") and part ~= root then
			part.Anchored = false
			part.CanCollide = false
			part.CanTouch = false
			part.CanQuery = false
			part.Massless = true
			part.CastShadow = false
			if #part:GetJoints() == 0 then
				local weld = Instance.new("WeldConstraint")
				weld.Part0 = root
				weld.Part1 = part
				weld.Parent = part
			end
		end
	end
end

-- Quanto a maior medida do modelo do Blender ocupa (em studs), por formato, antes do def.Size.
local ASSET_SIZE = {
	fish = 3.6,
	angler = 3.6,
	eel = 5,
	jelly = 4.4,
	squid = 4.8,
	ray = 4.4,
	crab = 4,
	star = 3.4,
	turtle = 4,
	orb = 4.2,
	eye = 4,
}

local function fromAssets(def): (Model?, BasePart?)
	local model, frame = Assets.CloneScaled({ def.Id }, (ASSET_SIZE[def.Shape] or 3.6) * def.Size)
	if not model or not frame then
		return nil, nil
	end
	local root = Instance.new("Part")
	root.Name = "Root"
	root.Size = Vector3.one * 2 * def.Size
	root.Transparency = 1
	root.CFrame = frame
	root.Parent = model
	model.PrimaryPart = root
	return model, root
end

function CreatureVisuals.Build(def): Model
	local model, root = fromAssets(def)

	if not model or not root then
		model = Instance.new("Model")
		root = Instance.new("Part")
		root.Name = "Root"
		root.Size = Vector3.one * 2 * def.Size
		root.Transparency = 1
		root.CFrame = CFrame.new()
		root.Parent = model
		model.PrimaryPart = root

		local add, eyes = makeBuilder(model, root, def.Size)
		local shape = SHAPES[def.Shape] or SHAPES.fish
		shape(add, eyes, def)
	end
	assert(model and root, "falha ao montar a criatura")

	root.Anchored = true
	root.CanCollide = false
	root.CanTouch = false
	root.CanQuery = false
	weldToRoot(model, root)

	if def.Glow then
		local light = Instance.new("PointLight")
		light.Name = "GlowLight"
		light.Color = def.Glow
		light.Range = 10 * def.Size
		light.Brightness = 1.2
		light.Shadows = false
		light.Parent = root
	end

	model.Name = def.Id
	model:SetAttribute("CreatureId", def.Id)
	return model
end

function CreatureVisuals.ApplyMutation(model: Model, mutationId: string?)
	if not mutationId then
		return
	end
	local def = Mutations.Defs[mutationId]
	if not def then
		return
	end
	local root = model.PrimaryPart
	if not root then
		return
	end

	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") and part ~= root and not part:GetAttribute("Eye") then
			if part:IsA("MeshPart") and mutationId ~= "Brilhante" then
				part.TextureID = "" -- sem a textura, a cor da mutação aparece no modelo todo
			end
			if mutationId == "Dourada" then
				part.Color = def.Color
				part.Material = Enum.Material.Metal
				part.Reflectance = 0.35
			elseif mutationId == "Fantasma" then
				part.Color = def.Color
				part.Material = Enum.Material.ForceField
			elseif mutationId == "Cristal" then
				part.Color = def.Color
				part.Material = Enum.Material.Glass
				part.Transparency = 0.25
				part.Reflectance = 0.4
			elseif mutationId == "Brilhante" and part:GetAttribute("Glow") == nil then
				part.Color = part.Color:Lerp(def.Color, 0.35)
			end
		end
	end

	local old = root:FindFirstChild("MutationLight")
	if old then
		old:Destroy()
	end
	local light = Instance.new("PointLight")
	light.Name = "MutationLight"
	light.Color = def.Color
	light.Range = 14
	light.Brightness = if mutationId == "Brilhante" then 1.5 else 2.5
	light.Shadows = false
	light.Parent = root

	local sparkles = Instance.new("ParticleEmitter")
	sparkles.Name = "MutationSparkles"
	sparkles.Texture = SPARKLE_TEXTURE
	sparkles.Color = ColorSequence.new(def.Color)
	sparkles.LightEmission = 1
	sparkles.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.6), NumberSequenceKeypoint.new(1, 0) })
	sparkles.Transparency = NumberSequence.new(0.2)
	sparkles.Lifetime = NumberRange.new(0.8, 1.6)
	sparkles.Speed = NumberRange.new(1, 3)
	sparkles.SpreadAngle = Vector2.new(180, 180)
	sparkles.Rate = if mutationId == "Brilhante" then 5 else 14
	sparkles.Parent = root

	model:SetAttribute("Mutation", mutationId)
end

return CreatureVisuals

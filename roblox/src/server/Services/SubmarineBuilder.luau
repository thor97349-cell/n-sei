-- Monta o submarino do jogador: usa o modelo do Blender (Assets) ou um provisório com peças.
-- Frente = -Z. A peça "Hull" é a física; o resto é visual soldado nela.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Assets = require(ReplicatedStorage:WaitForChild("Shared").Assets)

local SubmarineBuilder = {}

local BODY_COLOR = Color3.fromRGB(255, 150, 40)
local DARK = Color3.fromRGB(45, 50, 65)
local GLASS = Color3.fromRGB(170, 230, 255)

local function visual(model: Model, hull: BasePart, kind: string, size: Vector3, offset: CFrame, color: Color3, material: Enum.Material?): BasePart
	local part = Instance.new("Part")
	if kind == "ellipsoid" then
		local mesh = Instance.new("SpecialMesh")
		mesh.MeshType = Enum.MeshType.Sphere
		mesh.Parent = part
	elseif kind == "cylinder" then
		part.Shape = Enum.PartType.Cylinder
	end
	part.Size = size
	part.CFrame = hull.CFrame * offset
	part.Color = color
	part.Material = material or Enum.Material.SmoothPlastic
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	part.CanCollide = false
	part.CanTouch = false
	part.CanQuery = false
	part.Massless = true
	part.Anchored = false
	part.Parent = model
	local weld = Instance.new("WeldConstraint")
	weld.Part0 = hull
	weld.Part1 = part
	weld.Parent = part
	return part
end

-- Modelo provisório feito com peças.
local function buildPlaceholder(model: Model, hull: BasePart)
		-- Corpo
		visual(model, hull, "ellipsoid", Vector3.new(7, 6.5, 12), CFrame.new(0, 0, 0), BODY_COLOR)
		visual(model, hull, "ellipsoid", Vector3.new(7.15, 1.1, 11), CFrame.new(0, -0.9, 0), Color3.fromRGB(245, 245, 245))
		-- Cabine de vidro (o personagem aparece dentro)
		visual(model, hull, "ellipsoid", Vector3.new(5.4, 5, 6), CFrame.new(0, 2.3, -1.8), GLASS, Enum.Material.Glass).Transparency = 0.6
		-- Holofote
		visual(model, hull, "cylinder", Vector3.new(1.6, 2.4, 2.4), CFrame.new(0, -1.2, -5.6) * CFrame.Angles(0, math.rad(90), 0), DARK, Enum.Material.Metal)
		-- Barbatanas e hélice
		visual(model, hull, "ellipsoid", Vector3.new(0.5, 3.6, 3), CFrame.new(0, 2.6, 4.8), BODY_COLOR)
		visual(model, hull, "ellipsoid", Vector3.new(6, 0.5, 2.6), CFrame.new(0, 0, 5.2), BODY_COLOR)
		visual(model, hull, "cylinder", Vector3.new(1.2, 1.8, 1.8), CFrame.new(0, 0, 6.3) * CFrame.Angles(0, math.rad(90), 0), DARK, Enum.Material.Metal)
		visual(model, hull, "ellipsoid", Vector3.new(0.4, 3.4, 0.6), CFrame.new(0, 0, 7), DARK, Enum.Material.Metal)
		visual(model, hull, "ellipsoid", Vector3.new(3.4, 0.4, 0.6), CFrame.new(0, 0, 7), DARK, Enum.Material.Metal)
		-- Propulsores laterais
		for _, side in { -1, 1 } do
			visual(model, hull, "ellipsoid", Vector3.new(1.8, 1.8, 4.5), CFrame.new(3.9 * side, -1.2, 1.5), DARK, Enum.Material.Metal)
			visual(model, hull, "cylinder", Vector3.new(0.2, 1.3, 1.3), CFrame.new(3.9 * side, -1.2, 3.75) * CFrame.Angles(0, math.rad(90), 0), Color3.fromRGB(80, 230, 255), Enum.Material.Neon)
		end
		-- Escotilhas laterais
		for _, side in { -1, 1 } do
			for i = 0, 1 do
				visual(model, hull, "cylinder", Vector3.new(0.3, 1.4, 1.4), CFrame.new(3.4 * side, 0.4, 0.6 + i * 2.2), GLASS, Enum.Material.Glass)
			end
		end
end

-- Medidas do modelo do Blender (roblox/blender/gerar_modelos.py):
-- o corpo tem 6 unidades de comprimento -> 12 studs; o centro da malha fica 0.9 acima do centro do corpo.
local ASSET_LENGTH = 13.56
local ASSET_OFFSET = CFrame.new(0, 0.9, 0.12)

local function buildFromAssets(model: Model, hull: BasePart): boolean
	local visuals, frame = Assets.CloneScaled({ "Submarino", "Submarino_Vidro" }, ASSET_LENGTH)
	if not visuals or not frame then
		return false
	end
	local delta = (hull.CFrame * ASSET_OFFSET) * frame:Inverse()
	for _, part in visuals:GetDescendants() do
		if part:IsA("BasePart") then
			part.CFrame = delta * part.CFrame
			part.Anchored = false
			part.CanCollide = false
			part.CanTouch = false
			part.CanQuery = false
			part.Massless = true
			if part.Name == "Submarino_Vidro" then
				if part:IsA("MeshPart") then
					part.TextureID = ""
				end
				part.Material = Enum.Material.Glass
				part.Color = GLASS
				part.Transparency = 0.55
			end
			local weld = Instance.new("WeldConstraint")
			weld.Part0 = hull
			weld.Part1 = part
			weld.Parent = part
			part.Parent = model
		end
	end
	visuals:Destroy()
	return true
end

function SubmarineBuilder.Build(lampRange: number): Model
	local model = Instance.new("Model")
	model.Name = "Submarine"

	local hull = Instance.new("Part")
	hull.Name = "Hull"
	hull.Shape = Enum.PartType.Ball
	hull.Size = Vector3.new(8, 8, 8)
	hull.Transparency = 1
	hull.CanCollide = true
	hull.CanTouch = false
	hull.CFrame = CFrame.new()
	hull.CustomPhysicalProperties = PhysicalProperties.new(1, 0.3, 0.2, 1, 1)
	hull.Parent = model
	model.PrimaryPart = hull

	if not buildFromAssets(model, hull) then
		buildPlaceholder(model, hull)
	end
	-- Lente do holofote (a luz fica nela)
	local lamp = visual(model, hull, "cylinder", Vector3.new(0.3, 2, 2), CFrame.new(0, -1.2, -6.45) * CFrame.Angles(0, math.rad(90), 0), Color3.fromRGB(255, 245, 200), Enum.Material.Neon)
	lamp.Name = "Lamp"

	-- Assento do piloto
	local seat = Instance.new("Seat")
	seat.Name = "Seat"
	seat.Size = Vector3.new(2, 1, 2)
	seat.Transparency = 1
	seat.CanCollide = false
	seat.CanTouch = false
	seat.Massless = true
	seat.CFrame = hull.CFrame * CFrame.new(0, -0.6, -1.8)
	seat.Parent = model
	local seatWeld = Instance.new("WeldConstraint")
	seatWeld.Part0 = hull
	seatWeld.Part1 = seat
	seatWeld.Parent = seat

	-- Luzes
	local spot = Instance.new("SpotLight")
	spot.Name = "Headlight"
	spot.Face = Enum.NormalId.Right -- o cilindro está girado: a face "Right" (+X) aponta para a frente (-Z)
	spot.Angle = 70
	spot.Range = lampRange
	spot.Brightness = 4
	spot.Shadows = true
	spot.Color = Color3.fromRGB(255, 245, 215)
	spot.Parent = lamp

	local glow = Instance.new("PointLight")
	glow.Name = "AmbientGlow"
	glow.Range = 18
	glow.Brightness = 0.8
	glow.Color = Color3.fromRGB(150, 200, 255)
	glow.Shadows = false
	glow.Parent = hull

	-- Bolhas saindo da hélice
	local bubbleAttachment = Instance.new("Attachment")
	bubbleAttachment.Name = "Bubbles"
	bubbleAttachment.Position = Vector3.new(0, 0, 7.5)
	bubbleAttachment.Parent = hull
	local bubbles = Instance.new("ParticleEmitter")
	bubbles.Name = "BubbleEmitter"
	bubbles.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	bubbles.Color = ColorSequence.new(Color3.fromRGB(220, 245, 255))
	bubbles.LightEmission = 0.4
	bubbles.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.3), NumberSequenceKeypoint.new(1, 0.7) })
	bubbles.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.3), NumberSequenceKeypoint.new(1, 1) })
	bubbles.Lifetime = NumberRange.new(1, 2)
	bubbles.Speed = NumberRange.new(2, 5)
	bubbles.SpreadAngle = Vector2.new(25, 25)
	bubbles.Acceleration = Vector3.new(0, 4, 0)
	bubbles.Rate = 12
	bubbles.EmissionDirection = Enum.NormalId.Back
	bubbles.Parent = bubbleAttachment

	-- Física: o cliente controla a velocidade e a rotação (ele é dono da física do submarino)
	local center = Instance.new("Attachment")
	center.Name = "Center"
	center.Parent = hull

	local drive = Instance.new("LinearVelocity")
	drive.Name = "Drive"
	drive.Attachment0 = center
	drive.VelocityConstraintMode = Enum.VelocityConstraintMode.Vector
	drive.RelativeTo = Enum.ActuatorRelativeTo.World
	drive.MaxForce = math.huge
	drive.VectorVelocity = Vector3.zero
	drive.Parent = hull

	local steer = Instance.new("AlignOrientation")
	steer.Name = "Steer"
	steer.Mode = Enum.OrientationAlignmentMode.OneAttachment
	steer.Attachment0 = center
	steer.MaxTorque = math.huge
	steer.MaxAngularVelocity = math.huge
	steer.Responsiveness = 12
	steer.CFrame = CFrame.new()
	steer.Parent = hull

	return model
end

return SubmarineBuilder

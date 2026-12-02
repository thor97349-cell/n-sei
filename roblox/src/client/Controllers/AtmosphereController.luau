-- Atmosfera de profundidade: quanto mais fundo, mais escuro, com neblina colorida,
-- partículas de "neve marinha" e tom vermelho durante a Maré Vermelha.

local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Zones = require(Shared.Config.Zones)
local World = require(Shared.World)

local AtmosphereController = {}

local SURFACE = {
	Fog = Color3.fromRGB(190, 220, 240),
	FogEnd = 2500,
	Ambient = Color3.fromRGB(135, 135, 145),
	Brightness = 2.6,
	Tint = Color3.new(1, 1, 1),
}
local EVENT_TINT = Color3.fromRGB(255, 120, 120)

local colorCorrection: ColorCorrectionEffect
local atmosphere: Atmosphere
local snowPart: Part
local snowEmitter: ParticleEmitter
local eventBlend = 0

local function lerp(a: number, b: number, t: number): number
	return a + (b - a) * t
end

-- Valores da atmosfera numa profundidade (interpolando entre o início de uma zona e a próxima).
local function sample(depth: number)
	local list = Zones.List
	if depth <= list[1].Min then
		return list[1]
	end
	for i = 1, #list - 1 do
		local a, b = list[i], list[i + 1]
		if depth < b.Min then
			local t = math.clamp((depth - a.Min) / (b.Min - a.Min), 0, 1)
			t = t * t * (3 - 2 * t)
			return {
				Fog = a.Fog:Lerp(b.Fog, t),
				FogEnd = lerp(a.FogEnd, b.FogEnd, t),
				Ambient = a.Ambient:Lerp(b.Ambient, t),
				Brightness = lerp(a.Brightness, b.Brightness, t),
				Tint = a.Tint:Lerp(b.Tint, t),
			}
		end
	end
	return list[#list]
end

local function createSnow()
	snowPart = Instance.new("Part")
	snowPart.Name = "MarineSnow"
	snowPart.Anchored = true
	snowPart.CanCollide = false
	snowPart.CanQuery = false
	snowPart.CanTouch = false
	snowPart.Transparency = 1
	snowPart.Size = Vector3.new(70, 45, 70)

	snowEmitter = Instance.new("ParticleEmitter")
	snowEmitter.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	snowEmitter.Shape = Enum.ParticleEmitterShape.Box
	snowEmitter.ShapeStyle = Enum.ParticleEmitterShapeStyle.Volume
	snowEmitter.Color = ColorSequence.new(Color3.fromRGB(220, 235, 255))
	snowEmitter.LightEmission = 0.3
	snowEmitter.Size = NumberSequence.new(0.12)
	snowEmitter.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 1),
		NumberSequenceKeypoint.new(0.2, 0.4),
		NumberSequenceKeypoint.new(0.8, 0.4),
		NumberSequenceKeypoint.new(1, 1),
	})
	snowEmitter.Lifetime = NumberRange.new(4, 7)
	snowEmitter.Speed = NumberRange.new(0.2, 0.8)
	snowEmitter.SpreadAngle = Vector2.new(180, 180)
	snowEmitter.Acceleration = Vector3.new(0, -0.3, 0)
	snowEmitter.Rate = 60
	snowEmitter.Enabled = false
	snowEmitter.Parent = snowPart
end

local function update(dt: number)
	local camera = Workspace.CurrentCamera
	if not camera then
		return
	end
	local depth = World.DepthOf(camera.CFrame.Position.Y)

	local target
	if depth <= 0 then
		target = SURFACE
	else
		target = sample(depth)
	end

	-- Céu com atmosfera só acima d'água (ela desliga a neblina que usamos no fundo).
	local wantAtmosphere = depth <= 0
	if wantAtmosphere and atmosphere.Parent ~= Lighting then
		atmosphere.Parent = Lighting
	elseif not wantAtmosphere and atmosphere.Parent ~= nil then
		atmosphere.Parent = nil
	end

	local eventOn = Workspace:GetAttribute("EventId") ~= nil
	eventBlend = math.clamp(eventBlend + (if eventOn then dt else -dt) * 0.5, 0, 1)
	local eventAmount = if depth > 0 then eventBlend * 0.35 else eventBlend * 0.12

	Lighting.FogColor = target.Fog:Lerp(Color3.fromRGB(120, 10, 20), eventAmount)
	Lighting.FogStart = 0
	Lighting.FogEnd = target.FogEnd
	Lighting.Ambient = target.Ambient
	Lighting.OutdoorAmbient = target.Ambient
	Lighting.Brightness = target.Brightness
	colorCorrection.TintColor = target.Tint:Lerp(EVENT_TINT, eventAmount)
	colorCorrection.Saturation = if depth > 0 then 0.15 else 0.1
	colorCorrection.Contrast = if depth > 0 then 0.1 else 0.05

	local underwater = depth > 0.5
	snowEmitter.Enabled = underwater
	if snowPart.Parent ~= camera then
		snowPart.Parent = camera
	end
	snowPart.CFrame = CFrame.new(camera.CFrame.Position + camera.CFrame.LookVector * 20)
end

function AtmosphereController.Init()
	colorCorrection = Lighting:FindFirstChild("DepthColor") :: ColorCorrectionEffect
	if not colorCorrection then
		colorCorrection = Instance.new("ColorCorrectionEffect")
		colorCorrection.Name = "DepthColor"
		colorCorrection.Parent = Lighting
	end
	atmosphere = Instance.new("Atmosphere")
	atmosphere.Name = "SurfaceAtmosphere"
	atmosphere.Density = 0.3
	atmosphere.Offset = 0.25
	atmosphere.Color = Color3.fromRGB(199, 226, 240)
	atmosphere.Decay = Color3.fromRGB(92, 140, 180)
	atmosphere.Glare = 0.35
	atmosphere.Haze = 1
	createSnow()
	RunService.RenderStepped:Connect(update)
end

return AtmosphereController

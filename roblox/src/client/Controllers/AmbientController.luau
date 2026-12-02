-- Animações de cenário que só precisam rodar no cliente (ficam suaves e não pesam o servidor):
-- a sombra gigante nadando em círculos embaixo do píer.

local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local GameConfig = require(ReplicatedStorage:WaitForChild("Shared").Config.GameConfig)

local AmbientController = {}

local RADIUS = 72
local SPEED = 0.09 -- voltas por segundo (em radianos * fator)

function AmbientController.Init()
	local map = Workspace:WaitForChild("Map")
	local island = map:WaitForChild("Island", 30)
	local shadow = island and island:WaitForChild("GiantShadow", 30) :: Model?
	if not shadow or not shadow.PrimaryPart then
		return
	end
	local root = shadow.PrimaryPart
	local depth = GameConfig.SurfaceY - 30
	local angle = 0
	RunService.RenderStepped:Connect(function(dt)
		angle += dt * SPEED
		local position = Vector3.new(math.cos(angle) * RADIUS, depth + math.sin(angle * 3) * 2.5, math.sin(angle) * RADIUS)
		local ahead = Vector3.new(math.cos(angle + 0.05) * RADIUS, position.Y, math.sin(angle + 0.05) * RADIUS)
		root.CFrame = CFrame.lookAt(position, ahead) * CFrame.Angles(0, 0, math.sin(angle * 6) * 0.08)
	end)
end

return AmbientController

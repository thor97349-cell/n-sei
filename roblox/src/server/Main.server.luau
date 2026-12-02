-- Ponto de entrada do servidor do ABISMO.

local Players = game:GetService("Players")

local Services = script.Parent.Services
local WorldBuilder = require(Services.WorldBuilder)
local DataService = require(Services.DataService)
local DiveService = require(Services.DiveService)
local CreatureService = require(Services.CreatureService)
local ShopService = require(Services.ShopService)
local EventService = require(Services.EventService)

WorldBuilder.Build()
DataService.Init()
DiveService.Init()
CreatureService.Init()
ShopService.Init()
EventService.Init()

local RESPAWN_DELAY = 3

local function onPlayerAdded(player: Player)
	player.CharacterAdded:Connect(function(character)
		local humanoid = character:WaitForChild("Humanoid") :: Humanoid
		humanoid.Died:Connect(function()
			task.wait(RESPAWN_DELAY)
			if player.Parent == Players then
				player:LoadCharacter()
			end
		end)
	end)

	DataService.Load(player)
	if player.Parent == Players then
		player:LoadCharacter()
	end
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayerAdded, player)
end

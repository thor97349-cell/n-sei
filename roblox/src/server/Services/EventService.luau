-- Evento global "Maré Vermelha": de tempos em tempos, todo o servidor ganha
-- mutações 3x mais comuns, capturas valendo mais e uma criatura exclusiva.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local GameConfig = require(Shared.Config.GameConfig)
local Remotes = require(Shared.Remotes)

local CreatureService = require(script.Parent.CreatureService)

local EventService = {}

function EventService.Start()
	local config = GameConfig.Event
	workspace:SetAttribute("EventId", config.Id)
	workspace:SetAttribute("EventEndsAt", workspace:GetServerTimeNow() + config.Duration)
	CreatureService.OnEventChanged()
	Remotes.Notify:FireAllClients(("🌊 %s! Mutações %dx mais comuns por %d minutos!"):format(config.Name, config.LuckMultiplier, config.Duration // 60), "event")
end

function EventService.Stop()
	workspace:SetAttribute("EventId", nil)
	workspace:SetAttribute("EventEndsAt", nil)
	CreatureService.OnEventChanged()
	Remotes.Notify:FireAllClients("A Maré Vermelha acabou... por enquanto.", "info")
end

function EventService.Init()
	local config = GameConfig.Event
	task.spawn(function()
		task.wait(if RunService:IsStudio() then config.StudioFirstDelay else config.FirstDelay)
		while true do
			EventService.Start()
			task.wait(config.Duration)
			EventService.Stop()
			task.wait(math.max(30, config.Interval - config.Duration))
		end
	end)
end

return EventService

-- Toca efeitos sonoros configurados em Shared/Config/Sounds.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")

local Sounds = require(ReplicatedStorage:WaitForChild("Shared").Config.Sounds)

local Sfx = {}

local cache: { [string]: Sound } = {}

local function get(name: string): Sound?
	local id = Sounds[name]
	if not id or id == "" then
		return nil
	end
	local sound = cache[name]
	if not sound then
		sound = Instance.new("Sound")
		sound.Name = name
		sound.SoundId = id
		sound.Parent = SoundService
		cache[name] = sound
	end
	return sound
end

function Sfx.Play(name: string, volume: number?)
	local sound = get(name)
	if sound then
		sound.Volume = volume or 0.6
		SoundService:PlayLocalSound(sound)
	end
end

-- Liga/desliga um som em loop (ambiente, música).
function Sfx.SetLoop(name: string, playing: boolean, volume: number?)
	local sound = get(name)
	if not sound then
		return
	end
	sound.Looped = true
	sound.Volume = volume or 0.4
	if playing and not sound.IsPlaying then
		sound:Play()
	elseif not playing and sound.IsPlaying then
		sound:Stop()
	end
end

return Sfx
